//! Offline agent-loop tests with Rig's scripted mock model (M49.D).
//!
//! Shared harness plus the request/tool/sandbox tests; the streaming-event tests live in
//! `stream_tests.rs`. Everything runs without a provider, an API key, or a Tauri app.

use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use rig::test_utils::{sent_documents, MockCompletionModel, MockTurn};
use serde_json::{json, Value};
use tauri::async_runtime::block_on;

use crate::mcp::backend::Backend;

use super::config::AgentConfig;
use super::host::ToolDispatch;
use super::memory::FileMemory;
use super::prompt;
use super::run::build_agent;
use super::sandbox::Sandbox;
use super::tools::ToolGate;

#[derive(Clone, Debug)]
struct Call {
    tool: String,
    args: Value,
    backend: Backend,
    target: Option<String>,
}

/// A fake dispatch host that records calls and answers `get_state` with a fixed snapshot.
#[derive(Clone)]
struct FakeDispatch {
    state: Value,
    calls: Arc<Mutex<Vec<Call>>>,
}

impl FakeDispatch {
    fn new(state: Value) -> Self {
        Self {
            state,
            calls: Arc::new(Mutex::new(Vec::new())),
        }
    }

    fn calls(&self) -> Vec<Call> {
        self.calls.lock().unwrap_or_else(|p| p.into_inner()).clone()
    }
}

impl ToolDispatch for FakeDispatch {
    fn call(
        &self,
        tool: &str,
        args: Value,
        backend: Backend,
        target: Option<&str>,
    ) -> Result<Value, String> {
        self.calls
            .lock()
            .unwrap_or_else(|p| p.into_inner())
            .push(Call {
                tool: tool.to_string(),
                args: args.clone(),
                backend,
                target: target.map(str::to_string),
            });
        if tool == "get_state" {
            return Ok(self.state.clone());
        }
        if tool == "get_graph" {
            return Ok(json!({ "graph": "analysis", "spec": { "nodes": [], "edges": [] } }));
        }
        Ok(json!({ "ok": true, "tool": tool }))
    }
}

pub(super) struct Harness {
    dir: PathBuf,
    pub(super) store: FileMemory,
    dispatch: Arc<FakeDispatch>,
    sandbox: Sandbox,
    config: AgentConfig,
    gate: ToolGate,
    backend: Backend,
    pub(super) session: String,
}

impl Harness {
    pub(super) fn new(state: Value, backend: Backend) -> Self {
        let dir = temp_dir();
        let sandbox = Sandbox::new(Some(dir.join("workspace").to_str().unwrap())).expect("sandbox");
        let store = FileMemory::at(dir.join("sessions"));
        let session = "session-test".to_string();
        store.ensure_session(&session).expect("session");
        let dispatch = Arc::new(FakeDispatch::new(state.clone()));
        let gate = ToolGate::from_state(&state, backend);
        let config = AgentConfig {
            model: "mock-model".into(),
            ..AgentConfig::default()
        };
        Self {
            dir,
            store,
            dispatch,
            sandbox,
            config,
            gate,
            backend,
            session,
        }
    }

    pub(super) fn agent(&self, model: MockCompletionModel) -> rig::Agent {
        build_agent(
            model,
            prompt::preamble(&self.config, self.sandbox.root()),
            self.gate,
            self.dispatch.clone(),
            self.backend,
            Some("main".to_string()),
            self.sandbox.clone(),
            self.store.clone(),
            None,
            None,
        )
    }

    pub(super) fn cleanup(&self) {
        let _ = std::fs::remove_dir_all(&self.dir);
    }
}

pub(super) fn state_with_source() -> Value {
    json!({
        "source": { "name": "bird.wav", "duration": 12.5, "channels": 2 },
        "project": { "name": "Bird call", "path": "/tmp/bird.heyl", "dirty": false },
        "annotations": [],
        "window": { "start": 0.0, "end": 5.0 },
        "openTools": ["spectrum"],
        "params": { "fftSize": 2048 },
        "filter": { "enabled": false, "error": null },
        "view": { "start": 0.0, "end": 12.5 },
        "output": { "gain": 1.0, "device": null },
    })
}

fn state_without_source() -> Value {
    let mut state = state_with_source();
    state["source"] = Value::Null;
    state
}

fn temp_dir() -> PathBuf {
    let dir = std::env::temp_dir().join(format!(
        "hey-listen-agent-loop-{}-{}",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|duration| duration.as_nanos())
            .unwrap_or(0)
    ));
    let _ = std::fs::remove_dir_all(&dir);
    dir
}

#[test]
fn the_model_receives_the_preamble_tools_live_context_and_memory_round_trips() {
    let h = Harness::new(state_without_source(), Backend::SilentLive);
    let model = MockCompletionModel::text("Nothing is loaded yet.");
    let probe = model.clone();
    let agent = h.agent(model);
    let response = block_on(
        agent
            .prompt("What is loaded?")
            .conversation(h.session.clone())
            .max_turns(3)
            .run(),
    )
    .expect("run");
    assert_eq!(response.output(), "Nothing is loaded yet.");

    let requests = probe.requests();
    assert_eq!(requests.len(), 1);
    let system = requests[0].system_instructions().expect("preamble");
    assert!(system.contains("audio analysis"), "{system}");
    assert!(!system.to_ascii_lowercase().contains("follow"));
    assert!(!system.to_ascii_lowercase().contains("visibility"));

    let names: Vec<&str> = requests[0]
        .tools
        .iter()
        .map(|tool| tool.name.as_str())
        .collect();
    assert!(names.contains(&"get_state"));
    assert!(names.contains(&"open_audio_file"));
    // State-gated: no analysis tools before a source exists.
    assert!(!names.contains(&"run_analysis"));
    assert!(!names.contains(&"export_audio"));
    // App chrome is outside the agent surface.
    assert!(!names.contains(&"set_theme"));
    for tool in &requests[0].tools {
        let schema = tool.parameters.to_string();
        assert!(!schema.contains("\"follow\""), "{} leaks follow", tool.name);
        assert!(
            !schema.contains("\"visibility\""),
            "{} leaks visibility",
            tool.name
        );
    }

    // The per-turn hook supplied the compact live state as an extra context document
    // (the runtime renders context documents into the request's chat history).
    let documents = sent_documents(&requests[0]);
    let (_, live) = documents
        .iter()
        .find(|(id, _)| id == "live_state")
        .expect("live state document");
    assert!(live.contains("thisProject"), "{live}");
    assert!(live.contains("\"main\""), "{live}");
    assert!(!live.contains("toolOptions"), "{live}");

    // The durable memory stored the turn under the session id.
    let messages = h.store.load_messages(&h.session).expect("messages");
    assert_eq!(messages.len(), 2);
    let listed = h.store.list_sessions().expect("list");
    assert_eq!(listed[0].title, "What is loaded?");
    h.cleanup();
}

#[test]
fn a_scripted_tool_call_runs_through_the_shim_with_the_fixed_backend_and_target() {
    let h = Harness::new(state_with_source(), Backend::SilentLive);
    let model = MockCompletionModel::from_turns([
        MockTurn::tool_call(
            "call_1",
            "get_analyzer",
            json!({ "id": "spectrum", "target": "other-project" }),
        ),
        MockTurn::text("Spectrum is available."),
    ]);
    let probe = model.clone();
    let agent = h.agent(model);
    let response =
        block_on(agent.prompt("What does spectrum do?").max_turns(4).run()).expect("run");
    assert_eq!(response.output(), "Spectrum is available.");
    assert_eq!(probe.request_count(), 2);

    // With a source loaded the analysis tools are offered; silent-live hides playback.
    let requests = probe.requests();
    let names: Vec<&str> = requests[0]
        .tools
        .iter()
        .map(|tool| tool.name.as_str())
        .collect();
    assert!(names.contains(&"run_analysis"));
    assert!(names.contains(&"export_audio"));
    assert!(!names.contains(&"preview"));

    let calls = h.dispatch.calls();
    let dispatched = calls
        .iter()
        .find(|call| call.tool == "get_analyzer")
        .expect("the tool call reached dispatch");
    assert_eq!(dispatched.backend, Backend::SilentLive);
    // The per-call `target` wins over the run's fixed "this" project.
    assert_eq!(dispatched.target.as_deref(), Some("other-project"));
    assert_eq!(dispatched.args["id"], "spectrum");

    // The live-state hook refreshed the snapshot before both model calls.
    assert_eq!(
        calls.iter().filter(|call| call.tool == "get_state").count(),
        2
    );
    // The tool result was fed back to the model on the second request.
    let second = serde_json::to_string(&probe.requests()[1].chat_history).expect("history");
    assert!(second.contains("get_analyzer"), "{second}");
    assert!(second.contains("\"ok\":true"), "{second}");
    h.cleanup();
}

#[test]
fn the_sandbox_blocks_a_path_outside_the_workspace_before_dispatch() {
    let h = Harness::new(state_with_source(), Backend::SilentLive);
    let model = MockCompletionModel::from_turns([
        MockTurn::tool_call(
            "call_1",
            "export_analysis",
            json!({ "tool": "spectrum", "path": "../escape.json" }),
        ),
        MockTurn::text("I cannot export outside the workspace."),
    ]);
    let probe = model.clone();
    let agent = h.agent(model);
    let response = block_on(agent.prompt("Export it.").max_turns(4).run()).expect("run");
    assert_eq!(response.output(), "I cannot export outside the workspace.");
    assert_eq!(probe.request_count(), 2);

    let calls = h.dispatch.calls();
    assert!(
        !calls.iter().any(|call| call.tool == "export_analysis"),
        "a blocked call must never reach dispatch"
    );
    let second = serde_json::to_string(&probe.requests()[1].chat_history).expect("history");
    assert!(second.contains("sandboxed"), "{second}");
    h.cleanup();
}

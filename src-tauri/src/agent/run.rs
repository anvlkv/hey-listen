//! The in-process agent run loop (M49.D).
//!
//! One global controller owns at most one active run: it resolves the backend from
//! `AgentConfig.follow`, the focused ("this") project, the key vault and the model, builds
//! the Rig agent with the state-gated tool shims and the live-state hook, and streams the
//! run's items to the frontend as [`AgentEvent`]s. Durable sessions come from
//! [`FileMemory`]; usage is accumulated per call and persisted after the run.

mod controller;

use std::sync::Arc;

pub use controller::AgentController;

use futures::channel::oneshot;
use futures::future::Either;
use futures::{pin_mut, StreamExt};
use rig::agent::{Agent, AgentBuilder, MultiTurnStreamItem, PromptResponse, StreamingResult};
use rig::completion::Reasoning;
use rig::operation::Completion;
use rig::streaming::{Item, StreamEvent};
use rig::DynModel;
use serde_json::Value;
use tauri::{AppHandle, Emitter, Manager, Runtime};

use crate::mcp::backend::Backend;

use super::config;
use super::context::{self, LiveStateHook};
use super::events::{AgentEvent, AgentEventKind, AgentOrigin, EVENT_NAME};
use super::host::ToolDispatch;
use super::memory::{valid_session_id, FileMemory};
use super::model;
use super::prompt;
use super::sandbox::Sandbox;
use super::secrets::AgentSecrets;
use super::tools::{self, ToolGate};
use super::transcript::content_text;
use super::usage::AgentUsage;

/// The total model-call budget for one prompt (initial call + tool turns).
const MAX_TURNS: usize = 24;

/// Per-run overrides supplied by a caller (the co-op endpoint's working directory and
/// project selection, and who initiated the run).
#[derive(Debug, Clone, Default)]
pub struct RunOptions {
    /// A resolved project window label; `None` = the focused window.
    pub target: Option<String>,
    /// A per-run workspace override; `None` = the configured workspace.
    pub workspace: Option<String>,
    /// Who initiated the run.
    pub origin: AgentOrigin,
}

/// The final answer of a run, for callers that need it (co-op delegation).
#[derive(Debug, Clone)]
pub struct RunOutcome {
    pub output: String,
    pub usage: AgentUsage,
    pub cancelled: bool,
}

/// Start a run for `session_id` on the app's async runtime.
///
/// The setup work (model, key, live state) happens inside the spawned task; a setup or
/// provider failure surfaces as an `AgentEvent::Error` for the session.
pub fn start(app: AppHandle, session_id: String, message: String) -> Result<(), String> {
    start_with(app, session_id, message, RunOptions::default())
}

/// [`start`] with per-run options (co-op delegation).
pub fn start_with(
    app: AppHandle,
    session_id: String,
    message: String,
    options: RunOptions,
) -> Result<(), String> {
    spawn_run(app, session_id, message, options, None)
}

/// Start a run and return a receiver that carries its final outcome when it ends.
pub fn start_collect(
    app: AppHandle,
    session_id: String,
    message: String,
    options: RunOptions,
) -> Result<std::sync::mpsc::Receiver<Result<RunOutcome, String>>, String> {
    let (tx, rx) = std::sync::mpsc::channel();
    spawn_run(app, session_id, message, options, Some(tx))?;
    Ok(rx)
}

fn spawn_run(
    app: AppHandle,
    session_id: String,
    message: String,
    options: RunOptions,
    result_tx: Option<std::sync::mpsc::Sender<Result<RunOutcome, String>>>,
) -> Result<(), String> {
    if !valid_session_id(&session_id) {
        return Err("invalid agent session id".to_string());
    }
    if message.trim().is_empty() {
        return Err("the agent message is empty".to_string());
    }
    let store = (*app.state::<FileMemory>()).clone();
    store.ensure_session(&session_id)?;
    let (cancel_tx, cancel_rx) = oneshot::channel();
    let run_id = app
        .state::<AgentController>()
        .begin(&session_id, cancel_tx)?;
    tauri::async_runtime::spawn(async move {
        run_session(
            app, session_id, run_id, message, cancel_rx, store, options, result_tx,
        )
        .await;
    });
    Ok(())
}

#[allow(clippy::too_many_arguments)]
async fn run_session(
    app: AppHandle,
    session_id: String,
    run_id: u64,
    message: String,
    cancel_rx: oneshot::Receiver<()>,
    store: FileMemory,
    options: RunOptions,
    result_tx: Option<std::sync::mpsc::Sender<Result<RunOutcome, String>>>,
) {
    let origin = options.origin;
    emit(&app, &session_id, origin, AgentEventKind::Started);
    let mut collected: Option<Result<RunOutcome, String>> = None;
    let outcome = execute(
        &app,
        &session_id,
        &message,
        cancel_rx,
        &store,
        &options,
        |event| {
            // Release the controller before the terminal event reaches the frontend, so a
            // queued user message can start the next run immediately without racing finish.
            if let AgentEventKind::Done {
                output,
                usage,
                cancelled,
            } = &event
            {
                app.state::<AgentController>().finish(run_id);
                collected = Some(Ok(RunOutcome {
                    output: output.clone(),
                    usage: *usage,
                    cancelled: *cancelled,
                }));
            }
            emit(&app, &session_id, origin, event);
        },
    )
    .await;
    if let Err(message) = outcome {
        app.state::<AgentController>().finish(run_id);
        emit(
            &app,
            &session_id,
            origin,
            AgentEventKind::Error {
                message: message.clone(),
            },
        );
        collected = Some(Err(message));
    }
    app.state::<AgentController>().finish(run_id);
    if let (Some(tx), Some(outcome)) = (result_tx, collected) {
        let _ = tx.send(outcome);
    }
}

#[allow(clippy::too_many_arguments)]
async fn execute<F: FnMut(AgentEventKind)>(
    app: &AppHandle,
    session_id: &str,
    message: &str,
    cancel_rx: oneshot::Receiver<()>,
    store: &FileMemory,
    options: &RunOptions,
    sink: F,
) -> Result<(), String> {
    let config = config::read(app).normalized();
    let key = app.state::<AgentSecrets>().key(config.provider)?;
    let model = model::build(&config, key.as_deref())?;
    let backend = if config.follow {
        Backend::LiveVisible
    } else {
        Backend::SilentLive
    };
    let target = options
        .target
        .clone()
        .or_else(|| crate::mcp::server::target_label(app))
        .ok_or_else(|| "no project window is open — open a project first".to_string())?;
    let dispatch: Arc<dyn ToolDispatch> = Arc::new(app.clone());
    let state = context::read_state(dispatch.as_ref(), backend, Some(&target))?;
    if let Err(err) = store.set_project(
        session_id,
        state["project"].get("name").and_then(Value::as_str),
        state["project"].get("path").and_then(Value::as_str),
    ) {
        log::warn!("could not record the project on the agent session: {err}");
    }
    let gate = ToolGate::from_state(&state, backend);
    let workspace = options.workspace.as_deref().or(config.workspace.as_deref());
    let sandbox = Sandbox::new(workspace)?;
    let preamble = prompt::preamble(&config, sandbox.root());
    let thinking = model::reasoning_for(&config);
    let skills = crate::commands::skills::bundled_skills_dir(app);
    let agent = build_agent(
        model,
        preamble,
        gate,
        dispatch,
        backend,
        Some(target),
        sandbox,
        store.clone(),
        thinking,
        skills,
    );
    let stream = agent
        .prompt(message)
        .conversation(session_id.to_string())
        .max_turns(MAX_TURNS)
        .stream();
    drive_stream(stream, session_id, store, cancel_rx, sink).await
}

/// Construct the Rig agent for one run: preamble, state-gated dynamic tools, durable
/// memory, and the per-turn live-state hook. Split out so the loop can be tested with a
/// mock model and a fake dispatch host.
#[allow(clippy::too_many_arguments)]
pub(crate) fn build_agent<M: Into<DynModel<Completion>>>(
    model: M,
    preamble: String,
    gate: ToolGate,
    dispatch: Arc<dyn ToolDispatch>,
    backend: Backend,
    target: Option<String>,
    sandbox: Sandbox,
    memory: FileMemory,
    reasoning: Option<Reasoning>,
    skills: Option<std::path::PathBuf>,
) -> Agent {
    let hook_target = target.clone();
    let dynamic_tools = tools::build(gate, dispatch.clone(), backend, target, sandbox, skills);
    let mut builder = AgentBuilder::new(model)
        .name("hey-listen")
        .description("Hey Listen's built-in audio-analysis agent")
        .preamble(preamble)
        .dynamic_tools(dynamic_tools)
        .memory(memory)
        .add_hook(LiveStateHook::new(dispatch, backend, hook_target));
    if let Some(reasoning) = reasoning {
        builder = builder.reasoning(reasoning);
    }
    builder.build()
}

/// Consume a run's stream, emitting events and persisting usage. Testable without Tauri.
pub(crate) async fn drive_stream<F: FnMut(AgentEventKind)>(
    mut stream: StreamingResult,
    session_id: &str,
    store: &FileMemory,
    cancel_rx: oneshot::Receiver<()>,
    mut sink: F,
) -> Result<(), String> {
    let mut usage = AgentUsage::default();
    let mut text = String::new();
    let cancel = cancel_rx;
    pin_mut!(cancel);

    loop {
        let next = stream.next();
        pin_mut!(next);
        let item = match futures::future::select(next, cancel.as_mut()).await {
            Either::Left((Some(item), _)) => item,
            Either::Left((None, _)) => {
                let _ = store.add_usage(session_id, &usage);
                return Err("the agent stream ended without a final response".to_string());
            }
            // Cancellation is the only way the loop exits without a final response.
            Either::Right(_) => break,
        };
        match item {
            Ok(MultiTurnStreamItem::StreamAssistantItem(Item::Event(event))) => match event {
                StreamEvent::Text { text: chunk, .. } => {
                    text.push_str(&chunk);
                    sink(AgentEventKind::TextDelta { text: chunk });
                }
                StreamEvent::Reasoning { text: chunk, .. } => {
                    sink(AgentEventKind::ReasoningDelta { text: chunk });
                }
                _ => {}
            },
            Ok(MultiTurnStreamItem::ToolCall { tool_call }) => {
                usage.tool_calls += 1;
                sink(AgentEventKind::ToolCall {
                    call: tool_call.id.to_string(),
                    tool: tool_call.function.name.to_string(),
                    arguments: Value::Object(tool_call.function.arguments),
                });
            }
            Ok(MultiTurnStreamItem::ToolResult { tool_result }) => {
                sink(AgentEventKind::ToolResult {
                    call: tool_result.call.to_string(),
                    tool: tool_result.name.to_string(),
                    ok: !tool_result.is_error,
                    text: content_text(&tool_result.content),
                });
            }
            Ok(MultiTurnStreamItem::CompletionCall(call)) => {
                usage.add(&call.usage);
                sink(AgentEventKind::Usage { usage });
            }
            Ok(MultiTurnStreamItem::FinalResponse(response)) => {
                let total = final_usage(&response, &usage);
                store.add_usage(session_id, &total)?;
                sink(AgentEventKind::Done {
                    output: response.output(),
                    usage: total,
                    cancelled: false,
                });
                return Ok(());
            }
            Ok(_) => {}
            Err(err) => {
                let _ = store.add_usage(session_id, &usage);
                return Err(err.to_string());
            }
        }
    }

    let _ = store.add_usage(session_id, &usage);
    sink(AgentEventKind::Done {
        output: text,
        usage,
        cancelled: true,
    });
    Ok(())
}

/// Prefer the final response's aggregate usage; keep the per-call tool count and any
/// counters only the per-call stream reported.
fn final_usage(response: &PromptResponse, per_call: &AgentUsage) -> AgentUsage {
    let mut total = AgentUsage::from_response(response);
    if total.total_tokens == 0 && total.input_tokens == 0 && total.output_tokens == 0 {
        return *per_call;
    }
    total.tool_calls = per_call.tool_calls;
    total.requests = total.requests.max(per_call.requests);
    total.context_tokens = per_call.context_tokens;
    total
}

fn emit<R: Runtime>(
    app: &AppHandle<R>,
    session_id: &str,
    origin: AgentOrigin,
    event: AgentEventKind,
) {
    let payload = AgentEvent {
        session_id: session_id.to_string(),
        origin,
        event,
    };
    if let Err(err) = app.emit(EVENT_NAME, payload) {
        log::debug!("could not emit an agent event: {err}");
    }
}

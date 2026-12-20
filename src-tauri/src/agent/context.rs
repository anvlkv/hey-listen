//! Live-state context for the agent (M49.D).
//!
//! Two pieces: a **compact snapshot** of the live project (never the full `get_state`
//! payload — tool options and annotation bodies stay behind the tools that need them),
//! and [`LiveStateHook`], which refreshes that snapshot before each model call because the
//! agent changes state mid-run. The snapshot is injected as an extra context document, not
//! as RAG, and is kept small so it does not eat the token budget.

use std::sync::Arc;

use rig::agent::{
    AgentHook, CompletionCallAction, CompletionCallEvent, HookContext, RequestPatch, StepEventKind,
};
use rig::completion::Document;
use serde_json::{json, Map, Value};

use crate::mcp::backend::Backend;
use crate::mcp::tools::McpTool;

use super::host::ToolDispatch;

/// Read the live project state through the same dispatch entry the tools use.
pub fn read_state(
    dispatch: &dyn ToolDispatch,
    backend: Backend,
    target: Option<&str>,
) -> Result<Value, String> {
    dispatch.call(McpTool::GetState.as_ref(), json!({}), backend, target)
}

/// A compact, token-conscious representation of `get_state` for the model.
///
/// Keeps the facts an analysis turn needs (project/source/window/params/tabs/filter) and
/// replaces the bulky parts with counts plus a note naming the tool that expands them.
pub fn compact_state(state: &Value, target: Option<&str>) -> String {
    let mut out = Map::new();
    for key in [
        "project",
        "source",
        "window",
        "view",
        "params",
        "openTools",
        "filter",
        "output",
    ] {
        if let Some(value) = state.get(key) {
            out.insert(key.to_string(), value.clone());
        }
    }
    if let Some(annotations) = state.get("annotations").and_then(Value::as_array) {
        out.insert("annotationCount".to_string(), json!(annotations.len()));
    }
    if let Some(compare) = state.get("compare").and_then(Value::as_array) {
        out.insert("openComparisonCount".to_string(), json!(compare.len()));
    }
    if let Some(target) = target {
        out.insert("thisProject".to_string(), json!(target));
    }
    out.insert(
        "note".to_string(),
        json!(
            "Compact snapshot. Use get_state for the full state, get_graph for graphs, \
             list_nodes/get_node for graph kinds, get_analyzer for tool options, and \
             list_annotations for annotations."
        ),
    );
    serde_json::to_string(&Value::Object(out)).unwrap_or_else(|_| "{}".to_string())
}

/// Refreshes the live-state context before every model call in a run.
pub struct LiveStateHook {
    dispatch: Arc<dyn ToolDispatch>,
    backend: Backend,
    target: Option<String>,
}

impl LiveStateHook {
    pub fn new(dispatch: Arc<dyn ToolDispatch>, backend: Backend, target: Option<String>) -> Self {
        Self {
            dispatch,
            backend,
            target,
        }
    }
}

impl AgentHook for LiveStateHook {
    async fn on_completion_call(
        &self,
        _ctx: &HookContext,
        _event: CompletionCallEvent<'_>,
    ) -> CompletionCallAction {
        let text = match read_state(self.dispatch.as_ref(), self.backend, self.target.as_deref()) {
            Ok(state) => compact_state(&state, self.target.as_deref()),
            Err(err) => json!({ "note": format!("Live state is unavailable: {err}") }).to_string(),
        };
        CompletionCallAction::patch(RequestPatch::new().extra_context([Document {
            id: "live_state".to_string(),
            text,
            additional_props: Default::default(),
        }]))
    }

    fn observes(&self, kind: StepEventKind) -> bool {
        matches!(kind, StepEventKind::CompletionCall)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_snapshot_keeps_the_essentials_and_drops_the_bulk() {
        let bulk = "x".repeat(2000);
        let state = json!({
            "project": { "name": "Bird call", "path": "/tmp/bird.heyl", "dirty": false },
            "source": { "name": "bird.wav", "duration": 12.5, "channels": 2 },
            "window": { "start": 0.0, "end": 5.0 },
            "view": { "start": 0.0, "end": 12.5 },
            "params": { "fftSize": 2048 },
            "openTools": ["spectrum"],
            "filter": { "enabled": false, "error": null },
            "output": { "gain": 1.0, "device": null },
            "toolOptions": { "spectrum": { "nMels": 128, "note": bulk } },
            "annotations": [ { "id": "a1", "body": "a very long body that should not be copied" } ],
            "compare": [],
            "workbench": { "groups": [] },
        });
        let compact = compact_state(&state, Some("main"));
        assert!(compact.len() < serde_json::to_string(&state).unwrap().len());
        let parsed: Value = serde_json::from_str(&compact).expect("json");
        assert_eq!(parsed["project"]["name"], "Bird call");
        assert_eq!(parsed["openTools"][0], "spectrum");
        assert_eq!(parsed["annotationCount"], 1);
        assert_eq!(parsed["thisProject"], "main");
        assert!(parsed.get("toolOptions").is_none());
        assert!(parsed.get("annotations").is_none());
        assert!(parsed["note"].as_str().unwrap().contains("get_state"));
    }
}

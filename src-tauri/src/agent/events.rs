//! Streamed agent events for the Chat sidebar (M49.D).
//!
//! Every run emits `agent:event` to the webview: text/reasoning deltas as they arrive,
//! tool calls and results, per-call usage, and one terminal `Done` or `Error`. The event
//! carries the session id so a window can filter to the chat it is showing.

use serde::Serialize;
use serde_json::Value;

use super::usage::AgentUsage;

/// The Tauri event name the agent loop emits.
pub const EVENT_NAME: &str = "agent:event";

crate::id_enum! {
    [Default]
    []
    /// Who initiated an agent run.
    pub enum AgentOrigin {
        /// A user message in the Chat sidebar.
        #[default]
        User,
        /// An external agent delegating a task over the co-op MCP endpoint.
        Coop,
    }
}

crate::wire_id!(AgentOrigin, "agent origin");

/// One streamed event for a session.
#[derive(Debug, Clone, Serialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AgentEvent {
    pub session_id: String,
    /// Who initiated the run (the Chat UI, or a co-op delegation).
    #[serde(default)]
    pub origin: AgentOrigin,
    pub event: AgentEventKind,
}

/// What happened in the run.
#[derive(Debug, Clone, Serialize, ts_rs::TS)]
#[serde(tag = "type", rename_all = "camelCase")]
#[ts(export)]
pub enum AgentEventKind {
    /// The run started.
    Started,
    /// A fragment of the assistant's answer.
    TextDelta { text: String },
    /// A fragment of the model's reasoning, when the provider streams it.
    ReasoningDelta { text: String },
    /// The model called a tool.
    ToolCall {
        call: String,
        tool: String,
        arguments: Value,
    },
    /// A tool call returned (or failed).
    ToolResult {
        call: String,
        tool: String,
        ok: bool,
        text: String,
    },
    /// Running token usage after a completion call.
    Usage { usage: AgentUsage },
    /// The terminal success (or cancellation) event.
    Done {
        output: String,
        usage: AgentUsage,
        cancelled: bool,
    },
    /// The terminal failure event.
    Error { message: String },
}

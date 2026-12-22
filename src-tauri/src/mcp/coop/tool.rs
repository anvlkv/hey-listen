//! The co-op endpoint's single tool (M49 follow-up): delegate a task to the built-in
//! agent. The endpoint serves only this tool; the run streams to the Chat UI like any
//! other run, and the external caller gets a compact result rather than the transcript.

use std::path::Path;

use serde_json::{json, Value};
use tauri::{AppHandle, Manager};

use crate::agent::config;
use crate::agent::events::AgentOrigin;
use crate::agent::memory::FileMemory;
use crate::agent::run::{self, RunOptions, RunOutcome};
use crate::mcp::protocol::Surface;
use crate::mcp::server;

crate::id_enum! {
    snake_case
    []
    []
    /// The co-op endpoint's tool id.
    pub enum CoopTool {
        /// Delegate a task to the built-in agent.
        DelegateTask,
    }
}

crate::wire_id!(CoopTool, "co-op tool");

/// The largest answer returned to the external agent (the full answer lives in Chat).
const MAX_OUTPUT_CHARS: usize = 6000;

/// What the external agent sees in `initialize`.
pub const INSTRUCTIONS: &str = "Co-op endpoint: delegate a task to Hey Listen's built-in \
audio-analysis agent. Call `delegate_task` with a natural-language `task`, the `project` \
(window label or display name; defaults to the focused project) and `workingDirectory` \
(absolute directory the agent is sandboxed to for the task; defaults to the configured \
workspace). The run is visible live in Hey Listen's Chat sidebar. The response is compact: \
`sessionId`, `status` (done | cancelled), the final `output` (truncated at 6000 characters \
with `truncated: true`), `usage`, and the resolved `project`/`workingDirectory`. Read the \
full transcript from the session in the app if needed.";

/// The endpoint's tool catalog: exactly one tool.
pub fn list() -> Vec<Value> {
    vec![json!({
        "name": CoopTool::DelegateTask.as_ref(),
        "title": "Delegate task",
        "description": "Delegate one task to Hey Listen's built-in audio-analysis agent. \
            The agent works on the selected project window and is sandboxed to the working \
            directory for this run. Its run streams live into the app's Chat sidebar. \
            Returns a compact result (a bounded final answer plus session id and usage), \
            never the whole thread.",
        "annotations": {
            "readOnlyHint": false,
            "destructiveHint": false,
            "idempotentHint": false,
            "openWorldHint": true,
        },
        "inputSchema": {
            "type": "object",
            "properties": {
                "task": {
                    "type": "string",
                    "description": "The task for the built-in agent, in natural language.",
                },
                "project": {
                    "type": "string",
                    "description": "Project window label or display name to work on. \
                                    Defaults to the focused project.",
                },
                "workingDirectory": {
                    "type": "string",
                    "description": "Absolute directory the built-in agent is sandboxed to \
                                    for this task (created when missing). Defaults to the \
                                    configured agent workspace.",
                },
            },
            "required": ["task"],
            "additionalProperties": false,
        },
    })]
}

/// The protocol surface this endpoint serves.
pub fn surface() -> Surface {
    Surface {
        list,
        instructions: INSTRUCTIONS,
    }
}

/// Dispatch one co-op tool call.
pub fn dispatch(app: &AppHandle, tool: &str, args: Value) -> Result<Value, String> {
    let id: CoopTool = tool
        .parse()
        .map_err(|_| format!("unknown co-op tool: {tool}"))?;
    match id {
        CoopTool::DelegateTask => delegate(app, &args),
    }
}

fn delegate(app: &AppHandle, args: &Value) -> Result<Value, String> {
    let task = field(args, "task")
        .ok_or_else(|| "`task` is required and must be a non-empty string".to_string())?;
    let project = field(args, "project");
    let working_directory = field(args, "workingDirectory");
    if let Some(dir) = working_directory {
        if !Path::new(dir).is_absolute() {
            return Err(format!(
                "`workingDirectory` must be an absolute directory path (got `{dir}`)"
            ));
        }
    }
    let target = match project {
        Some(project) => Some(server::resolve_target(app, project)?),
        None => server::target_label(app),
    };
    let workspace = workspace_for(working_directory, config::read(app).normalized().workspace);
    let store = (*app.state::<FileMemory>()).clone();
    let session = store.create_session()?;
    let options = RunOptions {
        target: target.clone(),
        workspace: workspace.clone(),
        origin: AgentOrigin::Coop,
    };
    let receiver = run::start_collect(app.clone(), session.id.clone(), task.to_string(), options)?;
    let outcome = receiver
        .recv()
        .map_err(|_| "the agent run ended without a result".to_string())??;
    Ok(response(
        &session.id,
        target.as_deref(),
        workspace.as_deref(),
        &outcome,
    ))
}

/// The per-task workspace override, falling back to the configured workspace so the
/// response reports the directory the run was actually sandboxed to.
fn workspace_for(requested: Option<&str>, configured: Option<String>) -> Option<String> {
    requested.map(str::to_string).or(configured)
}

fn field<'a>(args: &'a Value, key: &str) -> Option<&'a str> {
    args.get(key)
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|value| !value.is_empty())
}

/// Shape the compact response: bounded output, no reasoning, no tool transcript.
fn response(
    session_id: &str,
    project: Option<&str>,
    working_directory: Option<&str>,
    outcome: &RunOutcome,
) -> Value {
    let (output, truncated) = truncate(&outcome.output, MAX_OUTPUT_CHARS);
    json!({
        "sessionId": session_id,
        "status": if outcome.cancelled { "cancelled" } else { "done" },
        "output": output,
        "truncated": truncated,
        "usage": outcome.usage,
        "project": project,
        "workingDirectory": working_directory,
    })
}

fn truncate(text: &str, max_chars: usize) -> (String, bool) {
    if text.chars().count() <= max_chars {
        return (text.to_string(), false);
    }
    let mut out: String = text.chars().take(max_chars).collect();
    out.push('…');
    (out, true)
}

#[cfg(test)]
mod tests {
    use strum::IntoEnumIterator;

    use super::*;

    #[test]
    fn serde_and_strum_agree_on_every_coop_tool() {
        for tool in CoopTool::iter() {
            let json = serde_json::to_string(&tool).expect("serialize");
            assert_eq!(json, format!("\"{tool}\""));
            let parsed: CoopTool = serde_json::from_str(&json).expect("parse");
            assert_eq!(parsed, tool);
        }
    }

    #[test]
    fn the_catalog_has_exactly_one_tool() {
        let tools = list();
        assert_eq!(tools.len(), 1);
        let tool = &tools[0];
        assert_eq!(tool["name"], CoopTool::DelegateTask.as_ref());
        let properties = tool["inputSchema"]["properties"].as_object().unwrap();
        assert!(properties.contains_key("task"));
        assert!(properties.contains_key("project"));
        assert!(properties.contains_key("workingDirectory"));
        assert_eq!(tool["inputSchema"]["required"], json!(["task"]));
        assert_eq!(surface().instructions, INSTRUCTIONS);
    }

    #[test]
    fn the_coop_surface_serves_only_its_tool() {
        use crate::mcp::protocol;
        let mut dispatch = |tool: &str, _args: Value| Ok(json!({ "tool": tool }));
        let list = protocol::handle_with(
            r#"{"jsonrpc":"2.0","id":1,"method":"tools/list"}"#,
            surface(),
            &mut dispatch,
        )
        .expect("response");
        assert_eq!(list["result"]["tools"].as_array().unwrap().len(), 1);
        let init = protocol::handle_with(
            r#"{"jsonrpc":"2.0","id":2,"method":"initialize","params":{}}"#,
            surface(),
            &mut dispatch,
        )
        .expect("response");
        assert!(init["result"]["instructions"]
            .as_str()
            .unwrap()
            .contains("delegate_task"));
        let call = protocol::handle_with(
            r#"{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"delegate_task","arguments":{"task":"x"}}}"#,
            surface(),
            &mut dispatch,
        )
        .expect("response");
        assert!(call["result"]["content"][0]["text"]
            .as_str()
            .unwrap()
            .contains("delegate_task"));
    }

    #[test]
    fn the_output_is_truncated_with_a_flag() {
        let (short, truncated) = truncate("hello", 10);
        assert_eq!(short, "hello");
        assert!(!truncated);
        let (long, truncated) = truncate("abcdef", 4);
        assert_eq!(long, "abcd…");
        assert!(truncated);
        let usage = crate::agent::usage::AgentUsage::default();
        let response = response(
            "session-1",
            Some("main"),
            Some("/tmp/out"),
            &RunOutcome {
                output: "done".into(),
                usage,
                cancelled: false,
            },
        );
        assert_eq!(response["status"], "done");
        assert_eq!(response["sessionId"], "session-1");
        assert_eq!(response["project"], "main");
        assert_eq!(response["workingDirectory"], "/tmp/out");
        assert_eq!(response["truncated"], false);
        assert!(response.get("messages").is_none(), "no full thread");
    }

    #[test]
    fn the_response_reports_the_workspace_that_will_be_used() {
        assert_eq!(
            workspace_for(Some("/abs/task"), Some("/abs/configured".into())).as_deref(),
            Some("/abs/task")
        );
        assert_eq!(
            workspace_for(None, Some("/abs/configured".into())).as_deref(),
            Some("/abs/configured")
        );
        assert_eq!(workspace_for(None, None), None);
    }
}

//! Session transcripts for the Chat sidebar (M49.F).
//!
//! Persisted sessions store Rig's provider-agnostic [`Message`]s. The Chat sidebar
//! needs a flat, display-ready sequence, so this module projects them onto
//! [`AgentTranscriptItem`] — the same vocabulary the live `agent:event` feed uses
//! (`events.rs`) — without leaking Rig's internal message shape onto the wire.

use rig::completion::message::{AssistantContent, Message, UserContent};
use rig::message::ToolResultContent;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// One displayable entry in a persisted session's transcript.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, ts_rs::TS)]
#[serde(tag = "type", rename_all = "camelCase")]
#[ts(export)]
pub enum AgentTranscriptItem {
    /// A user message.
    User { text: String },
    /// Assistant answer text.
    Assistant { text: String },
    /// The model's reasoning, when the provider persisted it.
    Reasoning { text: String },
    /// A tool call the model made.
    ToolCall {
        call: String,
        tool: String,
        arguments: Value,
    },
    /// A tool call's answer.
    ToolResult {
        call: String,
        tool: String,
        ok: bool,
        text: String,
    },
}

/// Project Rig messages into display-ready transcript items, preserving order.
pub fn items(messages: &[Message]) -> Vec<AgentTranscriptItem> {
    let mut out = Vec::new();
    for message in messages {
        match message {
            Message::System { .. } => {}
            Message::User { content } => {
                for part in content {
                    match part {
                        UserContent::Text(text) => push_text(&mut out, text.text.clone(), true),
                        UserContent::ToolResult(result) => {
                            out.push(AgentTranscriptItem::ToolResult {
                                call: result.call.to_string(),
                                tool: result.name.to_string(),
                                ok: !result.is_error,
                                text: content_text(&result.content),
                            })
                        }
                        _ => {}
                    }
                }
            }
            Message::Assistant(assistant) => {
                for part in &assistant.content {
                    match part {
                        AssistantContent::Text(text) => {
                            push_text(&mut out, text.text.clone(), false);
                        }
                        AssistantContent::Reasoning(reasoning) => {
                            if !reasoning.text.trim().is_empty() {
                                out.push(AgentTranscriptItem::Reasoning {
                                    text: reasoning.text.clone(),
                                });
                            }
                        }
                        AssistantContent::ToolCall(call) => {
                            out.push(AgentTranscriptItem::ToolCall {
                                call: call.id.to_string(),
                                tool: call.function.name.to_string(),
                                arguments: Value::Object(call.function.arguments.clone()),
                            })
                        }
                        _ => {}
                    }
                }
            }
        }
    }
    out
}

fn push_text(out: &mut Vec<AgentTranscriptItem>, text: String, user: bool) {
    if text.trim().is_empty() {
        return;
    }
    out.push(if user {
        AgentTranscriptItem::User { text }
    } else {
        AgentTranscriptItem::Assistant { text }
    });
}

/// Join a tool result's content blocks into one display string (bounded for the UI).
pub(crate) fn content_text(content: &[ToolResultContent]) -> String {
    let mut parts = Vec::new();
    for item in content {
        match item {
            ToolResultContent::Text(text) => parts.push(text.text.clone()),
            ToolResultContent::Json { value } => parts.push(value.to_string()),
            _ => {}
        }
    }
    let joined = parts.join("\n");
    if joined.chars().count() > 4000 {
        let mut short: String = joined.chars().take(4000).collect();
        short.push('…');
        short
    } else {
        joined
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use rig::completion::message::{CallId, ToolCall, ToolFunction, ToolResult};
    use rig::message::ToolName;
    use serde_json::json;

    #[test]
    fn text_messages_project_in_order() {
        let messages = vec![
            Message::user("  Analyze the window  "),
            Message::assistant("It peaks at 440 Hz."),
        ];
        assert_eq!(
            items(&messages),
            vec![
                AgentTranscriptItem::User {
                    text: "  Analyze the window  ".into()
                },
                AgentTranscriptItem::Assistant {
                    text: "It peaks at 440 Hz.".into()
                },
            ]
        );
    }

    #[test]
    fn tool_calls_and_results_project_with_identity_and_status() {
        let call = CallId::from_wire("call-1");
        let name = ToolName::new("run_analysis").expect("name");
        let tool_call = ToolCall::new(
            call.clone(),
            ToolFunction::new(name.clone(), json!({"tool":"spectrum"})),
        );
        let result = ToolResult {
            call: call.clone(),
            name: name.clone(),
            content: vec![ToolResultContent::text("ok")],
            is_error: false,
        };
        let messages = vec![
            Message::Assistant(rig::message::AssistantMessage::new(vec![
                AssistantContent::ToolCall(tool_call),
            ])),
            Message::User {
                content: vec![UserContent::ToolResult(result)],
            },
        ];
        assert_eq!(
            items(&messages),
            vec![
                AgentTranscriptItem::ToolCall {
                    call: "call-1".into(),
                    tool: "run_analysis".into(),
                    arguments: json!({"tool":"spectrum"}),
                },
                AgentTranscriptItem::ToolResult {
                    call: "call-1".into(),
                    tool: "run_analysis".into(),
                    ok: true,
                    text: "ok".into(),
                },
            ]
        );
    }

    #[test]
    fn blank_text_and_system_messages_are_skipped() {
        let messages = vec![
            Message::System {
                content: "hidden".into(),
            },
            Message::User {
                content: vec![UserContent::Text("   ".into())],
            },
            Message::assistant("   "),
        ];
        assert!(items(&messages).is_empty());
    }
}

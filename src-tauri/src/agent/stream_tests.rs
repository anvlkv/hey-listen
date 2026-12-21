//! Streaming agent-loop tests with Rig's scripted mock stream (M49.D).
//!
//! These drive `drive_stream` directly (no Tauri app): streaming deltas, tool events,
//! per-call usage, persisted totals, and a provider error ending the run.

use futures::channel::oneshot;
use rig::completion::Usage;
use rig::test_utils::{MockCompletionModel, MockStreamEvent};
use serde_json::json;
use tauri::async_runtime::block_on;

use crate::mcp::backend::Backend;

use super::events::AgentEventKind;
use super::loop_tests::{state_with_source, Harness};
use super::run::drive_stream;

fn run_stream(
    h: &Harness,
    stream: rig::agent::StreamingResult,
) -> (Result<(), String>, Vec<AgentEventKind>) {
    let (_cancel, cancel_rx) = oneshot::channel::<()>();
    let mut events = Vec::new();
    let result = block_on(drive_stream(
        stream,
        &h.session,
        &h.store,
        cancel_rx,
        |event| events.push(event),
    ));
    (result, events)
}

#[test]
fn streaming_emits_tool_and_delta_events_and_records_usage() {
    let h = Harness::new(state_with_source(), Backend::LiveVisible);
    let model = MockCompletionModel::from_stream_turns([
        vec![
            MockStreamEvent::tool_call("call_1", "get_analyzer", json!({ "id": "spectrum" })),
            MockStreamEvent::final_response(
                Usage::new()
                    .input_tokens(10)
                    .output_tokens(2)
                    .total_tokens(12),
            ),
        ],
        vec![
            MockStreamEvent::text("The "),
            MockStreamEvent::text("answer"),
            MockStreamEvent::final_response(
                Usage::new()
                    .input_tokens(12)
                    .output_tokens(3)
                    .total_tokens(15),
            ),
        ],
    ]);
    let stream = h
        .agent(model)
        .prompt("go")
        .conversation(h.session.clone())
        .max_turns(4)
        .stream();
    let (result, events) = run_stream(&h, stream);
    assert!(result.is_ok(), "{result:?}");

    let deltas: String = events
        .iter()
        .filter_map(|event| match event {
            AgentEventKind::TextDelta { text } => Some(text.as_str()),
            _ => None,
        })
        .collect();
    assert_eq!(deltas, "The answer");
    assert!(events.iter().any(|event| matches!(
        event,
        AgentEventKind::ToolCall { tool, .. } if tool == "get_analyzer"
    )));
    assert!(events.iter().any(|event| matches!(
        event,
        AgentEventKind::ToolResult { tool, ok: true, .. } if tool == "get_analyzer"
    )));
    assert!(events
        .iter()
        .any(|event| matches!(event, AgentEventKind::Usage { .. })));
    let done = events
        .iter()
        .find_map(|event| match event {
            AgentEventKind::Done {
                output,
                usage,
                cancelled,
            } => Some((output.clone(), *usage, *cancelled)),
            _ => None,
        })
        .expect("Done event");
    assert_eq!(done.0, "The answer");
    assert!(!done.2);
    assert_eq!(done.1.tool_calls, 1);
    assert_eq!(done.1.requests, 2);
    assert_eq!(done.1.total_tokens, 27);
    assert_eq!(done.1.context_tokens, 15, "the last call's context size");

    let usage = h.store.ensure_session(&h.session).expect("session").usage;
    assert_eq!(usage.total_tokens, 27);
    assert_eq!(usage.requests, 2);
    assert_eq!(usage.tool_calls, 1);
    h.cleanup();
}

#[test]
fn a_provider_error_ends_the_stream_without_a_done_event() {
    let h = Harness::new(state_with_source(), Backend::SilentLive);
    let model = MockCompletionModel::from_stream_turns([[
        MockStreamEvent::text("partial"),
        MockStreamEvent::error("upstream down"),
    ]]);
    let stream = h.agent(model).prompt("go").max_turns(3).stream();
    let (result, events) = run_stream(&h, stream);
    let error = result.expect_err("the run fails");
    assert!(error.contains("upstream down"), "{error}");
    assert!(events
        .iter()
        .any(|event| matches!(event, AgentEventKind::TextDelta { .. })));
    assert!(!events
        .iter()
        .any(|event| matches!(event, AgentEventKind::Done { .. })));
    h.cleanup();
}

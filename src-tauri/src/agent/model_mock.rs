//! The E2E-only scripted completion models behind the `e2e` Cargo feature (M49 follow-up).
//!
//! Everything here is compiled out of a normal build: the `code` is gated in
//! `agent/mod.rs`. The sentinel model ids replace a provider client with Rig's
//! `MockCompletionModel`, so the E2E spec and the GUI capture scenes drive the real agent
//! loop and UI without an API key or network. `e2e-mock` streams reasoning, a `get_state`
//! call, a data-carrying `run_analysis` (spectralCentroid on the current window) and a
//! final answer with usage; `e2e-mock-error` streams a provider error; `deepseek-r1:8b`
//! is a capture-only alias so screenshots name a plausible local model.

use rig::operation::Completion;
use rig::DynModel;

/// The E2E sentinel model that drives the scripted tool-call + answer run.
///
/// `npm run build:e2e` enables the `e2e` Cargo feature (and `rig/test-utils`); a normal
/// build treats these ids as ordinary provider model names. Configure `provider: ollama`
/// (no key required) with this model id in the E2E agent spec.
pub const MOCK_MODEL: &str = "e2e-mock";

/// The E2E sentinel that streams a provider error, for the Chat error path.
pub const MOCK_ERROR_MODEL: &str = "e2e-mock-error";

/// A realistic-looking model id served by the same script, used by the GUI capture scenes
/// so screenshots show a plausible local model instead of the `e2e-mock` sentinel.
pub const MOCK_CAPTURE_MODEL: &str = "deepseek-r1:8b";

/// The scripted streaming turns for an E2E sentinel id, or `None` for a real model.
pub fn mock_turns(model_id: &str) -> Option<Vec<Vec<rig::test_utils::MockStreamEvent>>> {
    use rig::completion::Usage;
    use rig::test_utils::MockStreamEvent as Event;
    use serde_json::json;

    let turns = match model_id {
        MOCK_MODEL | MOCK_CAPTURE_MODEL => vec![
            vec![
                Event::reasoning("Inspecting the loaded project and the analysis window."),
                Event::tool_call("call_e2e_state", "get_state", json!({})),
                Event::final_response(
                    Usage::new()
                        .input_tokens(1000)
                        .output_tokens(200)
                        .total_tokens(1200),
                ),
            ],
            vec![
                Event::reasoning("Measuring spectral brightness across the loop."),
                Event::tool_call(
                    "call_e2e_spectral_centroid",
                    "run_analysis",
                    json!({
                        "tool": "spectralCentroid",
                        "includeData": true,
                        "maxPoints": 48,
                        "display": false
                    }),
                ),
                Event::final_response(
                    Usage::new()
                        .input_tokens(1500)
                        .output_tokens(300)
                        .total_tokens(1800),
                ),
            ],
            vec![
                Event::text(
                    "The loop is brightest around 59.2 s: the spectral centroid peaks at about 2022 Hz there, and falls to about 112 Hz near 63.9 s \u{2014} the darkest point. I measured spectralCentroid over the 52.0\u{2013}83.2 s window; the chart is above and the project is unchanged.",
                ),
                Event::final_response(
                    Usage::new()
                        .input_tokens(2000)
                        .output_tokens(400)
                        .total_tokens(2400),
                ),
            ],
        ],
        MOCK_ERROR_MODEL => vec![vec![Event::error("mock provider failure")]],
        _ => return None,
    };
    Some(turns)
}

/// Build the scripted mock completion model for an E2E sentinel model id.
pub fn mock_model(model_id: &str) -> Option<DynModel<Completion>> {
    use rig::test_utils::MockCompletionModel;

    let turns = mock_turns(model_id)?;
    Some(MockCompletionModel::from_stream_turns(turns).erase())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agent::config::AgentConfig;
    use crate::agent::model::build;
    use crate::agent::provider::AgentProvider;

    fn config(provider: AgentProvider, model: &str) -> AgentConfig {
        AgentConfig {
            provider,
            model: model.to_string(),
            ..AgentConfig::default()
        }
    }

    #[test]
    fn the_e2e_sentinels_build_without_a_key_and_script_the_expected_loop() {
        // Ollama needs no key/dependency on network; both sentinels replace its model.
        assert!(build(&config(AgentProvider::Ollama, MOCK_MODEL), None).is_ok());
        assert!(build(&config(AgentProvider::Ollama, MOCK_ERROR_MODEL), None).is_ok());

        let turns = mock_turns(MOCK_MODEL).expect("mock script");
        assert_eq!(turns.len(), 3, "state, analyzer and final text turns");
        assert!(
            mock_turns(MOCK_CAPTURE_MODEL).is_some(),
            "the capture alias shares the script"
        );
        assert!(matches!(
            &turns[0][0],
            rig::test_utils::MockStreamEvent::Reasoning { text, .. } if !text.is_empty()
        ));
        assert!(
            matches!(&turns[0][1], rig::test_utils::MockStreamEvent::ToolCall { name, .. }
                if name == "get_state"),
            "{:?}",
            turns[0][1]
        );
        assert!(matches!(
            &turns[1][1],
            rig::test_utils::MockStreamEvent::ToolCall { name, .. } if name == "run_analysis"
        ));
        assert!(matches!(
            &turns[2][0],
            rig::test_utils::MockStreamEvent::Text(text) if !text.is_empty()
        ));
        let error = mock_turns(MOCK_ERROR_MODEL).expect("error script");
        assert!(matches!(
            &error[0][0],
            rig::test_utils::MockStreamEvent::Error(_)
        ));
        assert!(
            mock_turns("llama3.2").is_none(),
            "a real model is not mocked"
        );

        // Provider validation still applies before the sentinel branch.
        let keyed = build(&config(AgentProvider::Anthropic, MOCK_MODEL), None);
        assert!(keyed.is_err(), "a keyed provider still requires its key");
    }
}

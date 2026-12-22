//! Provider clients and the Rig completion model builder (M49.C/M49.D).
//!
//! One helper per provider builds the client on the shared transport; model
//! discovery ([`super::models::list`]) and the agent run ([`build`]) both use them, so
//! the endpoint/key handling cannot drift between listing models and calling one.

use rig::operation::Completion;
use rig::providers::anthropic::{Anthropic, AnthropicConfig};
use rig::providers::gemini::{Gemini, GeminiConfig};
use rig::providers::ollama::{Ollama, OllamaConfig};
use rig::providers::openai::{OpenAI, OpenAIConfig};
use rig::DynModel;

use super::config::AgentConfig;
use super::provider::AgentProvider;

/// An OpenAI client (or an OpenAI-compatible endpoint) on the shared transport.
pub(crate) fn openai_client(base_url: Option<&str>, key: &str) -> OpenAI {
    let mut config = OpenAIConfig::new(key);
    if let Some(url) = base_url {
        config = config.with_base_url(url);
    }
    config.client()
}

/// An Anthropic client on the shared transport.
pub(crate) fn anthropic_client(base_url: Option<&str>, key: &str) -> Anthropic {
    let mut config = AnthropicConfig::new(key);
    if let Some(url) = base_url {
        config = config.with_base_url(url);
    }
    config.client()
}

/// A Gemini client on the shared transport.
pub(crate) fn gemini_client(base_url: Option<&str>, key: &str) -> Gemini {
    let mut config = GeminiConfig::new(key);
    if let Some(url) = base_url {
        config = config.with_base_url(url);
    }
    config.client()
}

/// An Ollama client on the shared transport (a key is optional).
pub(crate) fn ollama_client(base_url: Option<&str>, key: &str) -> Ollama {
    let mut config = OllamaConfig::new();
    if let Some(url) = base_url {
        config = config.with_base_url(url);
    }
    if !key.is_empty() {
        config = config.with_api_key(key.to_string());
    }
    config.client()
}

/// The E2E-only sentinel model that drives a scripted tool-call + answer run without a
/// provider, API key, or network.
///
/// `npm run build:e2e` enables the `e2e` Cargo feature (and `rig/test-utils`); a normal
/// build treats these ids as ordinary provider model names. Configure `provider: ollama`
/// (no key required) with this model id in the E2E agent spec.
#[cfg(feature = "e2e")]
pub const MOCK_MODEL: &str = "e2e-mock";

/// The E2E-only sentinel that streams a provider error, for the Chat error path.
#[cfg(feature = "e2e")]
pub const MOCK_ERROR_MODEL: &str = "e2e-mock-error";

/// A realistic-looking model id served by the same script, used by the GUI capture scenes
/// so screenshots show a plausible local model instead of the `e2e-mock` sentinel.
#[cfg(feature = "e2e")]
pub const MOCK_CAPTURE_MODEL: &str = "deepseek-r1:8b";

/// The scripted streaming turns for an E2E sentinel id, or `None` for a real model.
#[cfg(feature = "e2e")]
fn mock_turns(model_id: &str) -> Option<Vec<Vec<rig::test_utils::MockStreamEvent>>> {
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
#[cfg(feature = "e2e")]
fn mock_model(model_id: &str) -> Option<DynModel<Completion>> {
    use rig::test_utils::MockCompletionModel;

    let turns = mock_turns(model_id)?;
    Some(MockCompletionModel::from_stream_turns(turns).erase())
}

/// The Rig reasoning option for a configured run (none when the model does not reason).
pub fn reasoning_for(config: &AgentConfig) -> Option<rig::completion::Reasoning> {
    let spec = super::models::catalog_spec(config.provider, &config.model);
    super::thinking::to_reasoning(config.thinking, spec)
}

/// Build the completion model for a configured provider/model/key, erased so the
/// agent run does not care which provider it talks to.
///
/// The endpoint is a native Rig client for the hosted/local providers;
/// `openai-compatible` uses the Chat Completions route of an
/// [`OpenAIConfig`] endpoint (qwen, fish, higgs, a gateway, …). The E2E build also
/// serves [`MOCK_MODEL`] / [`MOCK_ERROR_MODEL`] with Rig's scripted mock model.
pub fn build(config: &AgentConfig, key: Option<&str>) -> Result<DynModel<Completion>, String> {
    let model_id = config.model.trim();
    if model_id.is_empty() {
        return Err("choose an agent model first".to_string());
    }
    let provider = config.provider;
    let key = key.unwrap_or("").trim();
    if provider.requires_key() && key.is_empty() {
        return Err(format!("set an API key for {provider} first"));
    }
    let base_url = config
        .base_url
        .as_deref()
        .map(str::trim)
        .filter(|url| !url.is_empty());
    if provider == AgentProvider::OpenAiCompatible && base_url.is_none() {
        return Err("an OpenAI-compatible provider needs a base URL".to_string());
    }
    #[cfg(feature = "e2e")]
    if let Some(model) = mock_model(model_id) {
        return Ok(model);
    }
    let model: DynModel<Completion> = match provider {
        AgentProvider::OpenAi => openai_client(base_url, key).completion(model_id).erase(),
        AgentProvider::Anthropic => anthropic_client(base_url, key).completion(model_id).erase(),
        AgentProvider::Gemini => gemini_client(base_url, key).completion(model_id).erase(),
        AgentProvider::Ollama => ollama_client(base_url, key).completion(model_id).erase(),
        // The compatible route stays on Chat Completions: gateways commonly lack
        // the Responses API the official dialect defaults to.
        AgentProvider::OpenAiCompatible => openai_client(base_url, key).chat(model_id).erase(),
    };
    Ok(model)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn config(provider: AgentProvider, model: &str, base_url: Option<&str>) -> AgentConfig {
        AgentConfig {
            provider,
            model: model.to_string(),
            base_url: base_url.map(str::to_string),
            ..AgentConfig::default()
        }
    }

    #[test]
    fn an_missing_model_fails_before_building() {
        let error =
            build(&config(AgentProvider::OpenAi, "  ", None), Some("k")).expect_err("empty model");
        assert!(error.contains("choose an agent model"), "{error}");
    }

    #[test]
    fn a_hosted_provider_needs_a_key() {
        let error = build(
            &config(AgentProvider::Anthropic, "claude-sonnet-4-5", None),
            None,
        )
        .expect_err("missing key");
        assert!(error.contains("set an API key"), "{error}");
        // Ollama is local and needs none.
        assert!(build(&config(AgentProvider::Ollama, "llama3.2", None), None).is_ok());
    }

    #[test]
    fn an_openai_compatible_endpoint_needs_a_base_url_and_builds_with_one() {
        let missing = build(&config(AgentProvider::OpenAiCompatible, "qwen", None), None)
            .expect_err("no base url");
        assert!(missing.contains("base URL"), "{missing}");

        let built = build(
            &config(
                AgentProvider::OpenAiCompatible,
                "qwen",
                Some("http://localhost:8000/v1"),
            ),
            None,
        );
        assert!(built.is_ok());
    }

    #[cfg(feature = "e2e")]
    #[test]
    fn the_e2e_sentinels_build_without_a_key_and_script_the_expected_loop() {
        // Ollama needs no key/dependency on network; both sentinels replace its model.
        assert!(build(&config(AgentProvider::Ollama, MOCK_MODEL, None), None).is_ok());
        assert!(build(&config(AgentProvider::Ollama, MOCK_ERROR_MODEL, None), None).is_ok());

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
        let keyed = build(&config(AgentProvider::Anthropic, MOCK_MODEL, None), None);
        assert!(keyed.is_err(), "a keyed provider still requires its key");
    }
}

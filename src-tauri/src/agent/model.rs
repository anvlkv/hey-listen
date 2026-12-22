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
/// serves its sentinel model ids through [`super::model_mock`] with Rig's scripted mock
/// model.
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
    if let Some(model) = super::model_mock::mock_model(model_id) {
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
}

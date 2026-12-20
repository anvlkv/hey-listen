//! Agent model discovery and modality facts (M49.C).
//!
//! The picker is fed by the provider's own listing endpoint where Rig supports one;
//! OpenAI-compatible endpoints return `manual: true` so the user can type a model id.
//! The audio flags are **derived from the model**, never hand-set: Rig's built-in catalog
//! supplies audio input modalities, and a small id heuristic fills the gaps for models the
//! catalog does not list.

use rig::catalog::Catalog;
use rig::model::{ModelInfo, ModelList};
use rig::providers::anthropic::AnthropicConfig;
use rig::providers::gemini::GeminiConfig;
use rig::providers::ollama::OllamaConfig;
use rig::providers::openai::OpenAIConfig;
use rig::providers::registry::ProviderId;
use serde::{Deserialize, Serialize};

use super::provider::AgentProvider;

/// A model the agent can be configured to use.
#[derive(Debug, Clone, Serialize, Deserialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AgentModel {
    pub id: String,
    pub name: String,
    pub audio_input: bool,
    pub audio_output: bool,
}

/// The model picker's answer: the fetched models, or the manual-entry flag.
#[derive(Debug, Clone, Serialize, Deserialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AgentModels {
    pub models: Vec<AgentModel>,
    /// The provider has no usable listing endpoint; let the user type a model id.
    pub manual: bool,
}

/// What one model id can do with audio, derived from Rig's catalog and a naming fallback.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct AudioCapabilities {
    pub audio_input: bool,
    pub audio_output: bool,
}

const INPUT_HINTS: &[&str] = &["omni", "audio", "realtime", "voxtral", "whisper", "chirp"];
const OUTPUT_HINTS: &[&str] = &["tts", "speech", "voice", "omni", "audio"];

/// Derive the audio modalities for `provider`'s `model`.
pub fn capabilities(provider: AgentProvider, model: &str) -> AudioCapabilities {
    let model = model.trim();
    let spec = provider
        .catalog_vendor()
        .and_then(ProviderId::catalog)
        .and_then(|id| Catalog::builtin().find(id, model));
    let id = model.to_ascii_lowercase();
    let display_name = spec
        .map(|spec| spec.display_name.to_ascii_lowercase())
        .unwrap_or_default();
    let audio_input = spec.is_some_and(|spec| spec.input.audio) || has_hint(&id, INPUT_HINTS);
    let audio_output = has_hint(&id, OUTPUT_HINTS) || has_hint(&display_name, OUTPUT_HINTS);
    AudioCapabilities {
        audio_input,
        audio_output,
    }
}

fn has_hint(text: &str, hints: &[&str]) -> bool {
    hints.iter().any(|hint| text.contains(hint))
}

/// Ask the provider for its models, or tell the picker to fall back to manual entry.
pub async fn list(
    provider: AgentProvider,
    base_url: Option<&str>,
    key: Option<&str>,
) -> Result<AgentModels, String> {
    if !provider.lists_models() {
        return Ok(AgentModels {
            models: Vec::new(),
            manual: true,
        });
    }
    let key = key.unwrap_or("").trim();
    if provider.requires_key() && key.is_empty() {
        return Err(format!("set an API key for {provider} first"));
    }
    let base_url = base_url.map(str::trim).filter(|url| !url.is_empty());
    let listed = match provider {
        AgentProvider::OpenAi => {
            let mut config = OpenAIConfig::new(key);
            if let Some(url) = base_url {
                config = config.with_base_url(url);
            }
            config.client().list_models().await
        }
        AgentProvider::Anthropic => {
            let mut config = AnthropicConfig::new(key);
            if let Some(url) = base_url {
                config = config.with_base_url(url);
            }
            config.client().list_models().await
        }
        AgentProvider::Gemini => {
            let mut config = GeminiConfig::new(key);
            if let Some(url) = base_url {
                config = config.with_base_url(url);
            }
            config.client().list_models().await
        }
        AgentProvider::Ollama => {
            let mut config = OllamaConfig::new();
            if let Some(url) = base_url {
                config = config.with_base_url(url);
            }
            if !key.is_empty() {
                config = config.with_api_key(key.to_string());
            }
            config.client().list_models().await
        }
        AgentProvider::OpenAiCompatible => unreachable!("handled by lists_models above"),
    }
    .map_err(|err| format!("could not list models for {provider}: {err}"))?;
    Ok(AgentModels {
        models: map_models(provider, listed),
        manual: false,
    })
}

fn map_models(provider: AgentProvider, listed: ModelList) -> Vec<AgentModel> {
    listed
        .iter()
        .map(|info| agent_model(provider, info))
        .collect()
}

fn agent_model(provider: AgentProvider, info: &ModelInfo) -> AgentModel {
    let caps = capabilities(provider, &info.id);
    AgentModel {
        id: info.id.clone(),
        name: info.display_name().to_string(),
        audio_input: caps.audio_input,
        audio_output: caps.audio_output,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use rig::model::ModelList;

    #[test]
    fn catalog_models_derive_their_audio_modalities() {
        let gemini = capabilities(AgentProvider::Gemini, "gemini-2.5-flash");
        assert!(gemini.audio_input);
        assert!(!gemini.audio_output);

        let tts = capabilities(AgentProvider::OpenAi, "tts-1");
        assert!(!tts.audio_input);
        assert!(tts.audio_output);

        let text = capabilities(AgentProvider::Anthropic, "claude-sonnet-4-5");
        assert!(!text.audio_input);
        assert!(!text.audio_output);
    }

    #[test]
    fn unlisted_audio_models_fall_back_to_the_model_id() {
        let omni = capabilities(AgentProvider::OpenAiCompatible, "qwen2.5-omni-7b");
        assert!(omni.audio_input);
        assert!(omni.audio_output);

        let plain = capabilities(AgentProvider::OpenAiCompatible, "some-chat-model");
        assert_eq!(plain, AudioCapabilities::default());
    }

    #[test]
    fn listed_models_carry_their_derived_capabilities() {
        let list = ModelList::new(vec![
            ModelInfo::new("tts-1", "TTS-1"),
            ModelInfo::from_id("custom-chat"),
        ]);
        let models = map_models(AgentProvider::OpenAi, list);
        assert_eq!(models.len(), 2);
        assert_eq!(models[0].id, "tts-1");
        assert_eq!(models[0].name, "TTS-1");
        assert!(models[0].audio_output);
        assert!(!models[0].audio_input);
        assert_eq!(models[1].name, "custom-chat");
        assert!(!models[1].audio_input);
        assert!(!models[1].audio_output);
    }

    #[test]
    fn an_openai_compatible_provider_asks_for_manual_entry() {
        let result =
            tauri::async_runtime::block_on(list(AgentProvider::OpenAiCompatible, None, None))
                .expect("manual fallback");
        assert!(result.manual);
        assert!(result.models.is_empty());
    }
}

//! The built-in agent's non-secret configuration (M49.C).
//!
//! Persisted in the `tauri-plugin-store` file under the app **data** dir. API keys never
//! live here: they are in [`super::secrets`] (Stronghold). The `audio_input` /
//! `audio_output` flags are derived from the selected model whenever the config is read or
//! written, so they cannot be hand-set inconsistently.

use serde::{Deserialize, Serialize};
use serde_json::json;
use tauri::{AppHandle, Runtime};
use tauri_plugin_store::StoreExt;

use super::models::capabilities;
use super::provider::AgentProvider;
use super::thinking::{self, AgentThinking};

/// The store file holding the agent configuration (separate from the MCP settings and
/// their runtime advertisement).
pub const STORE_FILE: &str = "agent-settings.json";

const KEY_PROVIDER: &str = "provider";
const KEY_MODEL: &str = "model";
const KEY_BASE_URL: &str = "baseUrl";
const KEY_AUDIO_INPUT: &str = "audioInput";
const KEY_AUDIO_OUTPUT: &str = "audioOutput";
const KEY_FOLLOW: &str = "follow";
const KEY_WORKSPACE: &str = "workspace";
const KEY_THINKING: &str = "thinking";

/// The persisted agent configuration (everything that is not a secret).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, ts_rs::TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct AgentConfig {
    /// The provider the run talks to.
    pub provider: AgentProvider,
    /// The provider's model id.
    pub model: String,
    /// An optional endpoint override (required for `openai-compatible`).
    pub base_url: Option<String>,
    /// Derived: the model reads audio (the `listen` tool is offered).
    pub audio_input: bool,
    /// Derived: the model can generate audio.
    pub audio_output: bool,
    /// Whether agent tool calls follow the focused window's live project.
    pub follow: bool,
    /// The directory the built-in agent is sandboxed to: it may read and write files
    /// only here (exports, saved projects, graph/script files). `None` = no file access.
    pub workspace: Option<String>,
    /// Selected reasoning effort, normalized to the model's supported options.
    pub thinking: AgentThinking,
    /// Derived: effort options the selected model supports (empty = no reasoning knob).
    pub thinking_options: Vec<AgentThinking>,
    /// Derived: the selected model's context window, when the catalog knows it.
    pub context_window: Option<u32>,
}

impl Default for AgentConfig {
    fn default() -> Self {
        Self {
            provider: AgentProvider::default(),
            model: String::new(),
            base_url: None,
            audio_input: false,
            audio_output: false,
            follow: true,
            workspace: None,
            thinking: AgentThinking::Off,
            thinking_options: Vec::new(),
            context_window: None,
        }
    }
}

impl AgentConfig {
    /// Trim the free-text fields and recompute the derived audio flags.
    pub fn normalized(mut self) -> Self {
        self.model = self.model.trim().to_string();
        self.base_url = self
            .base_url
            .map(|url| url.trim().to_string())
            .filter(|url| !url.is_empty());
        self.workspace = self
            .workspace
            .map(|dir| dir.trim().to_string())
            .filter(|dir| !dir.is_empty());
        let caps = capabilities(self.provider, &self.model);
        self.audio_input = caps.audio_input;
        self.audio_output = caps.audio_output;
        self.context_window = caps.context_window;
        self.thinking_options = caps.thinking_options;
        self.thinking =
            thinking::normalize(self.thinking, &self.thinking_options, caps.thinking_default);
        self
    }
}

/// Read the persisted config (missing keys take their defaults; the audio flags are
/// recomputed from the selected model).
pub fn read<R: Runtime>(app: &AppHandle<R>) -> AgentConfig {
    let default = AgentConfig::default();
    let Ok(store) = app.store(STORE_FILE) else {
        return default;
    };
    let provider = store
        .get(KEY_PROVIDER)
        .and_then(|value| {
            value
                .as_str()
                .and_then(|id| id.parse::<AgentProvider>().ok())
        })
        .unwrap_or(default.provider);
    let model = store
        .get(KEY_MODEL)
        .and_then(|value| value.as_str().map(str::to_string))
        .unwrap_or(default.model);
    let base_url = store
        .get(KEY_BASE_URL)
        .and_then(|value| value.as_str().map(str::to_string));
    let follow = store
        .get(KEY_FOLLOW)
        .and_then(|value| value.as_bool())
        .unwrap_or(default.follow);
    let workspace = store
        .get(KEY_WORKSPACE)
        .and_then(|value| value.as_str().map(str::to_string));
    let thinking = store
        .get(KEY_THINKING)
        .and_then(|value| {
            value
                .as_str()
                .and_then(|id| id.parse::<AgentThinking>().ok())
        })
        .unwrap_or(default.thinking);
    AgentConfig {
        provider,
        model,
        base_url,
        audio_input: false,
        audio_output: false,
        follow,
        workspace,
        thinking,
        thinking_options: Vec::new(),
        context_window: None,
    }
    .normalized()
}

/// Persist the config (the caller passes a [`AgentConfig::normalized`] value).
pub fn write<R: Runtime>(app: &AppHandle<R>, config: &AgentConfig) {
    let Ok(store) = app.store(STORE_FILE) else {
        return;
    };
    store.set(KEY_PROVIDER, json!(config.provider));
    store.set(KEY_MODEL, json!(config.model));
    store.set(KEY_BASE_URL, json!(config.base_url));
    store.set(KEY_AUDIO_INPUT, json!(config.audio_input));
    store.set(KEY_AUDIO_OUTPUT, json!(config.audio_output));
    store.set(KEY_FOLLOW, json!(config.follow));
    store.set(KEY_WORKSPACE, json!(config.workspace));
    store.set(KEY_THINKING, json!(config.thinking));
    if let Err(err) = store.save() {
        log::warn!("could not persist the agent settings: {err}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_default_config_is_openai_with_follow_on() {
        let config = AgentConfig::default();
        assert_eq!(config.provider, AgentProvider::OpenAi);
        assert!(config.model.is_empty());
        assert_eq!(config.base_url, None);
        assert!(!config.audio_input);
        assert!(!config.audio_output);
        assert!(config.follow);
        assert_eq!(config.workspace, None);
        assert_eq!(config.thinking, AgentThinking::Off);
        assert!(config.thinking_options.is_empty());
        assert_eq!(config.context_window, None);
    }

    #[test]
    fn normalization_trims_fields_and_derives_the_audio_flags() {
        let config = AgentConfig {
            provider: AgentProvider::Gemini,
            model: "  gemini-2.5-flash  ".into(),
            base_url: Some("  ".into()),
            audio_input: false,
            audio_output: true,
            follow: false,
            workspace: Some("  /tmp/agent-out  ".into()),
            thinking: AgentThinking::High,
            thinking_options: Vec::new(),
            context_window: None,
        }
        .normalized();
        assert_eq!(config.model, "gemini-2.5-flash");
        assert_eq!(config.base_url, None);
        assert_eq!(config.workspace.as_deref(), Some("/tmp/agent-out"));
        assert!(config.audio_input, "derived from the catalog");
        assert!(!config.audio_output, "hand-set flags are replaced");
        assert!(config.context_window.is_some());
        assert!(
            config.thinking_options.contains(&config.thinking),
            "the selection is normalized to the model's options"
        );
    }

    #[test]
    fn config_round_trips_through_json() {
        let config = AgentConfig {
            provider: AgentProvider::OpenAiCompatible,
            model: "qwen-omni".into(),
            base_url: Some("http://localhost:8000/v1".into()),
            audio_input: true,
            audio_output: true,
            follow: false,
            workspace: None,
            thinking: AgentThinking::Off,
            thinking_options: Vec::new(),
            context_window: None,
        };
        let json = serde_json::to_string(&config).expect("serialize");
        assert!(
            json.contains("\"provider\":\"openai-compatible\""),
            "{json}"
        );
        assert!(
            json.contains("\"baseUrl\":\"http://localhost:8000/v1\""),
            "{json}"
        );
        let parsed: AgentConfig = serde_json::from_str(&json).expect("parse");
        assert_eq!(parsed, config);
        // Missing keys fall back to defaults rather than failing a partial store.
        let partial: AgentConfig = serde_json::from_str("{\"model\":\"gpt-5\"}").expect("partial");
        assert_eq!(partial.provider, AgentProvider::OpenAi);
        assert!(partial.follow);
    }
}

//! Built-in agent configuration and secret commands (M49.C).
//!
//! Thin IPC adapters over [`crate::agent`]: the store-backed config, the Rig model
//! listing, and the Stronghold key vault. Keys are write-only from the frontend — a saved
//! key is never returned over IPC; the UI only asks whether one is present.

use tauri::{AppHandle, Manager};

use crate::agent::config::{self, AgentConfig};
use crate::agent::models::{self, AgentModels};
use crate::agent::provider::AgentProvider;
use crate::agent::secrets::AgentSecrets;

/// The persisted agent configuration (with the audio flags derived from the model).
#[tauri::command]
pub fn get_agent_config(app: AppHandle) -> AgentConfig {
    config::read(&app)
}

/// Normalize + persist the agent configuration, returning the stored value.
#[tauri::command]
pub fn set_agent_config(app: AppHandle, config: AgentConfig) -> AgentConfig {
    let config = config.normalized();
    config::write(&app, &config);
    config
}

/// The provider's models for the picker, or a manual-entry fallback.
///
/// Asynchronous because listing models performs a network request. The saved key (when
/// the provider needs one) is read from the Stronghold vault.
#[tauri::command]
pub async fn list_agent_models(
    app: AppHandle,
    provider: AgentProvider,
    base_url: Option<String>,
) -> Result<AgentModels, String> {
    let key = app.state::<AgentSecrets>().key(provider)?;
    models::list(provider, base_url.as_deref(), key.as_deref()).await
}

/// Whether `provider` has a saved API key.
#[tauri::command]
pub async fn agent_has_key(app: AppHandle, provider: AgentProvider) -> Result<bool, String> {
    app.state::<AgentSecrets>().has_key(provider)
}

/// Save (or replace) `provider`'s API key in the Stronghold vault.
#[tauri::command]
pub async fn set_agent_key(
    app: AppHandle,
    provider: AgentProvider,
    key: String,
) -> Result<(), String> {
    app.state::<AgentSecrets>().set_key(provider, &key)
}

/// Remove `provider`'s saved API key from the Stronghold vault.
#[tauri::command]
pub async fn clear_agent_key(app: AppHandle, provider: AgentProvider) -> Result<(), String> {
    app.state::<AgentSecrets>().clear_key(provider)
}

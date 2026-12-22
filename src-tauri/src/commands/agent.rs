//! Built-in agent configuration, secrets, and session commands (M49.C/M49.D).
//!
//! Thin IPC adapters over [`crate::agent`]: the store-backed config, the Rig model
//! listing, the Stronghold key vault, and the global sessions. Keys are write-only from
//! the frontend — a saved key is never returned over IPC; the UI only asks whether one is
//! present.

use tauri::{AppHandle, Manager};

use crate::agent::config::{self, AgentConfig};
use crate::agent::memory::{AgentSession, FileMemory};
use crate::agent::models::{self, AgentModels};
use crate::agent::provider::AgentProvider;
use crate::agent::run::{self, AgentController};
use crate::agent::secrets::AgentSecrets;
use crate::agent::transcript::{self, AgentTranscriptItem};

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

/// Create a fresh global session and persist it.
#[tauri::command]
pub fn agent_new_session(app: AppHandle) -> Result<AgentSession, String> {
    app.state::<FileMemory>().create_session()
}

/// List the persisted sessions (newest activity first).
#[tauri::command]
pub fn agent_list_sessions(app: AppHandle) -> Result<Vec<AgentSession>, String> {
    app.state::<FileMemory>().list_sessions()
}

/// Remove one session and its conversation history.
///
/// An active run for the session is cancelled first, and the store ignores late writes
/// from it, so an in-flight turn cannot restore the deleted session.
#[tauri::command]
pub fn agent_delete_session(app: AppHandle, session_id: String) -> Result<(), String> {
    app.state::<AgentController>().cancel(&session_id);
    app.state::<FileMemory>().delete_session(&session_id)
}

/// Load one session's transcript for reopening it in the Chat sidebar.
#[tauri::command]
pub fn agent_session_messages(
    app: AppHandle,
    session_id: String,
) -> Result<Vec<AgentTranscriptItem>, String> {
    let messages = app.state::<FileMemory>().load_messages(&session_id)?;
    Ok(transcript::items(&messages))
}

/// Send a user message to a session and stream the run on `agent:event`.
#[tauri::command]
pub async fn agent_send(app: AppHandle, session_id: String, message: String) -> Result<(), String> {
    run::start(app, session_id, message)
}

/// Ask the active run for `session_id` to stop.
#[tauri::command]
pub fn agent_cancel(app: AppHandle, session_id: String) -> bool {
    app.state::<AgentController>().cancel(&session_id)
}

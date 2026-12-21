//! Co-op mode IPC adapters (the dedicated delegation endpoint for external agents).

use tauri::{AppHandle, Manager};

use crate::mcp::coop::{CoopConfig, CoopController, CoopStatus};

/// The co-op endpoint status (enabled, port, listening, endpoint helpers).
#[tauri::command]
pub fn get_coop_status(app: AppHandle) -> CoopStatus {
    app.state::<CoopController>().status(&app)
}

/// Persist the co-op config and apply it (start / stop / rebind), returning the status.
/// Asynchronous because stopping joins the accept-loop thread.
#[tauri::command]
pub async fn set_coop_config(app: AppHandle, config: CoopConfig) -> CoopStatus {
    app.state::<CoopController>().set_config(&app, config)
}

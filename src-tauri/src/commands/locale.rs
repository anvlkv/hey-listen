//! Locale IPC (M44): the frontend asks which language to start in and may change it.
//!
//! The native menu is the user-facing switch (it is built before the webview, so the core
//! owns the preference); these commands exist for the first paint and for tests. See
//! [`crate::i18n`].

use tauri::AppHandle;

use crate::i18n;

/// The locale this window should render in, given the webview's candidate languages
/// (`navigator.languages`). Resolves saved → OS → candidates → English and applies the
/// answer when it differs from the start-up guess.
#[tauri::command]
pub fn initial_locale(app: AppHandle, candidates: Vec<String>) -> String {
    i18n::resolve_with_candidates(&app, &candidates).to_string()
}

/// Change the active locale: persist it, rebuild the menu and broadcast `app:locale`.
#[tauri::command]
pub fn set_app_locale(app: AppHandle, locale: String) -> String {
    let chosen = i18n::set_app_locale(&app, &locale);
    crate::commands::window::help::retarget_help_locale(&app, chosen);
    chosen.to_string()
}

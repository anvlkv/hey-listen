// Hey Listen — audio analysis workbench.
//
// This is the Rust core: it owns audio capture/decode/analysis, the project-file
// store, and the IPC boundary exposed to the SolidJS frontend. See `docs/` for
// the architecture and the planned command/event surface.

/// Implement `serde::Serialize` for a core error enum by serializing its `Display`
/// text — the shape `tauri` commands require. Every command error enum uses this so
/// the IPC error format (a plain message string) stays identical across modules.
#[macro_export]
macro_rules! serialize_error_as_string {
    ($t:ty) => {
        impl ::serde::Serialize for $t {
            fn serialize<S: ::serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
                serializer.serialize_str(&self.to_string())
            }
        }
    };
}

mod app_activity;
mod cli;
mod commands;
mod i18n;
// The console CLI pins its output language without touching the private app modules.
pub use i18n::pin_english;
mod logging;
mod menu;
mod themes;
// The engine surface (`audio` … `state`) is public so the console crates
// (`hey-listen-cli`, `heylisten-mcp`) can link it: they call the same decode, analysis,
// project store and headless session the app commands do (ADR-29). App-only modules
// (`cli`, `commands`, `logging`, `menu`, `app_activity`, `themes`) stay private.
pub mod agent;
pub mod audio;
pub mod export;
pub mod mcp;
pub mod project;
pub mod recent;
pub mod state;
// The batch CLI's tests (`hey-listen-cli`) reuse `FailingWriter`, so the fixture is also
// compiled on request; the app's own tests still see it under `cfg(test)`.
#[cfg(any(test, feature = "test-support"))]
pub mod test_support;

use tauri::{Manager, WebviewWindowBuilder};
use tauri_plugin_prevent_default::Flags;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let prevent = tauri_plugin_prevent_default::Builder::new()
        .with_flags(Flags::debug())
        .build();

    let mut builder = tauri::Builder::default()
        // File + **stderr** logging for the GUI. The batch CLI writes JSONL to stdout, so
        // logs must never share that stream (the file target keeps the GUI's history).
        .plugin(
            tauri_plugin_log::Builder::new()
                .level(logging::level())
                .targets(logging::targets())
                // One capped file (`hey-listen.log`): append across sessions and, once it
                // reaches the limit, start it over — no dated archives, no unbounded growth.
                .file_open_strategy(tauri_plugin_log::FileOpenStrategy::Append)
                .max_file_size(2_000_000)
                .rotation_strategy(tauri_plugin_log::RotationStrategy::KeepOne)
                .build(),
        )
        .plugin(prevent)
        .plugin(tauri_plugin_dialog::init())
        // External URLs (docs links) open in the system browser, never in the webview.
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        // The CLI plugin serves `--help` / `--version` only; its flags are declared in
        // `tauri.conf.json` (`plugins.cli`).
        .plugin(tauri_plugin_cli::init())
        // MCP control persistence (`mcp-settings.json`) and the popover's Copy button.
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        // `relaunch()` after an update installs (M33.C). The permission it needs is
        // `process:allow-restart` in `capabilities/default.json`.
        .plugin(tauri_plugin_process::init());

    // Self-update (M33.C, ADR-30). Desktop only (`tauri-plugin-updater` is a desktop-only
    // dependency).
    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_updater::Builder::new().build());
    }

    // E2E testing (M8): the embedded WebDriver server + the execute/mocking plugin.
    // Compiled **only** with the `e2e` feature (`npm run build:e2e`); the shipped app has
    // neither the plugins nor the WebDriver port. Registered at runtime only when the
    // service launched the app — it sets `TAURI_WEBDRIVER_PORT` on the process it spawns.
    #[cfg(feature = "e2e")]
    if std::env::var(tauri_plugin_wdio_webdriver::PORT_ENV_VAR).is_ok() {
        builder = builder
            .plugin(tauri_plugin_wdio::init())
            .plugin(tauri_plugin_wdio_webdriver::init());
    }

    builder
        .setup(move |app| {
            log::info!("hey-listen {} starting", env!("CARGO_PKG_VERSION"));

            // The CLI plugin only serves `--help` / `--version`; `src/main.rs` builds
            // nothing but the GUI, so this process is always the GUI.
            cli::handle_help_and_version(app.handle());

            // Agent API keys (M49.C): Stronghold, Argon2-derived vault password, salt
            // beside the app's local data. The vault holds secrets only; the non-secret
            // `AgentConfig` lives in the store plugin (`agent-settings.json`).
            let local_data_dir = app
                .path()
                .app_local_data_dir()
                .expect("could not resolve app local data path");
            let salt_path = local_data_dir.join("salt.txt");
            app.handle()
                .plugin(tauri_plugin_stronghold::Builder::with_argon2(&salt_path).build())?;
            // The Rust-side key vault the agent loop reads from (M49.C): a separate
            // Stronghold snapshot beside the plugin's salt (`agent-vault.hold`).
            app.manage(agent::secrets::AgentSecrets::at(&local_data_dir));
            // Durable global agent sessions (M49.D) + the one active-run controller.
            app.manage(agent::memory::FileMemory::at(
                local_data_dir.join("agent-sessions"),
            ));
            app.manage(agent::run::AgentController::default());

            // Resolve the locale before anything user-facing is built, so the first menu
            // is already in the user's language (M44). The console binaries pin English
            // at start-up, so this process's output never depends on a stored preference.
            i18n::init(app.handle(), false);

            // A panic must reach the log file: a release build aborts, so the default
            // report goes to stderr only. Chrome and analysis run on worker threads, so
            // this is the only place their crashes become a line a bug report carries.
            logging::guard_panics();

            // Keep the process responsive while it is in the background: the MCP server
            // answers an agent in another window, and capture keeps running when the user
            // switches away — both would be throttled by macOS App Nap.
            // See `app_activity`.
            app_activity::prevent();

            // Per-window project state (one window = one project = one source,
            // ADR-3): the source PCM, filter graph, preview player, and capture
            // session are resolved per window label (see `state::WindowRegistry`).
            app.manage(state::WindowRegistry::default());
            // Recent project files (loaded from the app config dir) — backs the menu.
            app.manage(recent::RecentProjects::load(app.handle()));
            // File-open requests from the command line / OS (drained by the frontend).
            // macOS can deliver the open-documents Apple Event before `setup` runs, so
            // adopt anything that was queued before this state existed.
            let opened_files = commands::project::OpenedFiles::default();
            opened_files.adopt_early();
            app.manage(opened_files);
            // The project a newly created window should open (the compare view's
            // "Open reference" / MCP `open_project_window`, M25.D); drained by that
            // window's frontend.
            app.manage(commands::window::project::PendingWindowPaths::default());
            // MCP server (M9): in-flight tool calls forwarded to a window's frontend.
            app.manage(mcp::Pending::default());
            // MCP settings + server lifecycle: load the persisted config and, when it
            // is enabled, start the loopback endpoint the bridge connects to.
            app.manage(mcp::settings::McpController::load(app.handle()));
            // Co-op mode: a dedicated single-tool endpoint for delegating tasks to the
            // built-in agent, with its own persisted toggle and port.
            app.manage(mcp::coop::CoopController::load(app.handle()));
            // The update the user was offered (M33.C), between check and install.
            #[cfg(desktop)]
            app.manage(commands::update::PendingUpdate::default());

            // CLI follows the app (ADR-30): when an installed `hey-listen-cli` came from
            // another app version, refresh it from this build. Off the UI thread, so a
            // relaunch after an update never waits on a file copy.
            commands::cli_install::refresh_on_startup(app.handle());

            // Native menu; File actions go to the focused window, the rest are native.
            let menu = menu::build(app.handle())?;
            app.set_menu(menu)?;
            app.on_menu_event(|app, event| menu::on_menu_event(app, &event));

            // The main window is built here (not from config) so it can be sized
            // and titled from Rust before the frontend loads.
            if let Some(config) = app
                .config()
                .app
                .windows
                .iter()
                .find(|window| window.label == "main")
                .cloned()
            {
                WebviewWindowBuilder::from_config(app.handle(), &config)?.build()?;
            }

            // A `.heyl` path passed on the command line (Windows/Linux association).
            let from_args = commands::project::opened_paths_from_args(std::env::args());
            commands::project::handle_open_paths(app.handle(), from_args);
            Ok(())
        })
        // Drop a window's project state when it closes (frees its PCM and shuts its
        // preview player down), and close any popouts it owns (a popout is a view of
        // the project, not a project of its own).
        .on_window_event(|window, event| {
            if matches!(event, tauri::WindowEvent::Destroyed) {
                // A destroyed project window stops watching its live-linked source; a
                // popout is a view and normally watches nothing.
                state::watch::stop(window.label());
                let app = window.app_handle();
                let registry = app.state::<state::WindowRegistry>();
                for popout in registry.popouts_of(window.label()) {
                    if let Some(popout) = app.get_webview_window(&popout) {
                        let _ = popout.destroy();
                    }
                }
                registry.remove(window.label());
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::source::pick_audio_file,
            commands::source::confirm,
            commands::source::close_window,
            commands::source::clear_audio_source,
            commands::source::begin_capture_source,
            commands::source::end_capture_source,
            commands::source::load_shared_source,
            commands::source::sync_source_watch,
            commands::decode::probe_file,
            commands::decode::stream_file,
            commands::capture::list_devices,
            commands::capture::list_processes,
            commands::capture::start_capture,
            commands::capture::stop_capture,
            commands::capture::pause_capture,
            commands::capture::resume_capture,
            commands::capture::set_capture_gain,
            commands::graph::set_filter_graph,
            commands::graph::render_synth,
            commands::graph::update_synth_source,
            commands::graph::render_filtered,
            commands::graph::graph_dot,
            commands::graph::graph_from_dot,
            commands::graph::graph_read_file,
            commands::graph::graph_write_dot,
            commands::graph::graph_node_detail,
            commands::graph::graph_snoop,
            commands::graph::pick_graph_file,
            commands::graph::pick_rhai_script_file,
            commands::graph::pick_table_file,
            commands::graph::read_table_file,
            commands::graph::write_table_file,
            commands::playback::list_output_devices,
            commands::playback::preview_region,
            commands::playback::stop_preview,
            commands::playback::pause_preview,
            commands::playback::resume_preview,
            commands::playback::seek_preview,
            commands::playback::set_output_gain,
            commands::playback::preview_position,
            commands::playback::output_level,
            commands::analysis::analyzer_detail,
            commands::analysis::analyzer_catalog,
            commands::analysis::run_analysis,
            commands::analysis::cancel_analysis,
            commands::analysis_graph::run_analysis_graph,
            commands::compare::run_comparison,
            commands::compare::peer::compare_peer_setup,
            commands::compare::peer::compare_live,
            commands::compare::peer::compare_targets,
            commands::compare::compare_saved,
            commands::compare::clear_compare_saved,
            commands::compare::popout::open_compare_popout,
            commands::compare::popout::retarget_compare_popout,
            commands::compare::popout::popout_compare,
            commands::compare::popout::compare_popouts,
            commands::compare::reference::open_reference_window,
            commands::window::project::take_window_open_path,
            commands::window::project::open_project_window_at_path,
            commands::export::export_analysis,
            commands::export::export_all,
            commands::export::pick_save_path,
            commands::export::pick_directory,
            commands::export::write_text,
            commands::export::write_bytes,
            commands::audio_export::export_audio,
            commands::audio_export::pick_audio_export_path,
            commands::ui::get_ui_state,
            commands::ui::set_ui_state,
            commands::history::push_project_state,
            commands::history::undo,
            commands::history::redo,
            commands::history::can_undo,
            commands::history::can_redo,
            commands::history::reset_history,
            commands::dirty::is_dirty,
            commands::dirty::is_empty_project,
            commands::dirty::mark_project_clean,
            commands::dirty::begin_project_baseline,
            commands::dirty::end_project_baseline,
            commands::project::save_project,
            commands::project::load_project,
            commands::project::pick_project_open_path,
            commands::project::pick_project_save_path,
            commands::project::source_link_check,
            commands::project::open_paths::take_pending_open_paths,
            commands::project::open_paths::add_recent_project,
            commands::project::siblings::adjacent_project,
            commands::project::siblings::adjacent_projects,
            commands::window::open_project_window,
            commands::window::open_popout_window,
            commands::window::sync_popouts,
            commands::window::close_popouts,
            commands::window::open_annotation_window,
            commands::window::open_log_window,
            commands::window::open_shortcuts_window,
            commands::window::popout_tool,
            commands::window::popout_annotation,
            commands::window::popout_log,
            commands::window::popout_tools,
            commands::window::focus_popout,
            commands::mcp::mcp_respond,
            commands::mcp::mcp_ack,
            commands::mcp::mcp_ready,
            commands::mcp::get_mcp_status,
            commands::mcp::set_mcp_config,
            commands::coop::get_coop_status,
            commands::coop::set_coop_config,
            commands::agent::get_agent_config,
            commands::agent::set_agent_config,
            commands::agent::list_agent_models,
            commands::agent::agent_has_key,
            commands::agent::set_agent_key,
            commands::agent::clear_agent_key,
            commands::agent::agent_new_session,
            commands::agent::agent_list_sessions,
            commands::agent::agent_delete_session,
            commands::agent::agent_session_messages,
            commands::agent::agent_send,
            commands::agent::agent_cancel,
            commands::skills::copy_skills,
            commands::themes::theme_dir,
            commands::themes::list_themes,
            commands::themes::write_theme,
            commands::themes::delete_theme,
            commands::themes::import_theme_file,
            commands::themes::export_theme_file,
            commands::themes::pick_theme_import_path,
            commands::themes::pick_theme_export_path,
            commands::themes::reveal_theme_dir,
            commands::log::log_path,
            commands::log::read_log_tail,
            commands::log::open_log_dir,
            commands::app::open_external_url,
            commands::app::build_info,
            commands::app::e2e_enabled,
            commands::locale::initial_locale,
            commands::locale::set_app_locale,
            commands::cli_install::cli_tool_status,
            commands::cli_install::cli_tool_install,
            commands::cli_install::cli_tool_uninstall,
            #[cfg(desktop)]
            commands::update::check_update,
            #[cfg(desktop)]
            commands::update::install_update,
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(handle_run_event);
}

/// Handle app-level run events: drop the MCP advertisement on exit, and open a
/// `.heyl` project when the OS asks us to (macOS/`open`-with file association).
fn handle_run_event<R: tauri::Runtime>(app: &tauri::AppHandle<R>, event: tauri::RunEvent) {
    match event {
        // Stop the MCP server (and drop its advertisement) on exit.
        tauri::RunEvent::Exit => {
            // Nothing is left to notify: a live-source watcher ends with the process.
            state::watch::stop_all();
            // `Exit` can also be emitted when the app stops before `setup` ran.
            if let Some(mcp) = app.try_state::<mcp::settings::McpController>() {
                mcp.stop(app);
            }
            if let Some(coop) = app.try_state::<mcp::coop::CoopController>() {
                coop.stop(app);
            }
        }
        #[cfg(any(target_os = "macos", target_os = "ios", target_os = "android"))]
        tauri::RunEvent::Opened { urls } => {
            let paths = commands::project::opened_paths_from_urls(urls);
            commands::project::handle_open_paths(app, paths);
        }
        _ => {}
    }
}

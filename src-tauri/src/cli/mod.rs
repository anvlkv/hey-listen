//! Command-line handling for the **GUI** app binary (`tauri-plugin-cli`).
//!
//! The plugin serves `--help` / `--version` only. The flags themselves are declared in
//! `tauri.conf.json` (`plugins.cli`) so that `--help` lists them.
//!
//! The GUI binary is never a stdio entry: `hey-listen` has no `--mcp` / `--headless`
//! flags any more. The headless stdio MCP server lives in the `hey-listen-cli` console
//! sidecar (`--mcp`), and `heylisten-mcp` is the pure stdio ⇄ loopback bridge.
//!
//! The batch subcommands are not here either (ADR-29): `analyzers` / `analyze` /
//! `synth` / `annotations` / `compare` / `project` belong to the `hey-listen-cli` console
//! binary, which owns both their interface and their implementation and needs no Tauri app.
//!
//! A `.heyl` path passed on the command line (file association) is *not* a flag: the
//! plugin's parser rejects unknown positionals, which is ignored here — the existing
//! `opened_paths_from_args` handling in [`crate::commands::project`] opens it as usual.

use tauri::{AppHandle, Runtime};
use tauri_plugin_cli::CliExt;

/// Print `--help` / `--version` and exit, when the GUI was asked for them.
///
/// A parse failure for any other reason (e.g. a `.heyl` file path) is ignored so normal
/// startup — and file-open handling — proceeds unchanged.
pub fn handle_help_and_version<R: Runtime>(app: &AppHandle<R>) {
    let Ok(matches) = app.cli().matches() else {
        return;
    };

    // `--help` / `--version` come back as matches (the plugin prints and errors);
    // surface them the same way the pre-M10 app did.
    if let Some(help) = matches.args.get("help").and_then(|arg| arg.value.as_str()) {
        print!("{help}");
        std::process::exit(0);
    }
    if matches.args.contains_key("version") {
        println!("{} {}", env!("CARGO_PKG_NAME"), env!("CARGO_PKG_VERSION"));
        std::process::exit(0);
    }
}

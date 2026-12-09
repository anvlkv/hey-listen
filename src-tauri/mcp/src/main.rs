//! `heylisten-mcp` — the pure stdio ⇄ loopback MCP bridge.
//!
//! A plain console binary (not the GUI), so it works with no window at all — on a
//! headless host, in CI, and in the Windows release build where the app binary has
//! no console. It connects to the GUI's advertised loopback MCP endpoint and pumps
//! bytes both ways (a dumb stdio ⇄ loopback byte pump), so the actual server stays in
//! the running app. When the app's MCP server is not enabled it errors — decision (a):
//! no headless fallback and no auto-start (that machinery is deleted).
//!
//! It is its own crate (`src-tauri/mcp/`, package `heylisten-mcp`) that links the app
//! crate as a library: the app package therefore has no `heylisten-mcp` bin target, so
//! the rpm/msi/deb bundles do not install a client binary the app never spawns.
//!
//! Because this binary is not a Tauri app, it does not use the `cli` plugin for its
//! flags (that plugin needs an app context); the app binary's flags are defined in
//! `tauri.conf.json` (`plugins.cli`).

fn main() {
    if let Err(err) = hey_listen_lib::mcp::bridge::run() {
        eprintln!("heylisten-mcp: {err}");
        std::process::exit(1);
    }
}

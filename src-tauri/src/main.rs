// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // The stdio entries (`--mcp`, `--headless`) must stay **plain console programs**.
    //
    // Building the Tauri app for them would initialise `NSApplication`, so macOS would
    // register this process as the bundle's running (accessory) application. A normal
    // launch (`open`, Dock, Finder) is then delivered to that windowless process as a
    // "reopen" and no window ever appears — while the MCP launcher still starts the GUI by
    // `exec`ing the binary directly, so the app seemed to open "only from MCP".
    //
    // `run_mcp` builds no Tauri app (exactly what the standalone `heylisten-mcp` helper
    // does), so the bundle identity stays free for a real launch. The flags are also
    // declared in `tauri.conf.json` (`plugins.cli`) so they still show in the GUI's
    // `--help`; the GUI itself is `run()` below.
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.iter().any(|arg| arg == "--mcp" || arg == "--headless") {
        hey_listen_lib::init_cli_logging();
        let headless = args.iter().any(|arg| arg == "--headless");
        if let Err(err) = hey_listen_lib::run_mcp(headless) {
            eprintln!("hey-listen --mcp: {err}");
            std::process::exit(1);
        }
        std::process::exit(0);
    }

    hey_listen_lib::run()
}

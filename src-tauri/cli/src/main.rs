//! `hey-listen-cli` — the GUI-free console entry (batch CLI + headless MCP).
//!
//! A plain console binary (not the GUI), like `heylisten-mcp`. It has two modes:
//!
//! - **Batch** — `analyzers` / `analyze` / `compare` / `project` / `annotations` /
//!   `synth` over the [`batch`] module and the shared headless session, printing the
//!   JSONL envelope (the same one the app binary printed, byte for byte) to stdout.
//! - **`--mcp`** — the headless stdio MCP server over the shared headless session;
//!   stdout is the MCP protocol. `--follow` adds a human-readable per-call trace to
//!   stderr (stdout stays the JSON-RPC stream). MCP mode never launches, bridges to, or
//!   reaches the GUI.
//!
//! Either way it boots a bare GUI-less host — **no Tauri app, no window and no log
//! plugin** — so it writes stdout on Windows and never aborts over a log path. The batch
//! interface is parsed with `clap` derive (`src/batch/clap_args.rs`); the `--mcp` /
//! `--follow` flags are scanned before it and intentionally do not go through the batch
//! subcommand parser. See ADR-29.
//!
//! It is its own crate (`src-tauri/cli/`, package `hey-listen-cli`) that links the app
//! crate as a library: the app package therefore has no `hey-listen-cli` bin target, so
//! the rpm/msi bundles cannot install it twice (it also ships as the
//! `bundle.externalBin` sidecar).

mod batch;
mod exit;

use std::io::Write as _;

fn main() {
    // The catalogue is agent-facing: English, regardless of any stored preference.
    hey_listen_lib::pin_english();
    let args: Vec<std::ffi::OsString> = std::env::args_os().collect();
    if args.iter().skip(1).any(|arg| arg == "--mcp") {
        let follow = args.iter().skip(1).any(|arg| arg == "--follow");
        if let Err(err) = hey_listen_lib::mcp::headless::run(follow) {
            eprintln!("hey-listen-cli --mcp: {err}");
            std::process::exit(1);
        }
        std::process::exit(0);
    }

    let stdout = std::io::stdout();
    let mut out = std::io::BufWriter::new(stdout.lock());
    let code = batch::run_console(std::env::args_os(), &mut out);
    // A buffered write that fails at exit is not a success (audit P2 #12).
    std::process::exit(exit::finish(code, out.flush()));
}

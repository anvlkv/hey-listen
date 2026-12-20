//! The headless stdio MCP server (no window, no TCP).
//!
//! Reads newline-delimited JSON-RPC from stdin and writes responses to stdout — the
//! framing MCP uses over stdio — dispatching each `tools/call` through
//! [`HeadlessSession`]. The console entry is `hey-listen-cli --mcp`.
//!
//! `trace` (the `--follow` flag) prints one human-readable line per `tools/call` to
//! **stderr**, leaving stdout strictly the JSON-RPC stream. It uses `eprintln!` rather
//! than the `log` facade because the console binaries install no logger.

use std::io::{BufRead, BufReader, Write};

use serde_json::Value;

use super::dispatch::HeadlessSession;
use super::protocol;
use super::route::{self, Host};
use super::Backend;

/// Run the headless server until stdin closes; `trace` adds a per-call stderr line.
pub fn run(trace: bool) -> std::io::Result<()> {
    let mut session = HeadlessSession::default();

    let stdin = std::io::stdin();
    let stdout = std::io::stdout();
    let mut reader = BufReader::new(stdin.lock());
    let mut writer = stdout.lock();

    let mut line = String::new();
    loop {
        line.clear();
        if reader.read_line(&mut line)? == 0 {
            break; // the client closed the session
        }
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let mut dispatch = |tool: &str, arguments: Value| {
            let result = route::dispatch(
                Host::Headless(&mut session),
                tool,
                arguments,
                Backend::Detached,
                None,
            );
            if trace {
                match &result {
                    Ok(_) => eprintln!("[mcp] {tool}"),
                    Err(message) => eprintln!("[mcp] {tool}: {message}"),
                }
            }
            result
        };
        if let Some(response) = protocol::handle_message(trimmed, &mut dispatch) {
            let mut bytes = serde_json::to_vec(&response)?;
            bytes.push(b'\n');
            writer.write_all(&bytes)?;
            writer.flush()?;
        }
    }
    Ok(())
}

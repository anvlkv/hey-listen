//! The local MCP endpoint: a `127.0.0.1` TCP server that speaks MCP.
//!
//! The server binds a loopback port and publishes it (with the owning pid) in the MCP
//! settings store (see [`super::advertise`]), then serves one MCP session per
//! connection. Every `tools/call` is forwarded to a **project window's** frontend
//! over the `mcp:request` event; the frontend runs the tool against the same stores
//! the UI uses and answers through the `mcp_respond` command. So the agent drives —
//! and observes — the user's live project instead of a headless copy.
//!
//! Lifecycle (start/stop/rebind) is owned by [`super::settings::McpController`]; this
//! module provides the transport plus the routing helpers:
//!
//! - `list_projects` is answered here (the server knows every project window);
//! - every other tool takes an optional `target` label to pick a specific window,
//!   defaulting to the focused one.
//!
//! The per-session transport (handshake, bounded line reader, session cap) lives in
//! [`session`].

pub(crate) mod session;

use std::net::{TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::RecvTimeoutError;
use std::sync::Arc;

use serde_json::{json, Value};
use tauri::{AppHandle, Emitter, Manager, Runtime};

use crate::mcp::dispatch::HeadlessSession;
use crate::mcp::route::{self, Host};
use crate::mcp::settings::McpController;
use crate::mcp::tools::McpTool;
use crate::mcp::Backend;
use crate::state::WindowRegistry;

use super::{Pending, ACK_TIMEOUT, REQUEST_EVENT, RESPONSE_TIMEOUT};
use session::Sessions;

/// Serve the endpoint until `shutdown` is set.
///
/// The listener is **blocking**: the thread parks in `accept()` and the kernel wakes it
/// as soon as a connection is queued. That matters because the app is usually *in the
/// background* while it serves (the agent drives it from another window) — macOS
/// coalesces the timers of a background app, so a poll-and-sleep loop can leave
/// connections sitting unaccepted in the backlog for seconds, which looks exactly like a
/// hung server. [`super::settings::McpController::stop`] interrupts the parked call with
/// a loopback connection.
///
/// Each accepted connection gets its own thread (an agent holds one session), up to
/// [`session::MAX_SESSIONS`]; beyond that a connection is dropped without a thread, so a
/// local peer cannot exhaust the process before it completes the handshake (audit P2 #6).
pub fn accept_loop<R: Runtime>(
    app: AppHandle<R>,
    listener: TcpListener,
    shutdown: Arc<AtomicBool>,
) {
    accept_loop_with(app, listener, shutdown, |app, stream| {
        serve(app.clone(), stream)
    });
}

/// [`accept_loop`] with an explicit per-connection handler, so both the main MCP
/// endpoint and the co-op endpoint share the accept, readiness and session-cap logic.
pub(crate) fn accept_loop_with<R: Runtime, F>(
    app: AppHandle<R>,
    listener: TcpListener,
    shutdown: Arc<AtomicBool>,
    serve_fn: F,
) where
    F: Fn(&AppHandle<R>, TcpStream) -> std::io::Result<()> + Copy + Send + 'static,
{
    // Guard the assumption below: a non-blocking listener would turn this into a spin.
    if let Err(err) = listener.set_nonblocking(false) {
        log::warn!("MCP server unavailable (could not go blocking): {err}");
        return;
    }
    let sessions = Sessions::new();
    loop {
        let stream = match listener.accept() {
            Ok((stream, _)) => stream,
            // A signal can interrupt the parked call; retry instead of tearing down.
            Err(err) if err.kind() == std::io::ErrorKind::Interrupted => continue,
            Err(err) => {
                log::warn!("MCP accept failed: {err}");
                break;
            }
        };
        // `stop()` sets the flag and *then* wakes us with a loopback connection, which
        // arrives here carrying nothing: drop it and exit rather than spawn a session.
        if shutdown.load(Ordering::SeqCst) {
            break;
        }
        // Bound the resource a local peer can take before it completes the handshake.
        let Some(permit) = sessions.try_enter() else {
            log::warn!("MCP connection refused: too many sessions are already open");
            continue;
        };
        log::info!("MCP connection accepted");
        let app = app.clone();
        let _ = std::thread::Builder::new()
            .name("mcp-conn".into())
            .spawn(move || {
                let _permit = permit;
                if let Err(err) = serve_fn(&app, stream) {
                    log::debug!("MCP connection ended: {err}");
                }
            });
    }
}

/// Serve one MCP session: validate the greeting, then handle newline-delimited messages.
fn serve<R: Runtime>(app: AppHandle<R>, stream: TcpStream) -> std::io::Result<()> {
    // Follow OFF (decision B): the session is **detached** from every project window —
    // it drives a private headless copy and never touches the user's loaded project.
    // Follow ON keeps the current behaviour: forward each call to the focused window.
    if app.state::<McpController>().follow() {
        let mut dispatch = |tool: &str, arguments: Value| {
            route::dispatch(Host::App(&app), tool, arguments, Backend::LiveVisible, None)
        };
        session::serve(&stream, &mut dispatch)
    } else {
        let mut headless = HeadlessSession::default();
        let mut dispatch = |tool: &str, arguments: Value| {
            route::dispatch(
                Host::Headless(&mut headless),
                tool,
                arguments,
                Backend::Detached,
                None,
            )
        };
        session::serve(&stream, &mut dispatch)
    }
}

/// The message a call gets while the target window cannot answer it.
const NOT_READY: &str = "the project window is still starting up — try again in a moment";

/// Route one tool call to the target project window and wait for its reply.
///
/// `list_projects` is answered by the server itself; every other tool carries an
/// optional `target` (a label from `list_projects`) selecting which project window
/// to drive. The target is stripped from the arguments before forwarding (the
/// frontend handlers do not know about it) and passed alongside as `target`.
pub(super) fn forward<R: Runtime>(
    app: &AppHandle<R>,
    tool: &str,
    mut arguments: Value,
    backend: Backend,
    target: Option<&str>,
) -> Result<Value, String> {
    // The server owns the window inventory, so it answers `list_projects` directly.
    if tool == McpTool::ListProjects.as_ref() {
        return Ok(json!({ "projects": list_projects(app) }));
    }

    // An explicit target (the agent's "this" project) wins; otherwise the optional
    // `target` argument picks a project window other than the focused one.
    let requested = match target {
        Some(label) => Some(label.to_string()),
        None => arguments
            .get("target")
            .and_then(Value::as_str)
            .map(str::to_string),
    };
    if let Some(object) = arguments.as_object_mut() {
        object.remove("target");
    }
    let label = match requested {
        Some(requested) => resolve_target(app, &requested)?,
        None => target_label(app).ok_or_else(|| {
            "no project window is open — run Hey Listen (the app) and try again".to_string()
        })?,
    };

    let pending = app.state::<Pending>();
    if !pending.is_ready(&label) {
        return Err(NOT_READY.to_string());
    }
    let call = pending.register();
    // Clean the waiter up on every early return: a failed emit or a timeout must not
    // leave an entry behind until a late reply arrives (audit P2 #8).
    let _waiter = pending.waiter(call.id);
    let payload = json!({
        "id": call.id,
        "tool": tool,
        "arguments": arguments,
        "target": label,
        "backend": backend,
    });
    app.emit_to(&label, REQUEST_EVENT, payload)
        .map_err(|err| format!("could not reach the project window: {err}"))?;

    // `emit_to` reports success even when no listener matched, so the readiness flag is
    // only a hint. Wait a short budget for the window's **acknowledgement** of receipt:
    // a window that cannot answer (its frontend is still coming up, or its listener is
    // gone) must fail fast here instead of holding the caller until the client's own
    // request timeout kills the bridge.
    match call.reply.recv_timeout(ACK_TIMEOUT) {
        // The common case: answered immediately, with no extra round trip.
        Ok(result) => return result.map(|result| with_server_info(tool, result)),
        Err(RecvTimeoutError::Disconnected) => {
            return Err("the project window could not run the tool".to_string())
        }
        Err(RecvTimeoutError::Timeout) => {}
    }
    // Still running — but only if it confirmed delivery; the acknowledgement fires as
    // the handler starts, so its absence means the call never reached a live window.
    match call.ack.try_recv() {
        Ok(()) => {}
        // Nothing received it: fail fast with the message an agent can act on.
        Err(std::sync::mpsc::TryRecvError::Empty) => return Err(NOT_READY.to_string()),
        // The waiter is gone, which only `resolve` does — the reply is already queued.
        Err(std::sync::mpsc::TryRecvError::Disconnected) => {}
    }

    match call.reply.recv_timeout(RESPONSE_TIMEOUT) {
        Ok(result) => result.map(|result| with_server_info(tool, result)),
        Err(RecvTimeoutError::Timeout) => {
            Err("the project window did not respond in time".to_string())
        }
        Err(RecvTimeoutError::Disconnected) => {
            Err("the project window could not run the tool".to_string())
        }
    }
}

/// Stamp `get_state` with the server's mode and version, so an agent can tell a stale
/// app from the build it expects without reading the store file or the log preamble.
fn with_server_info(tool: &str, result: Value) -> Value {
    if tool != "get_state" {
        return result;
    }
    let mut result = result;
    if let Value::Object(object) = &mut result {
        object.insert(
            "server".to_string(),
            json!({ "mode": "bridge", "version": env!("CARGO_PKG_VERSION") }),
        );
    }
    result
}

/// The project window a tool call should drive by default: the focused window's
/// **root** project window (a focused popout resolves to the project that owns it),
/// else any live project window.
pub(crate) fn target_label<R: Runtime>(app: &AppHandle<R>) -> Option<String> {
    let registry = app.state::<WindowRegistry>();
    let live: Vec<String> = app.webview_windows().keys().cloned().collect();

    // The focused window's root, when that root is a live window.
    if let Some(focused) = crate::commands::focused_label(app) {
        let root = registry.root_label(&focused);
        if live.iter().any(|label| label == &root) {
            return Some(root);
        }
    }
    // Otherwise, the first live window that is not a popout.
    live.into_iter().find(|label| !registry.is_popout(label))
}

/// Resolve an explicit `target` label to the project window it names.
///
/// A popout label resolves to its owning project window (a tool call never lands in
/// a single-tool popout). Unknown labels fail with a hint to call `list_projects`.
pub(crate) fn resolve_target<R: Runtime>(
    app: &AppHandle<R>,
    requested: &str,
) -> Result<String, String> {
    let registry = app.state::<WindowRegistry>();
    let live: Vec<String> = app.webview_windows().keys().cloned().collect();
    let root = registry.root_label(requested);
    if live.iter().any(|label| label == &root) {
        return Ok(root);
    }
    // A display name is accepted too, so the co-op tool can name a project naturally.
    for project in list_projects(app) {
        let name = project.get("name").and_then(Value::as_str);
        let label = project.get("label").and_then(Value::as_str);
        if name == Some(requested) {
            if let Some(label) = label {
                return Ok(label.to_string());
            }
        }
    }
    Err(format!(
        "no project window '{requested}' — call list_projects for the labels"
    ))
}

/// Every project window in the process: one entry per **project** (a popout is a view
/// of its project, not a project of its own). Each carries its label, its display
/// name (from the shared UI state), whether it is the focused project, and — for a
/// comparison (M25) — its source shape, analysis window and filter presence, so an
/// agent can pick a reference and predict comparability.
fn list_projects<R: Runtime>(app: &AppHandle<R>) -> Vec<Value> {
    let registry = app.state::<WindowRegistry>();
    let focused = crate::commands::focused_label(app).map(|label| registry.root_label(&label));

    let mut labels: Vec<String> = app.webview_windows().keys().cloned().collect();
    labels.retain(|label| !registry.is_popout(label));
    labels.sort();

    labels
        .into_iter()
        .map(|label| {
            let state = registry.get(&label);
            let ui = state.ui_snapshot();
            let name = ui
                .get("project")
                .and_then(|value| value.get("name"))
                .and_then(Value::as_str)
                .filter(|name| !name.is_empty())
                .unwrap_or(&label)
                .to_string();
            json!({
                "label": label,
                "name": name,
                "focused": focused.as_deref() == Some(label.as_str()),
                "source": crate::audio::analysis::compare::source_shape(&state).ok(),
                "window": project_window(&ui),
                "hasFilter": state
                    .audio
                    .filter
                    .lock()
                    .unwrap_or_else(|poison| poison.into_inner())
                    .is_some(),
                // The comparisons this project saved (M25.C): one reference snapshot per
                // tool, so an agent can ask `compare_analysis` for a `saved` side.
                "savedComparisons": state.saved_comparison_infos(),
            })
        })
        .collect()
}

/// The project's analysis window from its shared UI state (`null` when unset).
fn project_window(ui: &std::collections::HashMap<String, Value>) -> Value {
    let timeline = ui.get("timeline");
    let start = timeline.and_then(|value| value.get("windowStart"));
    let end = timeline.and_then(|value| value.get("windowEnd"));
    match (start, end) {
        (Some(start), Some(end)) => json!({ "start": start, "end": end }),
        _ => Value::Null,
    }
}

// --- console binaries -------------------------------------------------------

/// A bundled console binary beside the app binary, when it exists.
///
/// Dev builds put every workspace binary in `target/{debug,release}/`; a bundle puts
/// the sidecar beside the app binary (macOS `Contents/MacOS`, the Linux `usr/bin`, the
/// Windows install dir). The `heylisten-mcp` bridge and the `hey-listen-cli` batch/
/// `--mcp` binary are both shipped as `bundle.externalBin` sidecars (M46).
fn beside_binary(name: &str) -> Option<String> {
    let current = std::env::current_exe().ok()?;
    let candidate = current.parent()?.join(name);
    candidate
        .exists()
        .then(|| candidate.to_string_lossy().into_owned())
}

/// The `heylisten-mcp` bridge next to the app binary, when it exists.
pub fn bridge_binary<R: Runtime>(_app: &AppHandle<R>) -> Option<String> {
    beside_binary(if cfg!(windows) {
        "heylisten-mcp.exe"
    } else {
        "heylisten-mcp"
    })
}

/// The `hey-listen-cli` console binary next to the app binary, when it exists.
pub fn cli_binary<R: Runtime>(_app: &AppHandle<R>) -> Option<String> {
    beside_binary(if cfg!(windows) {
        "hey-listen-cli.exe"
    } else {
        "hey-listen-cli"
    })
}

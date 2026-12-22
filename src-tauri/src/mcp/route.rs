//! The single dispatch entry every execution backend routes through (M49.B).
//!
//! `dispatch` is the one place a tool call is handed to a backend: `LiveVisible` and
//! `SilentLive` forward to the target project window (the payload carries the backend so
//! the frontend gates its view-following side effects), and `Detached` runs the
//! connection's private [`HeadlessSession`]. The MCP server, the headless stdio server
//! and the in-process agent all call this function, so the surface cannot drift by
//! backend.

use serde_json::Value;
use tauri::{AppHandle, Runtime};

use super::backend::Backend;
use super::dispatch::HeadlessSession;
use super::server;

/// The live-window half of a dispatch: forwards one call into the app's project windows.
///
/// A trait object rather than a generic `AppHandle<R>` so the entry point names no Tauri
/// runtime: the console binaries' headless session uses it without one.
pub trait LiveHost {
    fn forward(
        &self,
        tool: &str,
        args: Value,
        backend: Backend,
        target: Option<&str>,
    ) -> Result<Value, String>;
}

impl<R: Runtime> LiveHost for AppHandle<R> {
    fn forward(
        &self,
        tool: &str,
        args: Value,
        backend: Backend,
        target: Option<&str>,
    ) -> Result<Value, String> {
        server::forward(self, tool, args, backend, target)
    }
}

/// Where a tool call runs: the live app (for the window backends) or a headless session.
pub enum Host<'a> {
    /// `LiveVisible` / `SilentLive`: forward to a project window's frontend.
    App(&'a dyn LiveHost),
    /// `Detached`: a connection-private [`HeadlessSession`].
    Headless(&'a mut HeadlessSession),
}

/// Run one tool call through the backend that owns it.
///
/// `target` is an explicit project window label (the agent's "this" / a chosen target);
/// when it is `None`, the server reads the optional `target` argument from `args` as the
/// MCP surface always has.
pub fn dispatch(
    host: Host<'_>,
    tool: &str,
    args: Value,
    backend: Backend,
    target: Option<&str>,
) -> Result<Value, String> {
    match (backend, host) {
        (Backend::LiveVisible | Backend::SilentLive, Host::App(app)) => {
            app.forward(tool, args, backend, target)
        }
        (Backend::Detached, Host::Headless(session)) => session.dispatch(tool, args),
        (backend, _) => Err(format!(
            "the `{backend}` backend is not available to this session"
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    /// The detached arm answers from the headless session, without a window or app.
    #[test]
    fn detached_routes_to_the_headless_session() {
        let mut session = HeadlessSession::default();
        let result = dispatch(
            Host::Headless(&mut session),
            "list_analyzers",
            json!({}),
            Backend::Detached,
            None,
        )
        .expect("the catalog answers headless");
        assert!(result.as_array().is_some_and(|items| !items.is_empty()));
    }

    /// A live backend handed a headless session is a wiring bug, reported rather than
    /// silently answered by the wrong engine.
    #[test]
    fn a_mismatched_host_is_rejected() {
        let mut session = HeadlessSession::default();
        let error = dispatch(
            Host::Headless(&mut session),
            "get_state",
            json!({}),
            Backend::SilentLive,
            None,
        )
        .unwrap_err();
        assert!(error.contains("silent-live"), "{error}");
    }
}

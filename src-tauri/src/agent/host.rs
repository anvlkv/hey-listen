//! The agent's dispatch seam (M49.D).
//!
//! The tool shims and the live-state hook call [`ToolDispatch`] rather than Tauri
//! directly, so the agent can be tested with a fake host while the app uses the real
//! [`route::dispatch`] entry — the same one MCP uses, in the backend fixed for the run.

use serde_json::Value;
use tauri::{AppHandle, Runtime};

use crate::mcp::backend::Backend;
use crate::mcp::route::{self, Host};

/// One tool call handed to the app (live window backends).
pub trait ToolDispatch: Send + Sync {
    fn call(
        &self,
        tool: &str,
        args: Value,
        backend: Backend,
        target: Option<&str>,
    ) -> Result<Value, String>;
}

impl<R: Runtime> ToolDispatch for AppHandle<R> {
    fn call(
        &self,
        tool: &str,
        args: Value,
        backend: Backend,
        target: Option<&str>,
    ) -> Result<Value, String> {
        let host: &dyn route::LiveHost = self;
        route::dispatch(Host::App(host), tool, args, backend, target)
    }
}

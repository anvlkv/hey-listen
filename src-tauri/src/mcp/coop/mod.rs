//! Co-op mode: a dedicated loopback MCP endpoint with a single tool (`delegate_task`),
//! letting an external agent hand tasks to Hey Listen's built-in agent (M49 follow-up).
//!
//! The endpoint has its own port and advertisement (beside the main MCP settings) and
//! serves only [`tool::list`]; a run keeps streaming `agent:event`s into the Chat UI, so
//! the user can watch the delegated work. The external caller receives a compact result
//! (bounded final answer, session id and usage) instead of the whole thread.

pub mod tool;

use std::net::TcpStream;
use std::path::Path;
use std::sync::{Mutex, MutexGuard};

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::{AppHandle, Runtime};
use tauri_plugin_store::StoreExt;

use super::advertise::{self, STORE_FILE};
use super::endpoint::{self, Running};
use super::protocol;
use super::server::{self, session};

/// The default co-op endpoint port (beside [`super::DEFAULT_PORT`]).
pub const DEFAULT_COOP_PORT: u16 = 47101;

const KEY_ENABLED: &str = "coopEnabled";
const KEY_PORT: &str = "coopPort";

/// The persisted co-op configuration.
#[derive(Debug, Clone, Serialize, Deserialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct CoopConfig {
    /// Whether the dedicated co-op endpoint is on. Default **off**.
    pub enabled: bool,
    /// The preferred loopback port (default [`DEFAULT_COOP_PORT`]); `0` = any free port.
    pub port: u16,
}

impl Default for CoopConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            port: DEFAULT_COOP_PORT,
        }
    }
}

/// The observable co-op state, returned to the Agent settings pane.
#[derive(Debug, Clone, Serialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct CoopStatus {
    pub enabled: bool,
    pub port: u16,
    pub listening: bool,
    /// The port actually bound (may differ from `port` after a free-port fallback).
    pub bound_port: Option<u16>,
    pub error: Option<String>,
    /// A non-fatal note (e.g. "port 47101 is in use — using 47102").
    pub warning: Option<String>,
    /// The standalone `heylisten-mcp` bridge next to the app binary, when present.
    pub bridge_binary: Option<String>,
}

/// The runtime advertisement the `heylisten-mcp --coop` bridge reads.
#[derive(Debug, Clone, Default)]
pub struct CoopAdvertisement {
    /// The port actually bound; `0` = the co-op endpoint is off.
    pub bound_port: u16,
    /// The pid that bound it.
    pub pid: u32,
    /// The executable path of that pid.
    pub binary: Option<String>,
}

/// Read the co-op advertisement from the MCP settings store file (bridge side).
pub fn read_at(path: &Path) -> std::io::Result<CoopAdvertisement> {
    let bytes = std::fs::read(path)?;
    let value: Value = serde_json::from_slice(&bytes).map_err(|err| {
        std::io::Error::new(
            std::io::ErrorKind::InvalidData,
            format!("{} is not an MCP settings file: {err}", path.display()),
        )
    })?;
    let keys = advertise::COOP_KEYS;
    Ok(CoopAdvertisement {
        bound_port: value
            .get(keys.bound_port)
            .and_then(Value::as_u64)
            .map(|port| port as u16)
            .unwrap_or(0),
        pid: value
            .get(keys.pid)
            .and_then(Value::as_u64)
            .map(|pid| pid as u32)
            .unwrap_or(0),
        binary: value
            .get(keys.binary)
            .and_then(Value::as_str)
            .map(str::to_string),
    })
}

/// Owns the co-op configuration and its endpoint lifecycle.
#[derive(Default)]
pub struct CoopController {
    config: Mutex<CoopConfig>,
    running: Mutex<Option<Running>>,
    error: Mutex<Option<String>>,
    warning: Mutex<Option<String>>,
}

impl CoopController {
    /// Load the persisted config and start the endpoint when enabled.
    pub fn load(app: &AppHandle) -> Self {
        let config = read_config(app);
        let controller = Self::default();
        *lock(&controller.config) = config.clone();
        endpoint::start_if_enabled(config.enabled, &controller.error, || {
            controller.start(app, &config)
        });
        controller
    }

    /// The current status, for the Agent settings pane.
    pub fn status(&self, _app: &AppHandle) -> CoopStatus {
        let config = lock(&self.config).clone();
        let running = lock(&self.running);
        let (listening, bound_port) = match running.as_ref() {
            Some(running) => (true, Some(running.port)),
            None => (false, None),
        };
        CoopStatus {
            enabled: config.enabled,
            port: config.port,
            listening,
            bound_port,
            error: lock(&self.error).clone(),
            warning: lock(&self.warning).clone(),
            bridge_binary: server::bridge_binary(_app),
        }
    }

    /// Persist a new config and apply it (stop, then start when enabled).
    pub fn set_config(&self, app: &AppHandle, config: CoopConfig) -> CoopStatus {
        *lock(&self.config) = config.clone();
        write_config(app, &config);
        self.stop(app);
        endpoint::start_if_enabled(config.enabled, &self.error, || self.start(app, &config));
        self.status(app)
    }

    /// Stop the endpoint and withdraw its advertisement. Safe to call when stopped.
    pub fn stop<R: Runtime>(&self, app: &AppHandle<R>) {
        endpoint::stop(lock(&self.running).take());
        advertise::withdraw_with(app, advertise::COOP_KEYS, "co-op", |path| {
            read_at(path).ok().map(|advert| advert.pid)
        });
    }

    fn start(&self, app: &AppHandle, config: &CoopConfig) -> Result<(), String> {
        let (listener, warning) = endpoint::bind(config.port)?;
        let bound = listener
            .local_addr()
            .map(|address| address.port())
            .unwrap_or(0);
        advertise::publish_with(app, advertise::COOP_KEYS, "co-op", bound)?;

        let app = app.clone();
        let running = endpoint::start("coop-server", bound, move |shutdown| {
            server::accept_loop_with(app, listener, shutdown, |app, stream| {
                serve_connection(app, stream)
            })
        })?;
        *lock(&self.running) = Some(running);
        *lock(&self.error) = None;
        *lock(&self.warning) = warning;
        log::info!("co-op endpoint listening on 127.0.0.1:{bound}");
        Ok(())
    }
}

/// Serve one co-op MCP connection: the single-tool surface over the shared transport.
fn serve_connection(app: &AppHandle, stream: TcpStream) -> std::io::Result<()> {
    let mut dispatch = |tool: &str, args: Value| tool::dispatch(app, tool, args);
    session::serve_with(&stream, &mut dispatch, |line, dispatch| {
        protocol::handle_with(line, tool::surface(), dispatch)
    })
}

fn read_config(app: &AppHandle) -> CoopConfig {
    let default = CoopConfig::default();
    let Ok(store) = app.store(STORE_FILE) else {
        return default;
    };
    CoopConfig {
        enabled: store
            .get(KEY_ENABLED)
            .and_then(|value| value.as_bool())
            .unwrap_or(default.enabled),
        port: store
            .get(KEY_PORT)
            .and_then(|value| value.as_u64())
            .map(|port| port as u16)
            .unwrap_or(default.port),
    }
}

fn write_config(app: &AppHandle, config: &CoopConfig) {
    let Ok(store) = app.store(STORE_FILE) else {
        return;
    };
    store.set(KEY_ENABLED, json!(config.enabled));
    store.set(KEY_PORT, json!(config.port));
    if let Err(err) = store.save() {
        log::warn!("could not persist the co-op settings: {err}");
    }
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(|poison| poison.into_inner())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_coop_advertisement_reads_the_coop_keys() {
        let path =
            std::env::temp_dir().join(format!("hey_listen_coop_adv_{}.json", std::process::id()));
        std::fs::write(
            &path,
            r#"{"enabled":false,"boundPort":47100,"coopEnabled":true,"coopBoundPort":47101,"coopPid":42,"coopBinary":"/tmp/hey-listen"}"#,
        )
        .expect("write");
        let advert = read_at(&path).expect("parse");
        assert_eq!(advert.bound_port, 47101);
        assert_eq!(advert.pid, 42);
        assert_eq!(advert.binary.as_deref(), Some("/tmp/hey-listen"));
        let _ = std::fs::remove_file(&path);
    }

    #[test]
    fn a_settings_only_store_advertises_nothing() {
        let path = std::env::temp_dir().join(format!(
            "hey_listen_coop_adv_empty_{}.json",
            std::process::id()
        ));
        std::fs::write(&path, r#"{"coopEnabled":false}"#).expect("write");
        let advert = read_at(&path).expect("parse");
        assert_eq!(advert.bound_port, 0);
        assert_eq!(advert.pid, 0);
        let _ = std::fs::remove_file(&path);
    }
}

//! Shared lifecycle helpers for the loopback MCP endpoints (the main server and co-op).

use std::net::{SocketAddr, TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};
use std::thread::{self, JoinHandle};
use std::time::Duration;

/// How long [`stop`] waits for the wake connection that interrupts a parked `accept()`.
const WAKE_TIMEOUT: Duration = Duration::from_millis(500);

/// A running accept loop: the bound port, its shutdown flag, and the thread.
pub(super) struct Running {
    pub port: u16,
    shutdown: Arc<AtomicBool>,
    thread: Option<JoinHandle<()>>,
}

/// Bind the preferred port, falling back to an ephemeral one when it is already taken.
pub(super) fn bind(port: u16) -> Result<(TcpListener, Option<String>), String> {
    match TcpListener::bind(("127.0.0.1", port)) {
        Ok(listener) => Ok((listener, None)),
        Err(err) if port != 0 => match TcpListener::bind(("127.0.0.1", 0)) {
            Ok(listener) => {
                let bound = listener
                    .local_addr()
                    .map(|address| address.port())
                    .unwrap_or(0);
                Ok((
                    listener,
                    Some(format!("port {port} is in use ({err}); using {bound}")),
                ))
            }
            Err(err) => Err(format!("could not bind a local port: {err}")),
        },
        Err(err) => Err(format!("could not bind port {port}: {err}")),
    }
}

/// Spawn a named accept-loop thread with its own shutdown flag.
pub(super) fn start<F>(name: &str, port: u16, run: F) -> Result<Running, String>
where
    F: FnOnce(Arc<AtomicBool>) + Send + 'static,
{
    let shutdown = Arc::new(AtomicBool::new(false));
    let flag = shutdown.clone();
    let thread = thread::Builder::new()
        .name(name.into())
        .spawn(move || run(flag))
        .map_err(|err| format!("could not start the {name} thread: {err}"))?;
    Ok(Running {
        port,
        shutdown,
        thread: Some(thread),
    })
}

/// Run `start` when `enabled`, recording any failure in `error` (shared controller flow).
pub(super) fn start_if_enabled<E: ToString>(
    enabled: bool,
    error: &Mutex<Option<String>>,
    start: impl FnOnce() -> Result<(), E>,
) {
    if !enabled {
        return;
    }
    if let Err(err) = start() {
        *lock(error) = Some(err.to_string());
    }
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(|poison| poison.into_inner())
}

/// Stop a running endpoint: set the flag, wake the parked `accept()` with a bare
/// loopback connection, and join the thread. Safe to call when nothing is running.
pub(super) fn stop(running: Option<Running>) {
    let Some(mut running) = running else {
        return;
    };
    running.shutdown.store(true, Ordering::SeqCst);
    let address = SocketAddr::from(([127, 0, 0, 1], running.port));
    let _ = TcpStream::connect_timeout(&address, WAKE_TIMEOUT);
    if let Some(thread) = running.thread.take() {
        let _ = thread.join();
    }
}

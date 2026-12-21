//! The one-active-run controller (split out of `run.rs` for the source-size budget).

use std::sync::{Mutex, MutexGuard};

use futures::channel::oneshot;

/// Owns the one active agent run so two prompts cannot interleave.
#[derive(Default)]
pub struct AgentController {
    running: Mutex<Option<ActiveRun>>,
}

struct ActiveRun {
    session_id: String,
    cancel: Option<oneshot::Sender<()>>,
}

impl AgentController {
    pub(crate) fn begin(
        &self,
        session_id: &str,
        cancel: oneshot::Sender<()>,
    ) -> Result<(), String> {
        let mut guard = lock(&self.running);
        if let Some(active) = guard.as_ref() {
            return Err(format!(
                "an agent run is already active for session {}",
                active.session_id
            ));
        }
        *guard = Some(ActiveRun {
            session_id: session_id.to_string(),
            cancel: Some(cancel),
        });
        Ok(())
    }

    /// Ask the active run for `session_id` to stop; returns whether one was running.
    pub fn cancel(&self, session_id: &str) -> bool {
        let mut guard = lock(&self.running);
        let Some(active) = guard.as_mut() else {
            return false;
        };
        if active.session_id != session_id {
            return false;
        }
        match active.cancel.take() {
            Some(cancel) => {
                let _ = cancel.send(());
                true
            }
            None => false,
        }
    }

    pub(crate) fn finish(&self, session_id: &str) {
        let mut guard = lock(&self.running);
        if guard
            .as_ref()
            .is_some_and(|active| active.session_id == session_id)
        {
            *guard = None;
        }
    }
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(|poison| poison.into_inner())
}

//! The one-active-run controller (split out of `run.rs` for the source-size budget).

use std::sync::{Mutex, MutexGuard};

use futures::channel::oneshot;

/// Owns the one active agent run so two prompts cannot interleave.
#[derive(Default)]
pub struct AgentController {
    state: Mutex<State>,
}

#[derive(Default)]
struct State {
    next_run: u64,
    active: Option<ActiveRun>,
}

struct ActiveRun {
    /// Unique per `begin`, so an earlier run's cleanup cannot release a replacement.
    id: u64,
    session_id: String,
    cancel: Option<oneshot::Sender<()>>,
}

impl AgentController {
    /// Claim the single run slot and return the id that releases it on `finish`.
    pub(crate) fn begin(
        &self,
        session_id: &str,
        cancel: oneshot::Sender<()>,
    ) -> Result<u64, String> {
        let mut state = lock(&self.state);
        if let Some(active) = state.active.as_ref() {
            return Err(format!(
                "an agent run is already active for session {}",
                active.session_id
            ));
        }
        state.next_run += 1;
        let id = state.next_run;
        state.active = Some(ActiveRun {
            id,
            session_id: session_id.to_string(),
            cancel: Some(cancel),
        });
        Ok(id)
    }

    /// Ask the active run for `session_id` to stop; returns whether one was running.
    pub fn cancel(&self, session_id: &str) -> bool {
        let mut state = lock(&self.state);
        let Some(active) = state.active.as_mut() else {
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

    /// Release the run slot only when `run_id` is still the active run.
    pub(crate) fn finish(&self, run_id: u64) {
        let mut state = lock(&self.state);
        if state
            .active
            .as_ref()
            .is_some_and(|active| active.id == run_id)
        {
            state.active = None;
        }
    }
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(|poison| poison.into_inner())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sender() -> oneshot::Sender<()> {
        oneshot::channel().0
    }

    #[test]
    fn a_stale_run_cannot_release_its_replacement() {
        let controller = AgentController::default();
        let first = controller.begin("s1", sender()).expect("first");
        assert!(
            controller.begin("s2", sender()).is_err(),
            "one run at a time"
        );
        controller.finish(first);

        let second = controller.begin("s1", sender()).expect("replacement");
        assert_ne!(first, second);
        // The earlier run's repeated cleanup must not touch the newer run.
        controller.finish(first);
        assert!(controller.begin("s1", sender()).is_err(), "still active");
        controller.finish(second);
        assert!(controller.begin("s1", sender()).is_ok());
    }

    #[test]
    fn cancel_targets_only_the_matching_session() {
        let controller = AgentController::default();
        let run = controller.begin("s1", sender()).expect("begin");
        assert!(!controller.cancel("other"));
        assert!(controller.cancel("s1"));
        assert!(!controller.cancel("s1"), "already cancelled");
        controller.finish(run);
    }
}

//! The agent API-key vault backed by IOTA Stronghold (M49.C).
//!
//! Keys live in an encrypted Stronghold snapshot under the app's local data dir, not in
//! the settings store and never in a project file. The vault is derived with the same
//! `with_argon2`-style salt/key path the Stronghold plugin uses: a generated salt file
//! beside the snapshot, Argon2-derived 32-byte key, and one Stronghold client whose store
//! holds one record per provider.
//!
//! The Rust side owns the vault because the agent loop reads keys here; the frontend only
//! sends a key to be saved and asks whether one is present — a saved key is never returned
//! over IPC.

use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard};

use tauri_plugin_stronghold::kdf::KeyDerivation;
use tauri_plugin_stronghold::stronghold::Stronghold;

use super::provider::AgentProvider;

const VAULT_FILE: &str = "agent-vault.hold";
const SALT_FILE: &str = "agent-salt.txt";
const CLIENT_PATH: &[u8] = b"agent";
/// The vault password. The snapshot is encrypted with the Argon2 key derived from this
/// value and the random salt file; it is never a user-facing password (the app has no
/// unlock flow), it only keeps the keys out of the plaintext settings store.
const VAULT_PASSWORD: &str = "hey-listen-agent-vault";

/// The managed Stronghold vault holding one API key per provider.
pub struct AgentSecrets {
    vault_path: PathBuf,
    salt_path: PathBuf,
    vault: Mutex<Option<Stronghold>>,
}

impl AgentSecrets {
    /// A vault rooted at `dir` (the app's local data directory).
    pub fn at(dir: impl AsRef<Path>) -> Self {
        let dir = dir.as_ref();
        Self {
            vault_path: dir.join(VAULT_FILE),
            salt_path: dir.join(SALT_FILE),
            vault: Mutex::new(None),
        }
    }

    /// The saved key for `provider`, if any.
    pub fn key(&self, provider: AgentProvider) -> Result<Option<String>, String> {
        self.with_vault(|vault| {
            let client = vault.get_client(CLIENT_PATH).map_err(describe)?;
            let stored = client
                .store()
                .get(RecordKey::for_provider(provider).as_bytes())
                .map_err(describe)?;
            stored
                .map(|bytes| {
                    String::from_utf8(bytes)
                        .map_err(|_| "the saved API key is not valid UTF-8".to_string())
                })
                .transpose()
        })
    }

    /// Whether `provider` has a non-empty saved key.
    pub fn has_key(&self, provider: AgentProvider) -> Result<bool, String> {
        Ok(self
            .key(provider)?
            .is_some_and(|key| !key.trim().is_empty()))
    }

    /// Save (or replace) `provider`'s API key and flush the vault snapshot.
    pub fn set_key(&self, provider: AgentProvider, key: &str) -> Result<(), String> {
        let key = key.trim();
        if key.is_empty() {
            return Err("the API key is empty".to_string());
        }
        self.with_vault(|vault| {
            let client = vault.get_client(CLIENT_PATH).map_err(describe)?;
            client
                .store()
                .insert(
                    RecordKey::for_provider(provider).into_bytes(),
                    key.as_bytes().to_vec(),
                    None,
                )
                .map_err(describe)?;
            vault.save().map_err(describe)
        })
    }

    /// Remove `provider`'s saved key and flush the vault snapshot.
    pub fn clear_key(&self, provider: AgentProvider) -> Result<(), String> {
        self.with_vault(|vault| {
            let client = vault.get_client(CLIENT_PATH).map_err(describe)?;
            client
                .store()
                .delete(RecordKey::for_provider(provider).as_bytes())
                .map_err(describe)?;
            vault.save().map_err(describe)
        })
    }

    fn with_vault<T>(
        &self,
        op: impl FnOnce(&Stronghold) -> Result<T, String>,
    ) -> Result<T, String> {
        let mut guard = lock(&self.vault);
        if guard.is_none() {
            *guard = Some(self.open()?);
        }
        op(guard.as_ref().expect("the vault was just opened"))
    }

    fn open(&self) -> Result<Stronghold, String> {
        if let Some(parent) = self.vault_path.parent() {
            std::fs::create_dir_all(parent)
                .map_err(|err| format!("could not create the agent data directory: {err}"))?;
        }
        let existed = self.vault_path.exists();
        let key = KeyDerivation::argon2(VAULT_PASSWORD, &self.salt_path);
        let vault = Stronghold::new(&self.vault_path, key).map_err(describe)?;
        if existed {
            vault.load_client(CLIENT_PATH).map_err(describe)?;
        } else {
            vault.create_client(CLIENT_PATH).map_err(describe)?;
        }
        Ok(vault)
    }
}

/// The store record name for one provider's key.
struct RecordKey(String);

impl RecordKey {
    fn for_provider(provider: AgentProvider) -> Self {
        Self(format!("api-key:{provider}"))
    }

    fn as_bytes(&self) -> &[u8] {
        self.0.as_bytes()
    }

    fn into_bytes(self) -> Vec<u8> {
        self.0.into_bytes()
    }
}

fn describe(err: impl std::fmt::Display) -> String {
    format!("could not access the agent key vault: {err}")
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(|poison| poison.into_inner())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir() -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "hey-listen-agent-vault-{}-{}",
            std::process::id(),
            std::thread::current().name().unwrap_or("test")
        ));
        let _ = std::fs::remove_dir_all(&dir);
        dir
    }

    #[test]
    fn a_mock_key_round_trips_and_persists_across_reopen() {
        let dir = temp_dir();
        let vault = AgentSecrets::at(&dir);
        assert_eq!(vault.key(AgentProvider::OpenAi).expect("empty"), None);
        assert!(!vault.has_key(AgentProvider::OpenAi).expect("no key"));

        vault
            .set_key(AgentProvider::OpenAi, "mock-key-not-a-secret")
            .expect("save");
        assert!(vault.has_key(AgentProvider::OpenAi).expect("has key"));
        assert_eq!(
            vault.key(AgentProvider::OpenAi).expect("read").as_deref(),
            Some("mock-key-not-a-secret")
        );
        assert_eq!(
            vault.key(AgentProvider::Anthropic).expect("other provider"),
            None
        );

        // A fresh instance proves the key is persisted in the snapshot, not just memory.
        let reopened = AgentSecrets::at(&dir);
        assert_eq!(
            reopened
                .key(AgentProvider::OpenAi)
                .expect("reloaded")
                .as_deref(),
            Some("mock-key-not-a-secret")
        );

        reopened
            .clear_key(AgentProvider::OpenAi)
            .expect("clear key");
        assert_eq!(reopened.key(AgentProvider::OpenAi).expect("cleared"), None);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn an_empty_key_is_rejected() {
        let dir = temp_dir();
        let vault = AgentSecrets::at(&dir);
        assert!(vault.set_key(AgentProvider::OpenAi, "   ").is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }
}

//! Durable global agent sessions (M49.D).
//!
//! A session is a Rig conversation: one JSON file per session under the app's local
//! data directory holds its metadata (title, timestamps, accumulated usage) and the
//! conversation's Rig messages. The same store implements [`ConversationMemory`], so an
//! agent run can `.memory(store).conversation(id)` and the conversation survives restarts.
//! Metadata lives beside the messages because the Sessions sidebar lists sessions without
//! loading their transcripts.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};

use rig::completion::Message;
use rig::id::ConversationId;
use rig::memory::{ConversationMemory, MemoryError};
use rig::message::UserContent;
use rig::wasm_compat::WasmBoxedFuture;
use serde::{Deserialize, Serialize};

use super::usage::AgentUsage;

/// A session summary for the Sessions sidebar (no transcript).
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AgentSession {
    pub id: String,
    /// Derived from the first user message; empty until the first turn.
    pub title: String,
    pub created_ms: u64,
    pub updated_ms: u64,
    pub message_count: usize,
    pub usage: AgentUsage,
    /// The focused project's name when the session last ran.
    #[serde(default)]
    pub project_name: Option<String>,
    /// The focused project's file path, when it has been saved.
    #[serde(default)]
    pub project_path: Option<String>,
}

/// One session file: metadata plus Rig's serialized conversation messages.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct SessionFile {
    meta: AgentSession,
    #[serde(default)]
    messages: Vec<Message>,
}

static NEXT_ID: AtomicU64 = AtomicU64::new(0);

/// The durable session store (also the Rig [`ConversationMemory`] backend).
#[derive(Clone)]
pub struct FileMemory {
    dir: Arc<PathBuf>,
    lock: Arc<Mutex<()>>,
}

impl FileMemory {
    /// A store rooted at `dir` (the app creates it lazily on the first write).
    pub fn at(dir: impl AsRef<Path>) -> Self {
        Self {
            dir: Arc::new(dir.as_ref().to_path_buf()),
            lock: Arc::new(Mutex::new(())),
        }
    }

    /// Create an empty session with a fresh id and persist it.
    pub fn create_session(&self) -> Result<AgentSession, String> {
        let now = now_ms();
        let seq = NEXT_ID.fetch_add(1, Ordering::Relaxed);
        let id = format!("session-{now:x}-{seq:x}");
        let meta = AgentSession {
            id: id.clone(),
            title: String::new(),
            created_ms: now,
            updated_ms: now,
            message_count: 0,
            usage: AgentUsage::default(),
            project_name: None,
            project_path: None,
        };
        self.write_file(
            &id,
            &SessionFile {
                meta: meta.clone(),
                messages: Vec::new(),
            },
        )?;
        Ok(meta)
    }

    /// Return the session `id`, creating an empty record when it does not exist yet.
    pub fn ensure_session(&self, id: &str) -> Result<AgentSession, String> {
        let _guard = self.lock();
        match self.read_locked(id)? {
            Some(file) => Ok(file.meta),
            None => {
                let now = now_ms();
                let meta = AgentSession {
                    id: id.to_string(),
                    title: String::new(),
                    created_ms: now,
                    updated_ms: now,
                    message_count: 0,
                    usage: AgentUsage::default(),
                    project_name: None,
                    project_path: None,
                };
                self.write_locked(
                    id,
                    &SessionFile {
                        meta: meta.clone(),
                        messages: Vec::new(),
                    },
                )?;
                Ok(meta)
            }
        }
    }

    /// Every persisted session, newest activity first.
    pub fn list_sessions(&self) -> Result<Vec<AgentSession>, String> {
        let _guard = self.lock();
        let entries = match std::fs::read_dir(self.dir.as_path()) {
            Ok(entries) => entries,
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => return Ok(Vec::new()),
            Err(err) => return Err(format!("could not list agent sessions: {err}")),
        };
        let mut sessions = Vec::new();
        for entry in entries {
            let entry = entry.map_err(|err| format!("could not list agent sessions: {err}"))?;
            let path = entry.path();
            if path.extension().and_then(|ext| ext.to_str()) != Some("json") {
                continue;
            }
            let Ok(bytes) = std::fs::read(&path) else {
                continue;
            };
            let Ok(file) = serde_json::from_slice::<SessionFile>(&bytes) else {
                continue;
            };
            sessions.push(file.meta);
        }
        sessions.sort_by(|a, b| b.updated_ms.cmp(&a.updated_ms).then(a.id.cmp(&b.id)));
        Ok(sessions)
    }

    /// Remove a session's file (a no-op when it is already gone).
    pub fn delete_session(&self, id: &str) -> Result<(), String> {
        let _guard = self.lock();
        let path = self.path(id)?;
        match std::fs::remove_file(path) {
            Ok(()) => Ok(()),
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(()),
            Err(err) => Err(format!("could not delete the agent session: {err}")),
        }
    }

    /// Add one run's usage to the session's persisted totals.
    pub fn add_usage(&self, id: &str, usage: &AgentUsage) -> Result<AgentSession, String> {
        let _guard = self.lock();
        let mut file = self.read_or_create_locked(id)?;
        file.meta.usage.merge(usage);
        file.meta.updated_ms = now_ms();
        let meta = file.meta.clone();
        self.write_locked(id, &file)?;
        Ok(meta)
    }

    /// Record the focused project this session last ran against (shown in History).
    pub fn set_project(
        &self,
        id: &str,
        name: Option<&str>,
        path: Option<&str>,
    ) -> Result<AgentSession, String> {
        let _guard = self.lock();
        let mut file = self.read_or_create_locked(id)?;
        file.meta.project_name = name
            .map(str::to_string)
            .filter(|value| !value.trim().is_empty());
        file.meta.project_path = path
            .map(str::to_string)
            .filter(|value| !value.trim().is_empty());
        let meta = file.meta.clone();
        self.write_locked(id, &file)?;
        Ok(meta)
    }

    /// Load a session's stored messages (used for reopening a past chat).
    pub fn load_messages(&self, id: &str) -> Result<Vec<Message>, String> {
        let _guard = self.lock();
        Ok(self
            .read_locked(id)?
            .map(|file| file.messages)
            .unwrap_or_default())
    }

    fn path(&self, id: &str) -> Result<PathBuf, String> {
        if !valid_session_id(id) {
            // The id itself is never echoed: error strings can end up in logs.
            return Err("invalid agent session id".to_string());
        }
        Ok(self.dir.join(format!("{id}.json")))
    }

    fn read_locked(&self, id: &str) -> Result<Option<SessionFile>, String> {
        let path = self.path(id)?;
        match std::fs::read(&path) {
            Ok(bytes) => serde_json::from_slice(&bytes)
                .map(Some)
                .map_err(|err| format!("could not read the agent session: {err}")),
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(None),
            Err(err) => Err(format!("could not read the agent session: {err}")),
        }
    }

    fn read_or_create_locked(&self, id: &str) -> Result<SessionFile, String> {
        match self.read_locked(id)? {
            Some(file) => Ok(file),
            None => {
                let now = now_ms();
                Ok(SessionFile {
                    meta: AgentSession {
                        id: id.to_string(),
                        title: String::new(),
                        created_ms: now,
                        updated_ms: now,
                        message_count: 0,
                        usage: AgentUsage::default(),
                        project_name: None,
                        project_path: None,
                    },
                    messages: Vec::new(),
                })
            }
        }
    }

    fn write_locked(&self, id: &str, file: &SessionFile) -> Result<(), String> {
        let path = self.path(id)?;
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)
                .map_err(|err| format!("could not create the agent data directory: {err}"))?;
        }
        let bytes = serde_json::to_vec(file)
            .map_err(|err| format!("could not encode the agent session: {err}"))?;
        std::fs::write(path, bytes)
            .map_err(|err| format!("could not write the agent session: {err}"))
    }

    fn write_file(&self, id: &str, file: &SessionFile) -> Result<(), String> {
        let _guard = self.lock();
        self.write_locked(id, file)
    }

    fn lock(&self) -> MutexGuard<'_, ()> {
        self.lock
            .lock()
            .unwrap_or_else(|poison| poison.into_inner())
    }
}

impl ConversationMemory for FileMemory {
    fn load<'a>(
        &'a self,
        conversation_id: &'a ConversationId,
    ) -> WasmBoxedFuture<'a, Result<Vec<Message>, MemoryError>> {
        Box::pin(async move {
            self.load_messages(conversation_id.as_str())
                .map_err(to_memory)
        })
    }

    fn append<'a>(
        &'a self,
        conversation_id: &'a ConversationId,
        messages: Vec<Message>,
    ) -> WasmBoxedFuture<'a, Result<(), MemoryError>> {
        Box::pin(async move {
            let id = conversation_id.as_str();
            let _guard = self.lock();
            let mut file = self.read_or_create_locked(id).map_err(to_memory)?;
            if file.meta.title.is_empty() {
                if let Some(title) = title_from_messages(&messages) {
                    file.meta.title = title;
                }
            }
            file.messages.extend(messages);
            file.meta.message_count = file.messages.len();
            file.meta.updated_ms = now_ms();
            self.write_locked(id, &file).map_err(to_memory)
        })
    }

    fn clear<'a>(
        &'a self,
        conversation_id: &'a ConversationId,
    ) -> WasmBoxedFuture<'a, Result<(), MemoryError>> {
        Box::pin(async move {
            let id = conversation_id.as_str();
            let _guard = self.lock();
            let Some(mut file) = self.read_locked(id).map_err(to_memory)? else {
                return Ok(());
            };
            file.messages.clear();
            file.meta.message_count = 0;
            file.meta.updated_ms = now_ms();
            self.write_locked(id, &file).map_err(to_memory)
        })
    }
}

/// Session ids are filenames: a bounded, path-safe token only.
pub fn valid_session_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 64
        && id
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-' || byte == b'_')
}

/// A short title from the first user text prompt in `messages`.
fn title_from_messages(messages: &[Message]) -> Option<String> {
    for message in messages {
        let Message::User { content } = message else {
            continue;
        };
        for part in content {
            let UserContent::Text(text) = part else {
                continue;
            };
            let collapsed = text.text.split_whitespace().collect::<Vec<_>>().join(" ");
            if collapsed.is_empty() {
                continue;
            }
            let mut title: String = collapsed.chars().take(60).collect();
            if collapsed.chars().count() > 60 {
                title.push('…');
            }
            return Some(title);
        }
    }
    None
}

fn to_memory(message: String) -> MemoryError {
    MemoryError::backend(std::io::Error::other(message))
}

fn now_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}

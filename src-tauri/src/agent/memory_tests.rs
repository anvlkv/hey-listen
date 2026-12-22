//! Durable-session tests for [`super::memory`] (M49.D).

use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};

use rig::completion::Message;
use rig::id::ConversationId;
use rig::memory::ConversationMemory;

use super::memory::{valid_session_id, FileMemory};
use super::usage::AgentUsage;

static NEXT_DIR: AtomicU64 = AtomicU64::new(0);

fn temp_dir() -> PathBuf {
    let dir = std::env::temp_dir().join(format!(
        "hey-listen-agent-sessions-{}-{}",
        std::process::id(),
        NEXT_DIR.fetch_add(1, Ordering::Relaxed)
    ));
    let _ = std::fs::remove_dir_all(&dir);
    dir
}

fn run<T>(future: impl std::future::Future<Output = T>) -> T {
    tauri::async_runtime::block_on(future)
}

#[test]
fn messages_round_trip_through_the_durable_memory() {
    let dir = temp_dir();
    let memory = FileMemory::at(&dir);
    let session = memory.create_session().expect("create");
    assert!(valid_session_id(&session.id));
    let conversation = ConversationId::new(session.id.clone());
    assert!(run(memory.load(&conversation)).expect("empty").is_empty());

    let messages = vec![
        Message::user("  Analyze the\nfirst five seconds  "),
        Message::assistant("It peaks at 440 Hz."),
    ];
    run(memory.append(&conversation, messages.clone())).expect("append");

    let reopened = FileMemory::at(&dir);
    let loaded = run(reopened.load(&conversation)).expect("load");
    assert_eq!(loaded.len(), 2);
    let listed = reopened.list_sessions().expect("list");
    assert_eq!(listed.len(), 1);
    assert_eq!(listed[0].title, "Analyze the first five seconds");
    assert_eq!(listed[0].message_count, 2);

    run(reopened.clear(&conversation)).expect("clear");
    assert!(run(reopened.load(&conversation))
        .expect("cleared")
        .is_empty());
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn usage_accumulates_across_runs() {
    let dir = temp_dir();
    let memory = FileMemory::at(&dir);
    let session = memory.ensure_session("session-1").expect("ensure");
    assert_eq!(session.usage, AgentUsage::default());

    let first = AgentUsage {
        input_tokens: 10,
        output_tokens: 4,
        total_tokens: 14,
        requests: 1,
        tool_calls: 1,
        context_tokens: 14,
    };
    memory.add_usage("session-1", &first).expect("add");
    let updated = memory.ensure_session("session-1").expect("reload").usage;
    assert_eq!(updated.input_tokens, 10);
    assert_eq!(updated.tool_calls, 1);
    assert_eq!(updated.requests, 1);

    memory.add_usage("session-1", &first).expect("add again");
    let total = memory.ensure_session("session-1").expect("reload").usage;
    assert_eq!(total.total_tokens, 28);
    assert_eq!(total.requests, 2);
    assert_eq!(total.context_tokens, 14, "latest context kept, not summed");
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn the_session_records_its_focused_project() {
    let dir = temp_dir();
    let memory = FileMemory::at(&dir);
    memory.ensure_session("session-project").expect("ensure");
    let updated = memory
        .set_project("session-project", Some("Bird call"), Some("/tmp/bird.heyl"))
        .expect("set project");
    assert_eq!(updated.project_name.as_deref(), Some("Bird call"));
    assert_eq!(updated.project_path.as_deref(), Some("/tmp/bird.heyl"));
    let reopened = FileMemory::at(&dir);
    let listed = reopened.list_sessions().expect("list");
    assert_eq!(listed[0].project_name.as_deref(), Some("Bird call"));
    assert_eq!(listed[0].project_path.as_deref(), Some("/tmp/bird.heyl"));
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_bad_session_id_is_rejected_and_delete_is_clean() {
    let dir = temp_dir();
    let memory = FileMemory::at(&dir);
    assert!(!valid_session_id("../escape"));
    assert!(!valid_session_id(""));
    assert!(memory.ensure_session("../escape").is_err());

    memory.ensure_session("ok-1").expect("ensure");
    memory.delete_session("ok-1").expect("delete");
    memory.delete_session("ok-1").expect("delete idempotent");
    assert!(memory.list_sessions().expect("list").is_empty());
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_deleted_session_is_not_resurrected_by_late_writes() {
    let dir = temp_dir();
    let memory = FileMemory::at(&dir);
    let session = memory.ensure_session("gone-1").expect("ensure");
    let conversation = ConversationId::new(session.id.clone());
    memory.delete_session(&session.id).expect("delete");

    // A run that was in flight when the session was deleted must not recreate it.
    run(memory.append(&conversation, vec![Message::user("late")])).expect("append is a no-op");
    assert!(memory
        .add_usage(&session.id, &AgentUsage::default())
        .is_err());
    assert!(memory
        .set_project(&session.id, Some("Bird call"), None)
        .is_err());
    assert!(memory.list_sessions().expect("list").is_empty());
    assert!(run(memory.load(&conversation)).expect("load").is_empty());
    let _ = std::fs::remove_dir_all(&dir);
}

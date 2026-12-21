//! Advertisement tests (split out of `advertise.rs` for the source-size budget).

use super::*;

fn temp_store(name: &str, body: &str) -> PathBuf {
    let path = std::env::temp_dir().join(name);
    std::fs::write(&path, body).expect("write");
    path
}

/// The bridge reads the same keys the app writes; an old settings-only store reads as
/// "nothing advertised" rather than failing discovery.
#[test]
fn a_settings_only_store_advertises_nothing() {
    let path = temp_store(
        "hey_listen_adv_settings.json",
        r#"{"enabled":true,"port":47100}"#,
    );
    let advert = read_at(&path).expect("parse");
    assert_eq!(advert.bound_port, 0);
    assert_eq!(advert.pid, 0);
    assert!(advert.binary.is_none());
    let _ = std::fs::remove_file(&path);
}

#[test]
fn a_published_endpoint_round_trips() {
    let path = temp_store(
        "hey_listen_adv_runtime.json",
        r#"{"enabled":true,"port":0,"boundPort":57575,"pid":52757,"binary":"/Applications/Hey Listen.app/Contents/MacOS/hey-listen"}"#,
    );
    let advert = read_at(&path).expect("parse");
    assert_eq!(advert.bound_port, 57575);
    assert_eq!(advert.pid, 52757);
    assert_eq!(
        advert.binary.as_deref(),
        Some("/Applications/Hey Listen.app/Contents/MacOS/hey-listen")
    );
    let _ = std::fs::remove_file(&path);
}

/// The kill guard is an identity check: only a record naming **this** executable is a
/// candidate. A different binary (or a missing sentinel) is never killed.
#[test]
fn the_identity_check_requires_the_same_binary() {
    assert!(same_binary(
        Some("/tmp/hey-listen"),
        Some("/tmp/hey-listen")
    ));
    assert!(!same_binary(
        Some("/tmp/hey-listen"),
        Some("/tmp/another-app")
    ));
    assert!(!same_binary(Some(""), Some("/tmp/hey-listen")));
    assert!(!same_binary(None, Some("/tmp/hey-listen")));
    assert!(!same_binary(Some("/tmp/hey-listen"), None));
}

#[test]
fn a_wild_pid_is_never_considered_alive() {
    assert!(!pid_alive(0));
    assert!(!pid_alive(1));
}

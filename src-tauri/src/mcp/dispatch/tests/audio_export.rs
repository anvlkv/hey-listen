//! Headless audio export (M43): the installed filter is applied only when asked, the
//! written file decodes to the shaped amplitude, and a nested destination is created.

use std::path::Path;

use serde_json::json;

use super::*;

/// Decode `path`, return its peak, and remove the file.
fn decode_peak(path: &Path) -> f32 {
    let buffer = oxiaudio::decode_file(path).expect("the export must decode");
    let peak = buffer
        .samples
        .iter()
        .fold(0.0f32, |peak, sample| peak.max(sample.abs()));
    let _ = std::fs::remove_file(path);
    peak
}

#[test]
fn export_audio_applies_the_installed_filter() {
    let mut session = synth_session();
    let dir = std::env::temp_dir().join(format!(
        "hey_listen_mcp_audio_export_{}",
        std::process::id()
    ));
    let _ = std::fs::remove_dir_all(&dir);

    let raw_path = dir.join("raw.wav");
    let raw = session
        .dispatch(
            "export_audio",
            json!({ "path": raw_path.to_string_lossy() }),
        )
        .unwrap();
    assert_eq!(raw["format"], "wav");
    assert_eq!(raw["channels"], 1);
    assert_eq!(raw["sampleRate"], 48_000);
    assert_eq!(raw["clipping"], false);

    // Install `input -> gain(0.5) -> output`, then export through it.
    session
        .dispatch("set_filter_graph", json!({ "graph": gain_filter_value() }))
        .unwrap();
    let filtered_path = dir.join("filtered.wav");
    let filtered = session
        .dispatch(
            "export_audio",
            json!({ "path": filtered_path.to_string_lossy(), "applyFilter": true }),
        )
        .unwrap();
    assert_eq!(filtered["path"], filtered_path.to_string_lossy().as_ref());

    let raw_peak = decode_peak(&raw_path);
    let filtered_peak = decode_peak(&filtered_path);
    assert!(raw_peak > 0.9, "the sine is full scale, peak = {raw_peak}");
    assert!(
        (filtered_peak - raw_peak * 0.5).abs() < 1e-3,
        "the filter must halve the amplitude: raw {raw_peak}, filtered {filtered_peak}"
    );
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn export_audio_needs_a_source_and_creates_missing_folders() {
    let mut empty = HeadlessSession::default();
    let missing = std::env::temp_dir().join("hey_listen_mcp_audio_no_source/a.wav");
    let error = empty
        .dispatch("export_audio", json!({ "path": missing.to_string_lossy() }))
        .unwrap_err();
    assert!(error.contains("no audio source"), "{error}");

    // An agent names the path; the folder it names need not exist yet.
    let mut session = synth_session();
    let root = std::env::temp_dir().join(format!(
        "hey_listen_mcp_audio_export_nested_{}",
        std::process::id()
    ));
    let _ = std::fs::remove_dir_all(&root);
    let path = root.join("a/b/take.wav");
    let out = session
        .dispatch("export_audio", json!({ "path": path.to_string_lossy() }))
        .unwrap();
    assert_eq!(out["path"], path.to_string_lossy().as_ref());
    assert!(path.exists(), "the nested export was not written");
    let _ = std::fs::remove_dir_all(&root);
}

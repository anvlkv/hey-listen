//! `run_analysis { channels }` — a sweep runs once per output channel.

use serde_json::json;

use super::*;

#[test]
fn a_channels_sweep_runs_once_per_channel_and_leaves_the_session_alone() {
    let mut session = HeadlessSession::default();
    session
        .dispatch(
            "render_synth",
            json!({ "graph": sine_graph_value(), "seconds": 0.5 }),
        )
        .unwrap();

    let out = session
        .dispatch(
            "run_analysis",
            json!({ "tool": "levels", "channels": [0, 1], "summaryOnly": true }),
        )
        .unwrap();
    let entries = out["channels"].as_array().unwrap();
    assert_eq!(out["tool"], "levels");
    assert_eq!(entries.len(), 2);
    assert_eq!(entries[0]["channel"], 0);
    assert_eq!(entries[1]["channel"], 1);
    assert!(entries[0]["summary"]["text"].is_string());
    assert_eq!(entries[0]["params"]["channel"], 0);

    // The sweep is transient: it never writes a channel back to the session.
    let state = session.dispatch("get_state", json!({})).unwrap();
    assert!(state["params"]["channel"].is_null());

    // One channel is not a sweep.
    assert!(session
        .dispatch("run_analysis", json!({ "tool": "levels", "channels": [0] }))
        .unwrap_err()
        .contains("at least two"));
}

#[test]
fn a_channels_sweep_matches_a_separate_run_per_channel() {
    let mut session = HeadlessSession::default();
    session
        .dispatch(
            "render_synth",
            json!({ "graph": sine_graph_value(), "seconds": 0.5 }),
        )
        .unwrap();

    // One sweep over both channels...
    let sweep = session
        .dispatch(
            "run_analysis",
            json!({ "tool": "levels", "channels": [0, 1], "includeData": true }),
        )
        .unwrap();
    let entries = sweep["channels"].as_array().unwrap();

    // ...must match two standalone runs, one per channel, bit for bit. Parallelising the
    // sweep must not change a single analyzer number.
    for channel in [0usize, 1] {
        let single = session
            .dispatch(
                "run_analysis",
                json!({
                    "tool": "levels",
                    "params": { "channel": channel },
                    "includeData": true,
                    "transient": true,
                }),
            )
            .unwrap();
        assert_eq!(
            entries[channel]["result"], single["result"],
            "channel {channel}: the sweep must match a standalone run"
        );
        assert_eq!(entries[channel]["summary"], single["summary"]);
    }
}

#[test]
fn a_channels_sweep_keeps_the_requested_order() {
    let mut session = HeadlessSession::default();
    session
        .dispatch(
            "render_synth",
            json!({ "graph": sine_graph_value(), "seconds": 0.25 }),
        )
        .unwrap();

    // A non-ascending request still answers in the order the caller asked, so `entry[i]`
    // is always `channels[i]` regardless of which worker finished first.
    let out = session
        .dispatch(
            "run_analysis",
            json!({ "tool": "levels", "channels": [1, 0], "summaryOnly": true }),
        )
        .unwrap();
    let entries = out["channels"].as_array().unwrap();
    assert_eq!(entries[0]["channel"], 1);
    assert_eq!(entries[1]["channel"], 0);
}

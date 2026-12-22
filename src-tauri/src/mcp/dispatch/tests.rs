//! Unit tests for the headless dispatch table (split out of the module).

use serde_json::{json, Value};

use crate::audio::analysis::WindowKind;

use super::HeadlessSession;

mod analysis;
mod analysis_graph;
mod audio_export;
mod cache;
mod channels;
mod compare;
mod dot;
mod export;
mod modulation;
mod project;
mod shaping;
mod shaping_poi;
mod suggest;
mod validation;

#[test]
fn ui_only_tools_require_the_app() {
    let mut session = HeadlessSession::default();
    for tool in [
        "set_synth_graph",
        "preview",
        "stop_preview",
        "set_output_gain",
        "start_capture",
        "stop_capture",
        "open_project_window",
        "list_projects",
        "set_theme",
        "import_theme",
        "export_theme",
        "list_annotations",
        "get_annotation",
        "create_annotation",
        "update_annotation",
        "delete_annotation",
        "set_selected_annotation",
    ] {
        let err = session.dispatch(tool, json!({})).unwrap_err();
        assert!(err.contains("requires the app"), "{tool}: {err}");
    }
}

/// A filter graph: `input -> gain(0.5) -> output`.
fn gain_filter_value() -> Value {
    json!({
        "nodes": [
            { "id": "in", "kind": "input", "params": [] },
            { "id": "g", "kind": "gain", "params": [0.5] },
            { "id": "out", "kind": "output", "params": [] },
        ],
        "edges": [
            { "from": "in", "from_port": 0, "to": "g", "to_port": 0 },
            { "from": "g", "from_port": 0, "to": "out", "to_port": 0 },
        ],
    })
}

#[test]
fn set_filter_graph_installs_and_clears_a_filter() {
    let mut session = HeadlessSession::default();

    // A filter with a global input compiles and is reported as enabled.
    let gain = gain_filter_value();
    let installed = session
        .dispatch(
            "set_filter_graph",
            json!({ "graph": gain, "enabled": true }),
        )
        .unwrap();
    assert_eq!(installed["filter"]["enabled"], true);
    assert_eq!(
        session.dispatch("get_state", json!({})).unwrap()["filter"]["enabled"],
        true
    );

    // `enabled: false` (or a null graph) bypasses it.
    session
        .dispatch("set_filter_graph", json!({ "enabled": false }))
        .unwrap();
    assert_eq!(
        session.dispatch("get_state", json!({})).unwrap()["filter"]["enabled"],
        false
    );
}

#[test]
fn set_filter_graph_rejects_a_graph_without_an_input() {
    let mut session = HeadlessSession::default();
    // A synth-style graph (no `input` anchor) is not a valid filter.
    let err = session
        .dispatch(
            "set_filter_graph",
            json!({
                "graph": {
                    "nodes": [
                        { "id": "osc", "kind": "sine", "params": [440.0] },
                        { "id": "out", "kind": "output", "params": [] },
                    ],
                    "edges": [
                        { "from": "osc", "from_port": 0, "to": "out", "to_port": 0 },
                    ],
                },
            }),
        )
        .unwrap_err();
    assert!(!err.is_empty());
}

#[test]
fn get_state_reports_headless() {
    let mut session = HeadlessSession::default();
    let state = session.dispatch("get_state", json!({})).unwrap();
    assert_eq!(state["headless"], true);
    assert!(state["source"].is_null());
    assert_eq!(state["params"]["fftSize"], 2048);
    assert_eq!(state["savedComparisons"], json!([]));
}

#[test]
fn open_and_close_tool_track_the_projects_tabs() {
    let mut session = HeadlessSession::default();

    let opened = session
        .dispatch("open_tool", json!({ "tool": "spectrum" }))
        .unwrap();
    assert_eq!(opened["openTools"], json!(["spectrum"]));
    // Opening the same tab again is a focus, not a duplicate.
    session
        .dispatch("open_tool", json!({ "tool": "spectrum" }))
        .unwrap();
    session
        .dispatch("open_tool", json!({ "tool": "waveform" }))
        .unwrap();
    assert_eq!(
        session.dispatch("get_state", json!({})).unwrap()["openTools"],
        json!(["spectrum", "waveform"])
    );

    let closed = session
        .dispatch("close_tool", json!({ "tool": "spectrum" }))
        .unwrap();
    assert_eq!(closed["openTools"], json!(["waveform"]));

    let err = session
        .dispatch("open_tool", json!({ "tool": "nope" }))
        .unwrap_err();
    assert!(err.contains("unknown tool"), "{err}");
}

#[test]
fn set_tool_options_accepts_aliases_and_rejects_unknown_keys() {
    let mut session = HeadlessSession::default();
    session
        .dispatch(
            "set_tool_options",
            json!({
                "tool": "pitchYin",
                "options": { "min_f0_hz": 50, "maxF0Hz": 4000 },
            }),
        )
        .expect("aliases are accepted");
    let state = session.dispatch("get_state", json!({})).unwrap();
    assert_eq!(state["toolOptions"]["pitchYin"]["minF0Hz"], 50.0);
    assert_eq!(state["toolOptions"]["pitchYin"]["maxF0Hz"], 4000.0);

    let error = session
        .dispatch(
            "set_tool_options",
            json!({ "tool": "pitchYin", "options": { "nope": 1 } }),
        )
        .unwrap_err();
    assert!(error.contains("unknown option"), "{error}");

    let error = session
        .dispatch(
            "set_tool_options",
            json!({ "tool": "pitchYin", "options": { "minF0Hz": "low" } }),
        )
        .unwrap_err();
    assert!(error.contains("must be a number"), "{error}");
}

#[test]
fn every_catalog_option_is_settable() {
    // `get_analyzer` / `list_analyzers` document each tool's option keys, so every one
    // of them must be accepted by `set_tool_options` — otherwise a documented knob is
    // unreachable from MCP and the CLI.
    let mut session = HeadlessSession::default();
    for entry in crate::audio::analyzers::list() {
        let id = entry["id"].as_str().expect("a catalog id");
        let options = entry["options"].as_object().cloned().unwrap_or_default();
        session
            .dispatch(
                "set_tool_options",
                json!({ "tool": id, "options": options }),
            )
            .unwrap_or_else(|error| panic!("{id}: {error}"));
    }
}

#[test]
fn run_analysis_without_a_source_fails() {
    let mut session = HeadlessSession::default();
    let err = session
        .dispatch("run_analysis", json!({ "tool": "spectrum" }))
        .unwrap_err();
    assert!(err.contains("no audio source"), "{err}");
}

#[test]
fn shared_params_merge_partially() {
    let mut session = HeadlessSession::default();
    session
        .dispatch(
            "set_shared_params",
            json!({ "params": { "fftSize": 4096, "windowFn": "blackman" } }),
        )
        .unwrap();
    assert_eq!(session.params.fft_size, 4096);
    assert_eq!(session.params.hop, 0.25); // untouched
    assert!(matches!(session.params.window_fn, WindowKind::Blackman));
}

/// A synth graph that renders a 440 Hz sine (`sine -> output`).
fn sine_graph_value() -> Value {
    json!({
        "nodes": [
            { "id": "osc", "kind": "sine", "params": [440.0] },
            { "id": "out", "kind": "output", "params": [] },
        ],
        "edges": [ { "from": "osc", "from_port": 0, "to": "out", "to_port": 0 } ],
    })
}

/// A session holding one second of the 440 Hz sine as its source.
fn synth_session() -> HeadlessSession {
    let mut session = HeadlessSession::default();
    session
        .dispatch(
            "render_synth",
            json!({ "graph": sine_graph_value(), "seconds": 1.0 }),
        )
        .unwrap();
    session
}

/// Assert that `maxPoints: 8` with `includeData: true` decimates a spectrum's `magDb`
/// to at most 8 bins (the well-scoped contract the max-points tests pin).
fn assert_spectrum_max_points_decimates(session: &mut HeadlessSession) {
    let full = session
        .dispatch(
            "run_analysis",
            json!({ "tool": "spectrum", "includeData": true, "maxPoints": 8 }),
        )
        .unwrap();
    assert!(full["result"]["magDb"]
        .as_array()
        .is_some_and(|values| !values.is_empty() && values.len() <= 8));
}

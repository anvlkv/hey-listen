//! The shared analysis-graph response envelope (M48.E): the shape the app-side
//! `run_analysis_graph` command and the headless MCP `run_analysis_graph` both return.

use serde_json::json;

use super::tests::{spectrum_chart_spec, state_with_sine};
use super::{response_envelope_for_state, run, AnalysisGraphSpec};

#[test]
fn the_envelope_shapes_nodes_rhai_and_visualizers() {
    let state = state_with_sine(0.25);
    let spec = spectrum_chart_spec();
    let output = run(&spec, &state).expect("graph runs");
    let envelope = response_envelope_for_state(&spec, &output, &state);

    assert_eq!(envelope["graph"], "analysis");
    assert!(envelope["window"]["start"].is_number());
    assert!(envelope["window"]["end"].is_number());
    assert!(envelope["params"].is_object());

    let node = &envelope["nodes"]["spectrum"];
    assert_eq!(node["kind"], "spectrum");
    assert_eq!(node["edgeType"]["family"], "spectrum");
    assert!(node["summary"]["text"].is_string());
    assert!(node["result"]["magDb"]
        .as_array()
        .is_some_and(|values| !values.is_empty() && values.len() <= 16));

    let chart = &envelope["visualizers"]["chart"];
    assert_eq!(chart["kind"], "spectrum");
    assert_eq!(chart["edgeType"]["family"], "spectrum");
    assert_eq!(chart["value"], node["result"]);

    assert!(envelope["rhai"]
        .as_object()
        .is_some_and(|map| map.is_empty()));
}

#[test]
fn a_compute_only_graph_has_no_visualizer() {
    let state = state_with_sine(0.1);
    let spec: AnalysisGraphSpec = serde_json::from_value(json!({
        "nodes": [{ "id": "levels", "kind": "levels", "params": {} }],
        "edges": []
    }))
    .expect("valid graph");
    let output = run(&spec, &state).expect("graph runs");
    let envelope = response_envelope_for_state(&spec, &output, &state);

    assert_eq!(envelope["nodes"]["levels"]["kind"], "levels");
    assert!(envelope["visualizers"]
        .as_object()
        .is_some_and(|map| map.is_empty()));
}

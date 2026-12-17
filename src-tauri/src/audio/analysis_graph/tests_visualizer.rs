//! Visualizer-sink analysis-graph tests (M48.D): the end-to-end spectrum -> sink run,
//! the family typecheck error, terminal-input enforcement and the axis-mapping params.

use serde_json::json;

use crate::audio::analyzers::Family;

use super::tests::{spectrum_chart_spec, state_with_sine};
use super::{run, AnalysisGraphError, AnalysisGraphSpec, Axis, EdgeType, VisualizerKind};

#[test]
fn a_spectrum_feeds_a_visualizer_sink() {
    let state = state_with_sine(0.25);
    let spec = spectrum_chart_spec();

    let output = run(&spec, &state).expect("graph runs");
    let chart = &output.visualizers["chart"];
    assert_eq!(chart.kind, VisualizerKind::Spectrum);
    assert_eq!(
        chart.edge_type,
        EdgeType {
            family: Family::Spectrum,
            axis: Axis::Frequency,
        }
    );
    assert_eq!(
        &chart.value,
        output.nodes["spectrum"]
            .shaped
            .as_ref()
            .expect("includeData shapes the spectrum")
    );
}

#[test]
fn a_chart_sink_gets_the_full_result_without_include_data() {
    let state = state_with_sine(0.25);
    let spec: AnalysisGraphSpec = serde_json::from_value(json!({
        "nodes": [
            { "id": "spectrum", "kind": "spectrum", "params": { "fftSize": 1024 } },
            { "id": "chart", "kind": "viz:spectrum", "params": {} }
        ],
        "edges": [
            { "from": "spectrum", "fromPort": 0, "to": "chart", "toPort": 0 }
        ]
    }))
    .expect("valid spec shape");

    let output = run(&spec, &state).expect("graph runs");
    let chart = &output.visualizers["chart"];
    // The analyzer node's own shaping is compact (no arrays), but the chart needs them.
    let shaped = output.nodes["spectrum"]
        .shaped
        .as_ref()
        .expect("a compact shape is still returned to other consumers");
    assert!(shaped.get("freqs").and_then(|v| v.as_array()).is_none());
    assert!(chart
        .value
        .get("freqs")
        .and_then(|v| v.as_array())
        .is_some_and(|values| values.len() > 2));
    assert!(chart
        .value
        .get("magDb")
        .and_then(|v| v.as_array())
        .is_some_and(|values| values.len() > 2));
}

#[test]
fn a_visualizer_family_mismatch_is_rejected() {
    let state = state_with_sine(0.1);
    let spec: AnalysisGraphSpec = serde_json::from_value(json!({
        "nodes": [
            { "id": "spectrum", "kind": "spectrum", "params": {} },
            { "id": "readout", "kind": "viz:scalar", "params": {} }
        ],
        "edges": [
            { "from": "spectrum", "fromPort": 0, "to": "readout", "toPort": 0 }
        ]
    }))
    .expect("valid spec shape");

    let error = run(&spec, &state).expect_err("a family mismatch must fail");
    assert!(
        matches!(error, AnalysisGraphError::TypeMismatch(_)),
        "{error:?}"
    );
}

#[test]
fn a_visualizer_requires_exactly_one_terminal_input() {
    let state = state_with_sine(0.1);
    let unconnected: AnalysisGraphSpec = serde_json::from_value(json!({
        "nodes": [{ "id": "chart", "kind": "viz:spectrum", "params": {} }],
        "edges": []
    }))
    .expect("valid spec shape");
    let error = run(&unconnected, &state).expect_err("a sink needs an input");
    assert!(matches!(error, AnalysisGraphError::BadEdge(_)), "{error:?}");
}

#[test]
fn a_visualizer_axis_mapping_param_is_string_or_null() {
    let state = state_with_sine(0.1);
    let ok: AnalysisGraphSpec = serde_json::from_value(json!({
        "nodes": [
            { "id": "spectrum", "kind": "spectrum", "params": {} },
            {
                "id": "chart",
                "kind": "viz:spectrum",
                "params": { "xField": null, "yField": "magDb", "colorField": null }
            }
        ],
        "edges": [
            { "from": "spectrum", "fromPort": 0, "to": "chart", "toPort": 0 }
        ]
    }))
    .expect("valid spec shape");
    run(&ok, &state).expect("string-or-null mapping params are valid");

    let bad: AnalysisGraphSpec = serde_json::from_value(json!({
        "nodes": [
            { "id": "spectrum", "kind": "spectrum", "params": {} },
            { "id": "chart", "kind": "viz:spectrum", "params": { "xField": 3 } }
        ],
        "edges": [
            { "from": "spectrum", "fromPort": 0, "to": "chart", "toPort": 0 }
        ]
    }))
    .expect("valid spec shape");
    let error = run(&bad, &state).expect_err("a numeric field name must fail");
    assert!(
        matches!(error, AnalysisGraphError::BadParamValue(_)),
        "{error:?}"
    );
}

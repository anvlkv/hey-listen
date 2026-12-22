//! Analysis-graph compute tests (M48.B.4): a two-analyzer run, the project-window
//! default, and the spec validation errors.

use serde_json::{json, Map, Value};

use crate::audio::analysis::AnalysisResult;
use crate::audio::analyzers::{AnalyzerId, Family};
use crate::state::{SourceData, WindowState};

use super::{run, AnalysisGraphError, AnalysisGraphSpec, AnalysisNode, Axis, EdgeType};

const RATE: u32 = 48_000;

/// A project state holding a mono 440 Hz sine over `seconds`.
pub(super) fn state_with_sine(seconds: f64) -> WindowState {
    let frames = (seconds * f64::from(RATE)) as usize;
    let samples = (0..frames)
        .map(|frame| {
            let time = frame as f32 / RATE as f32;
            0.5 * (std::f32::consts::TAU * 440.0 * time).sin()
        })
        .collect();
    let state = WindowState::default();
    state.audio.set_source(Some(SourceData {
        samples,
        sample_rate: RATE,
        channels: 1,
    }));
    state
}

/// The `spectrum → viz:spectrum` graph shared by the envelope and visualizer tests.
pub(super) fn spectrum_chart_spec() -> AnalysisGraphSpec {
    serde_json::from_value(json!({
        "nodes": [
            {
                "id": "spectrum",
                "kind": "spectrum",
                "params": { "fftSize": 1024, "includeData": true, "maxPoints": 16 }
            },
            { "id": "chart", "kind": "viz:spectrum", "params": {} }
        ],
        "edges": [
            { "from": "spectrum", "fromPort": 0, "to": "chart", "toPort": 0 }
        ]
    }))
    .expect("valid analysis graph spec")
}

fn node(id: &str, kind: &str, params: Map<String, Value>) -> AnalysisNode {
    AnalysisNode {
        id: id.to_string(),
        kind: kind.to_string(),
        params,
    }
}

#[test]
fn a_two_analyzer_graph_runs_both_nodes() {
    let state = state_with_sine(0.25);
    let spec: AnalysisGraphSpec = serde_json::from_value(json!({
        "nodes": [
            { "id": "levels", "kind": "levels", "params": {} },
            {
                "id": "spectrum",
                "kind": "spectrum",
                "params": { "fftSize": 1024, "includeData": true, "maxPoints": 16 }
            }
        ],
        "edges": []
    }))
    .expect("valid analysis graph spec");
    let output = run(&spec, &state).expect("graph runs");
    assert_eq!(output.nodes.len(), 2);

    let levels = &output.nodes["levels"];
    assert_eq!(
        levels.edge_type,
        EdgeType {
            family: Family::Scalar,
            axis: Axis::Scalar,
        }
    );
    assert!(matches!(levels.result, AnalysisResult::Levels(_)));
    assert_eq!(levels.summary.tool, AnalyzerId::Levels);

    let spectrum = &output.nodes["spectrum"];
    assert_eq!(
        spectrum.edge_type,
        EdgeType {
            family: Family::Spectrum,
            axis: Axis::Frequency,
        }
    );
    let AnalysisResult::Spectrum(result) = &spectrum.result else {
        panic!("spectrum node should return a spectrum result");
    };
    assert_eq!(result.fft_size, 1024);
    let shaped = spectrum
        .shaped
        .as_ref()
        .expect("includeData shapes the full result");
    assert!(shaped["magDb"]
        .as_array()
        .is_some_and(|values| !values.is_empty() && values.len() <= 16));
}

#[test]
fn null_default_params_do_not_reject_a_node() {
    // The frontend sends every default param, so a null `maxPoints` / `includeData`
    // must mean "not set", not "reject for missing `includeData`".
    let state = state_with_sine(0.25);
    let spec = AnalysisGraphSpec {
        nodes: vec![node(
            "spectrum",
            "spectrum",
            serde_json::from_value(json!({
                "maxPoints": null,
                "maxPointsMode": "poi",
                "includeData": false
            }))
            .expect("params"),
        )],
        edges: Vec::new(),
    };
    let output = run(&spec, &state).expect("null defaults do not reject a node");
    assert!(output.nodes.contains_key("spectrum"));
}

#[test]
fn a_node_uses_the_projects_ui_window() {
    let state = state_with_sine(1.0);
    let _ = state.set_ui(
        "timeline",
        json!({ "windowStart": 0.25, "windowEnd": 0.5, "viewStart": 0.0, "viewEnd": 1.0 }),
    );
    let spec = AnalysisGraphSpec {
        nodes: vec![node("levels", "levels", Map::new())],
        edges: Vec::new(),
    };
    let output = run(&spec, &state).expect("runs over the project window");
    let AnalysisResult::Levels(levels) = &output.nodes["levels"].result else {
        panic!("expected a levels result");
    };
    assert!(
        (levels.duration - 0.25).abs() < 0.01,
        "duration {}",
        levels.duration
    );
}

#[test]
fn an_unknown_kind_is_rejected() {
    let state = state_with_sine(0.1);
    let spec = AnalysisGraphSpec {
        nodes: vec![node("n", "nope", Map::new())],
        edges: Vec::new(),
    };
    let error = run(&spec, &state).expect_err("unknown kind must fail");
    assert!(matches!(error, AnalysisGraphError::UnknownKind(kind) if kind == "nope"));
}

#[test]
fn an_unknown_param_is_rejected() {
    let state = state_with_sine(0.1);
    let mut params = Map::new();
    params.insert("bogus".to_string(), Value::from(1));
    let spec = AnalysisGraphSpec {
        nodes: vec![node("levels", "levels", params)],
        edges: Vec::new(),
    };
    let error = run(&spec, &state).expect_err("unknown param must fail");
    assert!(matches!(error, AnalysisGraphError::UnknownParam(_)));
}

#[test]
fn an_out_of_range_param_is_rejected() {
    let state = state_with_sine(0.1);
    let mut params = Map::new();
    params.insert("fftSize".to_string(), Value::from(8));
    let spec = AnalysisGraphSpec {
        nodes: vec![node("spectrum", "spectrum", params)],
        edges: Vec::new(),
    };
    let error = run(&spec, &state).expect_err("out-of-range fftSize must fail");
    assert!(matches!(error, AnalysisGraphError::ParamOutOfRange(_)));
}

#[test]
fn edge_cycles_are_rejected() {
    let state = state_with_sine(0.1);
    let spec: AnalysisGraphSpec = serde_json::from_value(json!({
        "nodes": [
            { "id": "a", "kind": "levels", "params": {} },
            { "id": "b", "kind": "levels", "params": {} }
        ],
        "edges": [
            { "from": "a", "fromPort": 0, "to": "b", "toPort": 0 },
            { "from": "b", "fromPort": 0, "to": "a", "toPort": 0 }
        ]
    }))
    .expect("valid spec shape");
    let error = run(&spec, &state).expect_err("a cycle must fail");
    assert!(matches!(error, AnalysisGraphError::Cycle));
}

/// Build a `rhai` node with the instance-declared `script` / `inputs` / `outputs` params.
fn rhai_node(id: &str, script: &str, inputs: &[&str], outputs: Value) -> AnalysisNode {
    let params = json!({ "script": script, "inputs": inputs, "outputs": outputs });
    node(
        id,
        "rhai",
        params.as_object().expect("params object").clone(),
    )
}

pub(super) fn scalar_outputs() -> Value {
    json!({ "out": { "family": "scalar", "axis": "scalar" } })
}

#[test]
fn the_rhai_sandbox_blocks_host_access() {
    let state = state_with_sine(0.1);

    let import = AnalysisGraphSpec {
        nodes: vec![rhai_node(
            "r",
            "import \"os\" as os;\nfn main() { 1.0 }",
            &[],
            scalar_outputs(),
        )],
        edges: Vec::new(),
    };
    let error = run(&import, &state).expect_err("import must be rejected");
    assert!(matches!(error, AnalysisGraphError::Rhai(_)), "{error:?}");

    let host = AnalysisGraphSpec {
        nodes: vec![rhai_node(
            "r",
            "fn main() { read_file(\"/etc/passwd\") }",
            &[],
            scalar_outputs(),
        )],
        edges: Vec::new(),
    };
    let error = run(&host, &state).expect_err("host functions are not registered");
    assert!(matches!(error, AnalysisGraphError::Rhai(_)), "{error:?}");

    // `print` is redirected to a no-op: the script still returns its value to the host.
    let silent_print = AnalysisGraphSpec {
        nodes: vec![rhai_node(
            "r",
            "fn main() { print(\"hello\"); 1.0 }",
            &[],
            scalar_outputs(),
        )],
        edges: Vec::new(),
    };
    let output = run(&silent_print, &state).expect("print is a no-op");
    assert_eq!(output.rhai["r"].ports[0].value, json!(1.0));
}

#[test]
fn the_rhai_signature_must_match_the_declared_ports() {
    let state = state_with_sine(0.1);

    let arity = AnalysisGraphSpec {
        nodes: vec![rhai_node(
            "r",
            "fn main(a) { 1.0 }",
            &["x", "y"],
            scalar_outputs(),
        )],
        edges: Vec::new(),
    };
    let error = run(&arity, &state).expect_err("arity mismatch must fail");
    assert!(matches!(error, AnalysisGraphError::Rhai(_)), "{error:?}");

    let family = AnalysisGraphSpec {
        nodes: vec![rhai_node(
            "r",
            "fn main() { \"not a number\" }",
            &[],
            scalar_outputs(),
        )],
        edges: Vec::new(),
    };
    let error = run(&family, &state).expect_err("family mismatch must fail");
    assert!(
        matches!(error, AnalysisGraphError::RhaiOutput(_)),
        "{error:?}"
    );
}

#[test]
fn a_runaway_rhai_script_terminates() {
    let state = state_with_sine(0.1);
    let spec = AnalysisGraphSpec {
        nodes: vec![rhai_node(
            "r",
            "fn main() { let i = 0; while true { i += 1; } i }",
            &[],
            scalar_outputs(),
        )],
        edges: Vec::new(),
    };
    let error = run(&spec, &state).expect_err("a runaway script must be stopped");
    assert!(matches!(error, AnalysisGraphError::Rhai(_)), "{error:?}");
}

#[test]
fn a_spectrum_flows_through_rhai_to_a_scalar() {
    let state = state_with_sine(0.25);
    let spec: AnalysisGraphSpec = serde_json::from_value(json!({
        "nodes": [
            {
                "id": "spectrum",
                "kind": "spectrum",
                "params": { "fftSize": 1024, "includeData": true, "maxPoints": 32 }
            },
            {
                "id": "total",
                "kind": "rhai",
                "params": {
                    "script": "fn sum(spec) { let total = 0.0; for value in spec.magDb { total += value; } total }",
                    "inputs": ["spec"],
                    "outputs": { "total": { "family": "scalar", "axis": "scalar" } }
                }
            }
        ],
        "edges": [
            { "from": "spectrum", "fromPort": 0, "to": "total", "toPort": 0 }
        ]
    }))
    .expect("valid graph");

    let output = run(&spec, &state).expect("graph runs");
    let expected: f64 = output.nodes["spectrum"]
        .shaped
        .as_ref()
        .expect("shaped spectrum")["magDb"]
        .as_array()
        .expect("magDb array")
        .iter()
        .filter_map(Value::as_f64)
        .sum();
    let rhai = &output.rhai["total"];
    assert_eq!(rhai.ports.len(), 1);
    assert_eq!(rhai.ports[0].name, "total");
    assert_eq!(
        rhai.ports[0].edge_type,
        EdgeType {
            family: Family::Scalar,
            axis: Axis::Scalar,
        }
    );
    let got = rhai.ports[0].value.as_f64().expect("a number");
    assert!(
        (got - expected).abs() < 1e-6,
        "got {got}, expected {expected}"
    );
}

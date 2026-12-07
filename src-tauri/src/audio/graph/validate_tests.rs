//! Tests for the compile-time input guards and reachability warnings (M45.A).

use super::tests::{edge, edge_to, node};
use super::*;

fn assert_unconnected(spec: &GraphSpec, inputs: usize, expected_port: &str) {
    match build(spec, inputs, 48_000).map(|_| ()) {
        Err(GraphError::UnconnectedInput { port, .. }) => {
            assert_eq!(port, expected_port, "wrong unconnected port");
        }
        other => panic!("expected UnconnectedInput({expected_port}), got {other:?}"),
    }
}

#[test]
fn an_unwired_cut_is_rejected() {
    // `lowpass_cv` needs audio and cutoff; only audio is wired.
    let spec = GraphSpec {
        nodes: vec![
            node("in", "input", &[]),
            node("lp", "lowpass_cv", &[]),
            node("out", "output", &[]),
        ],
        edges: vec![edge_to("in", 0, "lp", 0), edge("lp", "out")],
    };
    assert_unconnected(&spec, 1, "cut");
}

#[test]
fn a_wired_cv_filter_defaults_its_q() {
    // Audio and cutoff wired, Q left open: the compiler inserts a default Q, so the
    // graph still passes DC instead of going silent.
    let spec = GraphSpec {
        nodes: vec![
            node("in", "input", &[]),
            node("cut", "dc", &[1_000.0]),
            node("lp", "lowpass_cv", &[]),
            node("out", "output", &[]),
        ],
        edges: vec![
            edge_to("in", 0, "lp", 0),
            edge_to("cut", 0, "lp", 1),
            edge("lp", "out"),
        ],
    };
    let out = apply_mono(&spec, &vec![1.0f32; 4_000], 48_000).expect("build");
    let last = out[out.len() - 1];
    assert!((last - 1.0).abs() < 0.05, "dc = {last}");
}

#[test]
fn multiply_needs_its_second_operand() {
    let two_inputs = GraphSpec {
        nodes: vec![
            node("a", "dc", &[2.0]),
            node("b", "dc", &[3.0]),
            node("m", "multiply", &[]),
            node("out", "output", &[]),
        ],
        edges: vec![
            edge_to("a", 0, "m", 0),
            edge_to("b", 0, "m", 1),
            edge("m", "out"),
        ],
    };
    let out = render_mono(&two_inputs, 0.001, 48_000).expect("wired multiply builds");
    assert!((out[out.len() - 1] - 6.0).abs() < 1e-4);

    let one_input = GraphSpec {
        nodes: vec![
            node("a", "dc", &[2.0]),
            node("m", "multiply", &[]),
            node("out", "output", &[]),
        ],
        edges: vec![edge_to("a", 0, "m", 0), edge("m", "out")],
    };
    assert_unconnected(&one_input, 0, "B");
}

#[test]
fn warnings_report_a_silent_output_and_a_dangling_node() {
    let spec = GraphSpec {
        nodes: vec![
            node("in", "input", &[]),
            node("dangling", "gain", &[1.0]),
            node("out", "output", &[]),
        ],
        edges: vec![],
    };
    let warnings = warnings(&spec);
    assert!(
        warnings
            .iter()
            .any(|warning| warning.contains("output 'out' has no input")),
        "missing silent-output warning: {warnings:?}"
    );
    assert!(
        warnings
            .iter()
            .any(|warning| warning.contains("node 'dangling' is not connected")),
        "missing dangling-node warning: {warnings:?}"
    );
}

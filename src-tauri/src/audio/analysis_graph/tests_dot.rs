//! Analysis-graph DOT interchange tests (M48.E): round-trip identity for a
//! two-analyzer graph, an analyzer → Rhai → visualizer graph with a multi-line
//! script, and a `noteMetrics` multi-port record; plus the legacy JSON boundary.

use serde_json::{json, Value};

use crate::audio::graph::GraphEdge;

use super::dot;
use super::{AnalysisGraphSpec, AnalysisNode};

fn node(id: &str, kind: &str, params: Value) -> AnalysisNode {
    AnalysisNode {
        id: id.to_string(),
        kind: kind.to_string(),
        params: serde_json::from_value(params).expect("params object"),
    }
}

fn edge(from: &str, from_port: usize, to: &str, to_port: usize) -> GraphEdge {
    GraphEdge {
        from: from.to_string(),
        from_port,
        to: to.to_string(),
        to_port,
    }
}

#[test]
fn a_two_analyzer_graph_round_trips_through_dot() {
    let spec = AnalysisGraphSpec {
        nodes: vec![
            node("levels", "levels", json!({})),
            node(
                "spectrum",
                "spectrum",
                json!({
                    "fftSize": 1024,
                    "hop": 0.5,
                    "windowFn": "hann",
                    "randomizedOverlap": true,
                    "channel": 1,
                    "start": null,
                    "includeData": true,
                    "maxPoints": 16,
                    "axis": "compact"
                }),
            ),
        ],
        edges: Vec::new(),
    };
    let text = dot::emit(&spec).expect("emit");
    assert!(text.contains("kind=\"spectrum\""), "{text}");
    assert!(text.contains("fftSize=1024"), "{text}");
    assert!(text.contains("windowFn=\"hann\""), "{text}");
    assert!(text.contains("start=null"), "{text}");

    let parsed = dot::parse(&text).expect("parse");
    assert_eq!(parsed, spec);
    assert_eq!(dot::emit(&parsed).expect("re-emit"), text);
}

#[test]
fn an_analyzer_rhai_visualizer_graph_round_trips_through_dot() {
    // A multi-line script with quotes and a trailing backslash: the DOT literal
    // carries `\n`, `\"` and `\u005c` escapes, and must parse back byte-identically.
    let script = "fn stats(spec) {\n    let note = \"a\\b\";\n    spec // trailing \\";
    let spec = AnalysisGraphSpec {
        nodes: vec![
            node(
                "spectrum",
                "spectrum",
                json!({ "fftSize": 1024, "includeData": true, "maxPoints": 16 }),
            ),
            node(
                "stats",
                "rhai",
                json!({
                    "script": script,
                    "inputs": ["spec"],
                    "outputs": {
                        "peak": { "family": "scalar", "axis": "scalar" },
                        "total": { "family": "scalar", "axis": "scalar" }
                    }
                }),
            ),
            node(
                "chart",
                "viz:scalar",
                json!({ "xField": null, "yField": "value" }),
            ),
        ],
        edges: vec![
            edge("spectrum", 0, "stats", 0),
            edge("stats", 1, "chart", 0),
        ],
    };
    let text = dot::emit(&spec).expect("emit");
    assert!(
        text.contains("label=\"<spec> spec | <peak> peak | <total> total\""),
        "{text}"
    );
    assert!(text.contains("stats:total -> chart;"), "{text}");
    assert!(
        text.contains("\\n"),
        "script newlines must be escaped: {text}"
    );
    assert!(
        text.contains("\\u005c"),
        "the script backslash must be escaped without fusing to the quote: {text}"
    );

    let parsed = dot::parse(&text).expect("parse");
    assert_eq!(parsed, spec);
    assert_eq!(parsed.nodes[1].params["script"], json!(script));
    assert_eq!(dot::emit(&parsed).expect("re-emit"), text);
}

#[test]
fn a_note_metrics_multi_port_graph_round_trips_through_dot() {
    let spec = AnalysisGraphSpec {
        nodes: vec![
            node("nm", "noteMetrics", json!({})),
            node("chart", "viz:notes", json!({})),
            node("chart2", "viz:notes", json!({})),
        ],
        edges: vec![edge("nm", 0, "chart", 0), edge("nm", 2, "chart2", 0)],
    };
    let text = dot::emit(&spec).expect("emit");
    assert!(
        text.contains("label=\"<notes> notes | <gaps> gaps | <syllables> syllables\""),
        "{text}"
    );
    // `notes` and `syllables` begin with a compass letter, so they are quoted.
    assert!(text.contains("nm:\"notes\" -> chart;"), "{text}");
    assert!(text.contains("nm:\"syllables\" -> chart2;"), "{text}");

    let parsed = dot::parse(&text).expect("parse");
    assert_eq!(parsed, spec);
    assert_eq!(parsed.edges[0].from_port, 0);
    assert_eq!(parsed.edges[1].from_port, 2);
    assert_eq!(dot::emit(&parsed).expect("re-emit"), text);
}

#[test]
fn a_labelled_sink_and_a_script_file_round_trip_through_dot() {
    // A visualizer sink's `label` is a catalog param (its display name), not a record
    // label; a Rhai node reading its source from `scriptFile` also round-trips.
    let spec = AnalysisGraphSpec {
        nodes: vec![
            node("levels", "levels", json!({})),
            node(
                "stats",
                "rhai",
                json!({
                    "scriptFile": "scripts/stats.rhai",
                    "inputs": ["levels"],
                    "outputs": { "out": { "family": "scalar", "axis": "scalar" } }
                }),
            ),
            node(
                "readout",
                "viz:scalar",
                json!({
                    "xField": null,
                    "yField": null,
                    "colorField": null,
                    "label": "Call summary"
                }),
            ),
        ],
        edges: vec![
            edge("levels", 0, "stats", 0),
            edge("stats", 0, "readout", 0),
        ],
    };
    let text = dot::emit(&spec).expect("emit");
    assert!(text.contains("scriptFile=\"scripts/stats.rhai\""), "{text}");
    assert!(text.contains("label=\"Call summary\""), "{text}");

    let parsed = dot::parse(&text).expect("parse");
    assert_eq!(parsed, spec);
    assert_eq!(
        parsed.nodes[1].params["scriptFile"],
        json!("scripts/stats.rhai")
    );
    assert_eq!(parsed.nodes[2].params["label"], json!("Call summary"));
    assert_eq!(dot::emit(&parsed).expect("re-emit"), text);
}

#[test]
fn legacy_json_and_dot_text_are_accepted() {
    let spec = AnalysisGraphSpec {
        nodes: vec![node("levels", "levels", json!({ "hop": 0.25 }))],
        edges: Vec::new(),
    };
    let json_text = serde_json::to_string(&spec).expect("json");
    assert_eq!(dot::parse_text(&json_text).expect("json text"), spec);

    let dot_text = dot::emit(&spec).expect("emit");
    assert_eq!(dot::parse_text(&dot_text).expect("dot text"), spec);
}

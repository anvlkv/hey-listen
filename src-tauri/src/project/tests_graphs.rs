//! Populated-graph save→close→load tests (M48.E.3).
//!
//! The section round-trip in `tests.rs` only covers an empty `graphs: {}`; this
//! pins that a graph with **nodes + edges** survives `write_project → read_project`
//! identically for all three kinds (filter, synth and analysis). Split out of
//! `tests.rs` to keep both files inside the source-size budget.

use std::io::Cursor;

use crate::audio::analysis_graph::{AnalysisGraphSpec, AnalysisNode};
use crate::audio::graph::{GraphEdge, GraphNode, GraphSpec};

use super::test_support::save_with;
use super::*;

fn edge(from: &str, from_port: usize, to: &str, to_port: usize) -> GraphEdge {
    GraphEdge {
        from: from.to_string(),
        from_port,
        to: to.to_string(),
        to_port,
    }
}

fn gnode(id: &str, kind: &str) -> GraphNode {
    GraphNode {
        id: id.to_string(),
        kind: kind.to_string(),
        params: Vec::new(),
        subgraph: None,
    }
}

#[test]
fn a_populated_graph_survives_save_and_load() {
    let filter = GraphSpec {
        nodes: vec![
            gnode("in", "input"),
            gnode("lp", "lowpass"),
            gnode("out", "output"),
        ],
        edges: vec![edge("in", 0, "lp", 0), edge("lp", 0, "out", 0)],
    };
    let synth = GraphSpec {
        nodes: vec![gnode("osc", "sine"), gnode("out", "output")],
        edges: vec![edge("osc", 0, "out", 0)],
    };
    let params: serde_json::Map<String, serde_json::Value> =
        serde_json::from_value(serde_json::json!({ "fftSize": 1024 })).expect("params");
    let analysis = AnalysisGraphSpec {
        nodes: vec![
            AnalysisNode {
                id: "spectrum".to_string(),
                kind: "spectrum".to_string(),
                params,
            },
            AnalysisNode {
                id: "chart".to_string(),
                kind: "viz:spectrum".to_string(),
                params: serde_json::Map::new(),
            },
        ],
        edges: vec![edge("spectrum", 0, "chart", 0)],
    };

    let mut save = save_with("graphs", None);
    save.layout = serde_json::json!({
        "graphs": {
            "filter": filter,
            "synth": synth,
            "analysis": analysis,
        }
    });
    let mut bytes = Cursor::new(Vec::new());
    write_project(&mut bytes, &save, 1).expect("write");
    let reread = read_project(&mut Cursor::new(bytes.into_inner())).expect("read");

    assert_eq!(
        reread.layout["graphs"]["filter"],
        serde_json::to_value(&filter).expect("filter json")
    );
    assert_eq!(
        reread.layout["graphs"]["synth"],
        serde_json::to_value(&synth).expect("synth json")
    );
    assert_eq!(
        reread.layout["graphs"]["analysis"],
        serde_json::to_value(&analysis).expect("analysis json")
    );
}

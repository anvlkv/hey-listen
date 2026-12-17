//! Export-sink analysis-graph tests (M48.J): a value written to JSON and CSV, and the
//! export node round-tripping through DOT.

use serde_json::json;

use super::tests::state_with_sine;
use super::{emit, parse, run, AnalysisGraphSpec};

fn export_spec(path: &str, format: &str) -> AnalysisGraphSpec {
    serde_json::from_value(json!({
        "nodes": [
            { "id": "levels", "kind": "levels", "params": {} },
            { "id": "out", "kind": "export", "params": { "path": path, "format": format } }
        ],
        "edges": [{ "from": "levels", "fromPort": 0, "to": "out", "toPort": 0 }]
    }))
    .expect("valid export spec shape")
}

#[test]
fn an_export_node_writes_its_input_to_a_file() {
    let state = state_with_sine(0.1);
    let dir = std::env::temp_dir().join(format!("hey-listen-export-{}", std::process::id()));
    let path = dir.join("levels.json");
    let path_text = path.to_string_lossy().into_owned();
    let spec = export_spec(&path_text, "json");

    let output = run(&spec, &state).expect("export runs");
    let export = &output.exports["out"];
    assert_eq!(export.path, path_text);
    assert!(export.bytes > 0, "bytes written");

    let written = std::fs::read_to_string(&path).expect("written file");
    assert!(written.contains("\"tool\""), "{written}");
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_csv_export_writes_a_header_and_rows() {
    let state = state_with_sine(0.1);
    let dir = std::env::temp_dir().join(format!("hey-listen-export-csv-{}", std::process::id()));
    let path = dir.join("levels.csv");
    let spec = export_spec(&path.to_string_lossy(), "csv");

    run(&spec, &state).expect("export runs");
    let written = std::fs::read_to_string(&path).expect("written csv");
    assert!(written.starts_with("key,value\n"), "{written}");
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn an_export_node_round_trips_through_dot() {
    let spec = export_spec("export.json", "json");
    let text = emit(&spec).expect("emit");
    let parsed = parse(&text).expect("parse");
    assert_eq!(parsed.nodes.len(), 2);
    let out = parsed
        .nodes
        .iter()
        .find(|node| node.id == "out")
        .expect("export node");
    assert_eq!(out.kind, "export");
    assert_eq!(out.params["path"], json!("export.json"));
    assert_eq!(out.params["format"], json!("json"));
}

#[test]
fn an_unconnected_export_node_is_rejected() {
    let state = state_with_sine(0.1);
    let spec: AnalysisGraphSpec = serde_json::from_value(json!({
        "nodes": [{ "id": "out", "kind": "export", "params": { "path": "x.json" } }],
        "edges": []
    }))
    .expect("shape");
    let error = run(&spec, &state).expect_err("needs an input");
    assert!(error.to_string().contains("export"), "{error}");
}

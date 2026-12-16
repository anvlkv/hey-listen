//! Analysis-graph MCP tools (M48.E.1 / M48.E.4): install + DOT round-trip, headless
//! compute, invalid-kind rejection, project save/open round-trip, and the analysis node
//! catalog behind `list_nodes`/`get_node`'s `graph: "analysis"` discriminator.

use serde_json::json;

use super::super::HeadlessSession;
use super::synth_session;

/// spectrum -> viz:spectrum (the E.4 compute-only shape with one sink).
const SPECTRUM_GRAPH: &str = r#"
digraph {
    node [shape=record];
    spectrum [kind="spectrum", fftSize=1024, includeData=true, maxPoints=16];
    chart [kind="viz:spectrum"];
    spectrum -> chart;
}
"#;

#[test]
fn set_analysis_graph_installs_and_reads_back_dot() {
    let mut session = HeadlessSession::default();
    let installed = session
        .dispatch("set_analysis_graph", json!({ "graph": SPECTRUM_GRAPH }))
        .unwrap();
    assert_eq!(installed["graph"], "analysis");
    assert_eq!(installed["installed"], true);

    let read = session
        .dispatch("get_graph", json!({ "graph": "analysis" }))
        .unwrap();
    assert_eq!(read["graph"], "analysis");
    let dot = read["dot"].as_str().expect("DOT");
    assert!(dot.contains("kind=\"spectrum\""), "{dot}");
    assert!(dot.contains("kind=\"viz:spectrum\""), "{dot}");
    assert_eq!(read["spec"]["nodes"].as_array().expect("nodes").len(), 2);

    // Clearing by `graph: null` leaves no DOT behind.
    let cleared = session
        .dispatch("set_analysis_graph", json!({ "graph": null }))
        .unwrap();
    assert_eq!(cleared["installed"], false);
    let empty = session
        .dispatch("get_graph", json!({ "graph": "analysis" }))
        .unwrap();
    assert!(empty["dot"].is_null());
}

#[test]
fn run_analysis_graph_computes_headless() {
    // A 440 Hz synth source, then an installed spectrum -> visualizer graph.
    let mut session = synth_session();
    session
        .dispatch("set_analysis_graph", json!({ "graph": SPECTRUM_GRAPH }))
        .unwrap();

    // Default is compact: the analyzer result is structurally compacted (a series becomes
    // stats, not a raw array) and the visualizer value is omitted — only `includeData`
    // returns the chart arrays, so a graph run never floods the caller with raw data.
    let output = session.dispatch("run_analysis_graph", json!({})).unwrap();
    assert_eq!(output["graph"], "analysis");

    let node = &output["nodes"]["spectrum"];
    assert_eq!(node["kind"], "spectrum");
    assert_eq!(node["edgeType"]["family"], "spectrum");
    assert!(node["summary"]["text"].is_string());
    assert!(
        node["result"]["magDb"].is_object(),
        "compact series is stats"
    );

    let chart = &output["visualizers"]["chart"];
    assert_eq!(chart["kind"], "spectrum");
    assert_eq!(chart["edgeType"]["family"], "spectrum");
    assert!(
        chart.get("value").is_none(),
        "compact omits the chart arrays"
    );

    // `includeData: true` returns raw arrays bounded by `maxPoints`, and the visualizer
    // carries the same full value.
    let full = session
        .dispatch(
            "run_analysis_graph",
            json!({ "includeData": true, "maxPoints": 16 }),
        )
        .unwrap();
    let node = &full["nodes"]["spectrum"];
    assert!(node["result"]["magDb"]
        .as_array()
        .is_some_and(|values| !values.is_empty() && values.len() <= 16));
    assert_eq!(full["visualizers"]["chart"]["value"], node["result"]);

    // A one-shot `graph` override works without installing it first, and a graph with
    // no visualizer is valid (compute-only).
    let compute_only = r#"digraph { levels [kind="levels"]; }"#;
    let one_shot = session
        .dispatch("run_analysis_graph", json!({ "graph": compute_only }))
        .unwrap();
    assert_eq!(one_shot["nodes"]["levels"]["kind"], "levels");
    assert!(one_shot["visualizers"]
        .as_object()
        .is_some_and(|v| v.is_empty()));
}

#[test]
fn an_invalid_analysis_graph_is_rejected() {
    let mut session = HeadlessSession::default();
    let bad = r#"digraph { n [kind="nope"]; }"#;

    // Rejected at install: no invalid graph is stored.
    let err = session
        .dispatch("set_analysis_graph", json!({ "graph": bad }))
        .unwrap_err();
    assert!(err.contains("unknown node kind"), "{err}");
    let read = session
        .dispatch("get_graph", json!({ "graph": "analysis" }))
        .unwrap();
    assert!(read["dot"].is_null());

    // And rejected when passed straight to run.
    let err = session
        .dispatch("run_analysis_graph", json!({ "graph": bad }))
        .unwrap_err();
    assert!(err.contains("unknown node kind"), "{err}");

    // A missing graph key is a usage error, not an accidental clear.
    let err = session
        .dispatch("set_analysis_graph", json!({}))
        .unwrap_err();
    assert!(err.contains("`graph` or `graphFile` is required"), "{err}");
}

#[test]
fn the_analysis_graph_survives_save_and_open() {
    let mut session = synth_session();
    session
        .dispatch("set_analysis_graph", json!({ "graph": SPECTRUM_GRAPH }))
        .unwrap();

    let path = std::env::temp_dir().join(format!(
        "heyl_mcp_analysis_graph_{}.heyl",
        std::process::id()
    ));
    session
        .dispatch("save_project", json!({ "path": path.to_string_lossy() }))
        .unwrap();

    let mut file = std::fs::File::open(&path).unwrap();
    let loaded = crate::project::read_project(&mut file).unwrap();
    assert_eq!(
        loaded.layout["graphs"]["analysis"]["nodes"]
            .as_array()
            .expect("saved analysis nodes")
            .len(),
        2
    );

    let mut other = HeadlessSession::default();
    other
        .dispatch("open_project", json!({ "path": path.to_string_lossy() }))
        .unwrap();
    let read = other
        .dispatch("get_graph", json!({ "graph": "analysis" }))
        .unwrap();
    let dot = read["dot"].as_str().expect("restored DOT");
    assert!(dot.contains("kind=\"spectrum\""), "{dot}");
    assert!(dot.contains("kind=\"viz:spectrum\""), "{dot}");

    // `new_project` clears it.
    other.dispatch("new_project", json!({})).unwrap();
    let cleared = other
        .dispatch("get_graph", json!({ "graph": "analysis" }))
        .unwrap();
    assert!(cleared["dot"].is_null());
    let _ = std::fs::remove_file(path);
}

#[test]
fn the_analysis_node_catalog_is_discoverable() {
    let mut session = HeadlessSession::default();
    let nodes = session
        .dispatch("list_nodes", json!({ "graph": "analysis" }))
        .unwrap();
    let nodes = nodes.as_array().expect("an array");
    assert!(nodes.iter().any(|node| node["kind"] == "spectrum"));
    assert!(nodes.iter().any(|node| node["kind"] == "viz:spectrum"));
    assert!(nodes.iter().any(|node| node["kind"] == "rhai"));

    let detail = session
        .dispatch(
            "get_node",
            json!({ "graph": "analysis", "kind": "spectrum" }),
        )
        .unwrap();
    assert_eq!(detail["node"]["kind"], "spectrum");
    assert!(detail["node"]["params"].is_array());
    let dot = detail["dot"].as_str().expect("DOT skeleton");
    assert!(dot.contains("kind=\"spectrum\""), "{dot}");

    let sink = session
        .dispatch(
            "get_node",
            json!({ "graph": "analysis", "kind": "viz:spectrum" }),
        )
        .unwrap();
    assert_eq!(sink["node"]["kind"], "viz:spectrum");

    let rhai = session
        .dispatch("get_node", json!({ "graph": "analysis", "kind": "rhai" }))
        .unwrap();
    assert_eq!(rhai["node"]["kind"], "rhai");

    // Omitting `graph` keeps the audio catalog.
    let audio = session.dispatch("list_nodes", json!({})).unwrap();
    assert!(audio
        .as_array()
        .unwrap()
        .iter()
        .any(|node| node["kind"] == "lowpass_cv"));
    let err = session
        .dispatch("list_nodes", json!({ "graph": "nope" }))
        .unwrap_err();
    assert!(err.contains("`graph` must be `analysis`"), "{err}");
}

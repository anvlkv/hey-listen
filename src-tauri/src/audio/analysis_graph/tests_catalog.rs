//! The combined analysis node catalog (M48.E): the generated
//! `src/bindings/analysisNodeCatalog.json` and its one-source composition.

use super::{all, all_sinks, catalog_json};

#[test]
fn catalog_json_has_analyzers_sinks_and_rhai() {
    let items = catalog_json();
    let items = items.as_array().expect("an array");
    assert_eq!(items.len(), all().len() + all_sinks().len() + 2);
    assert!(
        items.iter().any(|node| node["kind"] == "export"),
        "export entry"
    );

    let rhai = items
        .iter()
        .find(|node| node["kind"] == "rhai")
        .expect("rhai entry");
    let keys: Vec<&str> = rhai["params"]
        .as_array()
        .expect("rhai params")
        .iter()
        .filter_map(|param| param["key"].as_str())
        .collect();
    assert_eq!(keys, ["script", "scriptFile", "inputs", "outputs"]);
}

/// Write the generated analysis catalog the frontend palette imports as
/// `src/bindings/analysisNodeCatalog.json` (mirroring `export_node_catalog`).
#[test]
fn export_analysis_catalog() {
    let path =
        crate::audio::test_support::write_binding("analysisNodeCatalog.json", &catalog_json());

    // The written file round-trips the same catalog length.
    let written: serde_json::Value =
        serde_json::from_str(&std::fs::read_to_string(&path).expect("read back"))
            .expect("written catalog json");
    let length = written.as_array().expect("an array").len();
    assert_eq!(length, all().len() + all_sinks().len() + 2);
}

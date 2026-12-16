//! Rhai `scriptFile` support tests (M48.E): loading a `.rhai` file, plus the error paths
//! for a missing file, a non-`.rhai` path, and supplying both `script` and `scriptFile`.

use serde_json::{json, Value};
use std::path::PathBuf;

use super::tests::{scalar_outputs, state_with_sine};
use super::{run, AnalysisGraphError, AnalysisGraphSpec, AnalysisNode};

/// A unique temp path for one test (process id + a counter to keep names apart).
fn temp_path(stem: &str, ext: &str) -> PathBuf {
    use std::sync::atomic::{AtomicU32, Ordering};
    static COUNTER: AtomicU32 = AtomicU32::new(0);
    let n = COUNTER.fetch_add(1, Ordering::Relaxed);
    std::env::temp_dir().join(format!("heyl_rhai_{}_{n}_{stem}.{ext}", std::process::id()))
}

fn rhai_file_node(id: &str, path: &std::path::Path, outputs: Value) -> AnalysisNode {
    let params = json!({
        "scriptFile": path.to_string_lossy(),
        "inputs": [],
        "outputs": outputs,
    });
    AnalysisNode {
        id: id.to_string(),
        kind: "rhai".to_string(),
        params: params.as_object().expect("params object").clone(),
    }
}

#[test]
fn a_rhai_script_file_is_loaded_and_run() {
    let state = state_with_sine(0.1);
    let path = temp_path("loaded", "rhai");
    std::fs::write(&path, "fn main() { 42.0 }").expect("write script file");
    let spec = AnalysisGraphSpec {
        nodes: vec![rhai_file_node("r", &path, scalar_outputs())],
        edges: Vec::new(),
    };
    let output = run(&spec, &state).expect("scriptFile node runs");
    assert_eq!(output.rhai["r"].ports[0].value, json!(42.0));
    let _ = std::fs::remove_file(path);
}

#[test]
fn a_missing_script_file_errors() {
    let state = state_with_sine(0.1);
    let path = temp_path("missing", "rhai");
    let _ = std::fs::remove_file(&path);
    let spec = AnalysisGraphSpec {
        nodes: vec![rhai_file_node("r", &path, scalar_outputs())],
        edges: Vec::new(),
    };
    let error = run(&spec, &state).expect_err("missing script file must fail");
    assert!(matches!(error, AnalysisGraphError::Rhai(_)), "{error:?}");
    assert!(
        error.to_string().contains("could not read script file"),
        "{error}"
    );
}

#[test]
fn a_non_rhai_extension_and_both_sources_are_rejected() {
    let state = state_with_sine(0.1);
    let wrong = temp_path("wrong", "txt");
    std::fs::write(&wrong, "fn main() { 1.0 }").expect("write script file");
    let spec = AnalysisGraphSpec {
        nodes: vec![rhai_file_node("r", &wrong, scalar_outputs())],
        edges: Vec::new(),
    };
    let error = run(&spec, &state).expect_err("non-.rhai file must fail");
    assert!(
        matches!(error, AnalysisGraphError::BadParamValue(_)),
        "{error:?}"
    );
    let _ = std::fs::remove_file(wrong);

    let params = json!({
        "script": "fn main() { 1.0 }",
        "scriptFile": "ignored.rhai",
        "inputs": [],
        "outputs": scalar_outputs(),
    });
    let spec = AnalysisGraphSpec {
        nodes: vec![AnalysisNode {
            id: "r".to_string(),
            kind: "rhai".to_string(),
            params: params.as_object().expect("params object").clone(),
        }],
        edges: Vec::new(),
    };
    let error = run(&spec, &state).expect_err("both script and scriptFile must fail");
    assert!(
        matches!(error, AnalysisGraphError::BadParamValue(_)),
        "{error:?}"
    );
}

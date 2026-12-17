//! Rhai `scriptFile` support tests (M48.E): loading a `.rhai` file, plus the error paths
//! for a missing file, a non-`.rhai` path, and supplying both `script` and `scriptFile`.
//! Also covers the relative-path resolution (M48.K), the captured `print`/`debug` console
//! (M48.K) and the bundled scientific/random packages (M48.L).

use serde_json::{json, Value};
use std::path::{Path, PathBuf};

use super::tests::{scalar_outputs, state_with_sine};
use super::{run, AnalysisGraphError, AnalysisGraphSpec, AnalysisNode};

/// A unique temp path for one test (process id + a counter to keep names apart).
fn temp_path(stem: &str, ext: &str) -> PathBuf {
    use std::sync::atomic::{AtomicU32, Ordering};
    static COUNTER: AtomicU32 = AtomicU32::new(0);
    let n = COUNTER.fetch_add(1, Ordering::Relaxed);
    std::env::temp_dir().join(format!("heyl_rhai_{}_{n}_{stem}.{ext}", std::process::id()))
}

/// One `rhai` node `r` with no edges — the shape every script test runs.
fn rhai_spec(params: Value) -> AnalysisGraphSpec {
    AnalysisGraphSpec {
        nodes: vec![AnalysisNode {
            id: "r".to_string(),
            kind: "rhai".to_string(),
            params: params.as_object().expect("params object").clone(),
        }],
        edges: Vec::new(),
    }
}

/// One `rhai` node `r` reading its script from `path` (scalar output, no inputs).
fn rhai_file_spec(path: &Path) -> AnalysisGraphSpec {
    rhai_spec(json!({
        "scriptFile": path.to_string_lossy(),
        "inputs": [],
        "outputs": scalar_outputs(),
    }))
}

#[test]
fn a_rhai_script_file_is_loaded_and_run() {
    let state = state_with_sine(0.1);
    let path = temp_path("loaded", "rhai");
    std::fs::write(&path, "fn main() { 42.0 }").expect("write script file");
    let output = run(&rhai_file_spec(&path), &state).expect("scriptFile node runs");
    assert_eq!(output.rhai["r"].ports[0].value, json!(42.0));
    let _ = std::fs::remove_file(path);
}

#[test]
fn a_missing_script_file_errors() {
    let state = state_with_sine(0.1);
    let path = temp_path("missing", "rhai");
    let _ = std::fs::remove_file(&path);
    let error = run(&rhai_file_spec(&path), &state).expect_err("missing script file must fail");
    assert!(matches!(error, AnalysisGraphError::Rhai(_)), "{error:?}");
    assert!(
        error.to_string().contains("could not read script file"),
        "{error}"
    );
}

#[test]
fn a_relative_script_file_resolves_against_the_project_directory() {
    use std::sync::atomic::{AtomicU32, Ordering};
    static COUNTER: AtomicU32 = AtomicU32::new(100);
    let dir = std::env::temp_dir().join(format!(
        "heyl_rhai_proj_{}_{}",
        std::process::id(),
        COUNTER.fetch_add(1, Ordering::Relaxed)
    ));
    std::fs::create_dir_all(&dir).expect("create dir");
    std::fs::write(dir.join("script.rhai"), "fn main() { 7.0 }").expect("write script");
    let state = state_with_sine(0.1);
    let project = dir.join("test.heyl");
    state.set_ui("project", json!({ "path": project.to_string_lossy() }));
    let spec = rhai_spec(json!({
        "scriptFile": "script.rhai",
        "inputs": [],
        "outputs": scalar_outputs(),
    }));
    let output = run(&spec, &state).expect("relative scriptFile resolves");
    assert_eq!(output.rhai["r"].ports[0].value, json!(7.0));
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn print_and_debug_are_captured() {
    let state = state_with_sine(0.1);
    let spec = rhai_spec(json!({
        "script": "fn main() { print(\"hello\"); debug(3); 1.0 }",
        "inputs": [],
        "outputs": scalar_outputs(),
    }));
    let output = run(&spec, &state).expect("script runs");
    let console = &output.rhai["r"].console;
    assert!(console.iter().any(|line| line == "hello"), "{console:?}");
    assert!(console.iter().any(|line| line.contains('3')), "{console:?}");
}

#[test]
fn bundled_sci_and_random_packages_are_available() {
    let state = state_with_sine(0.1);
    let spec = rhai_spec(json!({
        "script": "fn main() { if rand_bool() { mean([2.0, 4.0, 6.0]) } else { 4.0 } }",
        "inputs": [],
        "outputs": scalar_outputs(),
    }));
    let output = run(&spec, &state).expect("bundled packages are registered");
    assert_eq!(output.rhai["r"].ports[0].value, json!(4.0));
}

#[test]
fn a_non_rhai_extension_and_both_sources_are_rejected() {
    let state = state_with_sine(0.1);
    let wrong = temp_path("wrong", "txt");
    std::fs::write(&wrong, "fn main() { 1.0 }").expect("write script file");
    let error = run(&rhai_file_spec(&wrong), &state).expect_err("non-.rhai file must fail");
    assert!(
        matches!(error, AnalysisGraphError::BadParamValue(_)),
        "{error:?}"
    );
    let _ = std::fs::remove_file(wrong);

    let spec = rhai_spec(json!({
        "script": "fn main() { 1.0 }",
        "scriptFile": "ignored.rhai",
        "inputs": [],
        "outputs": scalar_outputs(),
    }));
    let error = run(&spec, &state).expect_err("both script and scriptFile must fail");
    assert!(
        matches!(error, AnalysisGraphError::BadParamValue(_)),
        "{error:?}"
    );
}

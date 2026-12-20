//! The built-in agent's filesystem sandbox (M49.D).
//!
//! The agent may touch files only inside the user's configured **workspace** directory.
//! Every path-bearing tool argument (`path`, `dir`, `graphFile`, `scriptFile`, including
//! the ones nested in an analysis graph's node params) is resolved relative to that
//! workspace, checked for lexical and symlink escapes, and rewritten to an absolute path
//! inside it before the tool reaches the core. With no workspace configured, tools that
//! need a file path are refused. The check runs on the **tool shim**, never in the prompt:
//! auth is enforced at the boundary.

use std::path::{Component, Path, PathBuf};

use serde_json::Value;

use crate::audio::analysis_graph;
use crate::mcp::tools::McpTool;

const PATH_KEYS: [&str; 4] = ["path", "dir", "graphFile", "scriptFile"];

/// A resolved workspace root, or `None` when the user has not chosen one.
#[derive(Debug, Clone, Default)]
pub struct Sandbox {
    root: Option<PathBuf>,
}

impl Sandbox {
    /// Build the sandbox from the configured workspace directory.
    ///
    /// The directory is created when missing and canonicalized, so the containment check
    /// compares against the real path (macOS `/var` vs `/private/var`, symlinks, …).
    pub fn new(workspace: Option<&str>) -> Result<Self, String> {
        let Some(raw) = workspace.map(str::trim).filter(|dir| !dir.is_empty()) else {
            return Ok(Self { root: None });
        };
        let path = PathBuf::from(raw);
        if !path.is_absolute() {
            return Err(format!(
                "the agent workspace must be an absolute directory path (got `{raw}`)"
            ));
        }
        std::fs::create_dir_all(&path).map_err(|err| {
            format!(
                "could not create the agent workspace {}: {err}",
                path.display()
            )
        })?;
        let root = std::fs::canonicalize(&path).map_err(|err| {
            format!(
                "could not resolve the agent workspace {}: {err}",
                path.display()
            )
        })?;
        Ok(Self { root: Some(root) })
    }

    /// The canonical workspace root, when configured.
    pub fn root(&self) -> Option<&Path> {
        self.root.as_deref()
    }

    /// Validate and rewrite one tool call's path arguments in place.
    pub fn check(&self, tool: McpTool, args: &mut Value) -> Result<(), String> {
        // Saving without an explicit path would use the project's existing path, which
        // may live outside the workspace; the agent must name a destination inside it.
        if matches!(tool, McpTool::SaveProject)
            && !args
                .get("path")
                .and_then(Value::as_str)
                .is_some_and(|path| !path.trim().is_empty())
        {
            return Err(
                "`save_project` from the built-in agent needs an explicit `path` inside the \
                 workspace directory"
                    .to_string(),
            );
        }
        if matches!(tool, McpTool::SetAnalysisGraph | McpTool::RunAnalysisGraph) {
            self.check_analysis_graph(args)?;
        }
        self.rewrite_paths(args)
    }

    /// Whether `value` contains any file-reference key (an installed analysis graph may
    /// carry `scriptFile` or an `export` node's `path` outside the agent's workspace).
    pub fn contains_file_refs(&self, value: &Value) -> bool {
        match value {
            Value::Object(map) => map.iter().any(|(key, value)| {
                PATH_KEYS.contains(&key.as_str()) || self.contains_file_refs(value)
            }),
            Value::Array(items) => items.iter().any(|item| self.contains_file_refs(item)),
            _ => false,
        }
    }

    /// Validate/rewrite an analysis graph argument (inline DOT/JSON or a `graphFile`),
    /// so its Rhai `scriptFile` and `export` `path` params stay inside the workspace.
    fn check_analysis_graph(&self, args: &mut Value) -> Result<(), String> {
        if let Some(raw) = args.get("graphFile").and_then(Value::as_str) {
            let graph = self.resolve(raw)?;
            let text = std::fs::read_to_string(&graph).map_err(|err| {
                format!(
                    "could not read the analysis graph {}: {err}",
                    graph.display()
                )
            })?;
            let dot = self.rewrite_graph_text(&text)?;
            if let Some(object) = args.as_object_mut() {
                object.remove("graphFile");
                object.insert("graph".to_string(), Value::String(dot));
            }
            return Ok(());
        }
        let Some(graph) = args.get_mut("graph") else {
            return Ok(());
        };
        match graph {
            Value::String(text) => *graph = Value::String(self.rewrite_graph_text(text)?),
            Value::Object(_) => self.rewrite_paths(graph)?,
            _ => {}
        }
        Ok(())
    }

    /// Parse an analysis graph's DOT/JSON text, rewrite its path params, and re-emit DOT.
    fn rewrite_graph_text(&self, text: &str) -> Result<String, String> {
        let spec = analysis_graph::parse_text(text)
            .map_err(|err| format!("invalid analysis graph: {err}"))?;
        let mut value =
            serde_json::to_value(&spec).map_err(|err| format!("invalid analysis graph: {err}"))?;
        self.rewrite_paths(&mut value)?;
        let rewritten: analysis_graph::AnalysisGraphSpec = serde_json::from_value(value)
            .map_err(|err| format!("invalid analysis graph: {err}"))?;
        analysis_graph::emit(&rewritten).map_err(|err| format!("invalid analysis graph: {err}"))
    }

    /// Walk `value` and resolve every path-bearing key against the workspace.
    fn rewrite_paths(&self, value: &mut Value) -> Result<(), String> {
        match value {
            Value::Object(map) => {
                for (key, item) in map.iter_mut() {
                    if PATH_KEYS.contains(&key.as_str()) {
                        match item.as_str() {
                            Some(raw) => {
                                let resolved = self.resolve(raw)?;
                                *item = Value::String(resolved.to_string_lossy().into_owned());
                            }
                            None if item.is_null() => {}
                            None => {
                                return Err(format!("`{key}` must be a string path"));
                            }
                        }
                    } else if item.is_object() || item.is_array() {
                        self.rewrite_paths(item)?;
                    }
                }
                Ok(())
            }
            Value::Array(items) => {
                for item in items {
                    if item.is_object() || item.is_array() {
                        self.rewrite_paths(item)?;
                    }
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    /// Resolve one path argument inside the workspace, rejecting escapes.
    fn resolve(&self, raw: &str) -> Result<PathBuf, String> {
        let raw = raw.trim();
        if raw.is_empty() {
            return Err("a file path argument is empty".to_string());
        }
        let Some(root) = self.root.as_deref() else {
            return Err(format!(
                "the built-in agent has no workspace configured, so it cannot access `{raw}`; \
                 choose a workspace directory in the agent settings first"
            ));
        };
        let path = Path::new(raw);
        let candidate = if path.is_absolute() {
            path.to_path_buf()
        } else {
            root.join(path)
        };
        let normalized = normalize(&candidate);
        if !normalized.starts_with(root) {
            return Err(escape_message(root, raw));
        }
        // Resolve the deepest existing ancestor so a symlink inside the workspace cannot
        // point the operation outside it.
        let mut existing = normalized.as_path();
        while !existing.exists() {
            let Some(parent) = existing.parent() else {
                break;
            };
            existing = parent;
        }
        if let Ok(canonical) = std::fs::canonicalize(existing) {
            if !canonical.starts_with(root) {
                return Err(escape_message(root, raw));
            }
        }
        Ok(normalized)
    }
}

fn escape_message(root: &Path, raw: &str) -> String {
    format!(
        "the built-in agent is sandboxed to its workspace ({}); `{raw}` is outside it",
        root.display()
    )
}

/// Resolve `.` and `..` lexically without touching the filesystem.
fn normalize(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for component in path.components() {
        match component {
            Component::CurDir => {}
            Component::ParentDir => {
                out.pop();
            }
            other => out.push(other.as_os_str()),
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn temp_workspace() -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "hey-listen-agent-sandbox-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|duration| duration.as_nanos())
                .unwrap_or(0)
        ));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).expect("create");
        dir
    }

    #[test]
    fn a_relative_path_resolves_inside_and_an_escape_is_rejected() {
        let dir = temp_workspace();
        let sandbox = Sandbox::new(Some(dir.to_str().unwrap())).expect("sandbox");
        let root = sandbox.root().expect("root").to_path_buf();

        let mut args = json!({ "path": "out/result.json" });
        sandbox
            .check(McpTool::ExportAnalysis, &mut args)
            .expect("inside");
        assert_eq!(
            args["path"],
            json!(root.join("out/result.json").to_string_lossy())
        );

        let mut escaping = json!({ "path": "../outside.json" });
        let error = sandbox
            .check(McpTool::ExportAnalysis, &mut escaping)
            .unwrap_err();
        assert!(error.contains("sandboxed"), "{error}");

        let mut absolute_outside = json!({ "path": "/etc/passwd" });
        assert!(sandbox
            .check(McpTool::OpenAudioFile, &mut absolute_outside)
            .is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn no_workspace_refuses_path_tools_and_allows_others() {
        let sandbox = Sandbox::new(None).expect("sandbox");
        let mut args = json!({ "path": "result.json" });
        let error = sandbox
            .check(McpTool::ExportAnalysis, &mut args)
            .unwrap_err();
        assert!(error.contains("no workspace"), "{error}");

        let mut state = json!({});
        sandbox
            .check(McpTool::GetState, &mut state)
            .expect("no path");
    }

    #[test]
    fn saving_without_a_path_is_refused() {
        let dir = temp_workspace();
        let sandbox = Sandbox::new(Some(dir.to_str().unwrap())).expect("sandbox");
        let mut args = json!({});
        let error = sandbox.check(McpTool::SaveProject, &mut args).unwrap_err();
        assert!(error.contains("explicit `path`"), "{error}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn nested_graph_paths_are_rewritten_and_escapes_rejected() {
        let dir = temp_workspace();
        let sandbox = Sandbox::new(Some(dir.to_str().unwrap())).expect("sandbox");
        let root = sandbox.root().expect("root").to_path_buf();
        let mut args = json!({
            "graph": {
                "nodes": [{
                    "id": "out",
                    "kind": "export",
                    "params": { "path": "data/out.json", "format": "json" }
                }],
                "edges": []
            }
        });
        sandbox
            .check(McpTool::SetAnalysisGraph, &mut args)
            .expect("inside graph");
        assert_eq!(
            args["graph"]["nodes"][0]["params"]["path"],
            json!(root.join("data/out.json").to_string_lossy())
        );

        let mut bad = json!({
            "graph": {
                "nodes": [{ "id": "r", "kind": "rhai", "params": { "scriptFile": "../x.rhai" } }],
                "edges": []
            }
        });
        assert!(sandbox.check(McpTool::SetAnalysisGraph, &mut bad).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn an_installed_graph_with_file_refs_is_detected() {
        let sandbox = Sandbox::new(None).expect("sandbox");
        assert!(sandbox.contains_file_refs(&json!({
            "nodes": [{ "kind": "export", "params": { "path": "x.json" } }]
        })));
        assert!(!sandbox.contains_file_refs(&json!({
            "nodes": [{ "kind": "spectrum", "params": { "includeData": true } }]
        })));
    }
}

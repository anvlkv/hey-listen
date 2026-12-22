//! Rig tool shims over the MCP dispatch entry (M49.D).
//!
//! Every dynamic tool the agent sees is one eligible [`McpTool`] whose name, description
//! and schema come from the same catalog `tools/list` serves. The shim closes over the
//! run's fixed backend, its "this" project and the sandbox, validates the call, and calls
//! [`ToolDispatch`] — the model never sees a second implementation or a visibility knob.
//!
//! [`ToolGate`] is the deterministic relevance filter: only tools valid for the live
//! project and backend are added to the builder, so ineligible tools cost no tokens.

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;

use rig::message::ToolName;
use rig::tool::{DynamicTool, ToolExecutionError, ToolOutput};
use serde_json::{json, Value};
use strum::IntoEnumIterator;

use crate::mcp::backend::Backend;
use crate::mcp::tools::{self, McpTool};

use super::host::ToolDispatch;
use super::sandbox::Sandbox;

/// What the live project + run backend make valid for this run.
#[derive(Debug, Clone, Copy)]
pub struct ToolGate {
    /// A source is loaded (analysis and export tools need one).
    pub has_source: bool,
    /// The live-visible backend can drive playback, capture and editor layout; the
    /// silent-live backend does not.
    pub live_visible: bool,
}

impl ToolGate {
    /// Derive the gate from the live-state snapshot and the run's fixed backend.
    pub fn from_state(state: &Value, backend: Backend) -> Self {
        Self {
            has_source: state.get("source").is_some_and(|source| !source.is_null()),
            live_visible: backend == Backend::LiveVisible,
        }
    }

    /// Whether the built-in agent should be offered `tool` for this run.
    ///
    /// The match is exhaustive on purpose: a new `McpTool` fails to compile here until it
    /// is classified (always / source-gated / live-visible-only / excluded chrome).
    pub fn allows(self, tool: McpTool) -> bool {
        use McpTool::*;
        let source_required = matches!(
            tool,
            RunAnalysis
                | SetAnalysisWindow
                | SetView
                | CompareAnalysis
                | ExportAnalysis
                | ExportChart
                | ExportAll
                | ExportAudio
                | RunAnalysisGraph
        );
        if source_required {
            return self.has_source;
        }
        match tool {
            // Always valid for the agent's project work (paths go through the sandbox).
            GetState
            | ListAnalyzers
            | GetAnalyzer
            | ListProjects
            | OpenAudioFile
            | CloseSource
            | RenderSynth
            | OpenTool
            | CloseTool
            | GetGraph
            | ListNodes
            | GetNode
            | SetFilterGraph
            | SetAnalysisGraph
            | SetSharedParams
            | SetToolOptions
            | SaveProject
            | OpenProject
            | NewProject
            | OpenProjectWindow
            | ListAnnotations
            | GetAnnotation
            | CreateAnnotation
            | UpdateAnnotation
            | DeleteAnnotation
            | SetSelectedAnnotation => true,
            // Playback, capture and the synth editor layout need the visible app.
            SetSynthGraph | Preview | StopPreview | SetOutputGain | ListOutputDevices
            | ListInputDevices | ListProcesses | StartCapture | StopCapture => self.live_visible,
            // App chrome (themes) is outside the built-in agent's audio-analysis scope.
            ListThemes | GetTheme | SetTheme | ImportTheme | ExportTheme => false,
            // Listed here so the match stays exhaustive (decided above).
            RunAnalysis | SetAnalysisWindow | SetView | CompareAnalysis | ExportAnalysis
            | ExportChart | ExportAll | ExportAudio | RunAnalysisGraph => self.has_source,
        }
    }
}

/// Build the dynamic tools for one run.
///
/// Every eligible MCP catalog tool is one shim; when the bundled skills directory is
/// available the agent-only `read_skill` tool is added for on-demand skill docs.
pub fn build(
    gate: ToolGate,
    dispatch: Arc<dyn ToolDispatch>,
    backend: Backend,
    target: Option<String>,
    sandbox: Sandbox,
    skills: Option<PathBuf>,
) -> Vec<DynamicTool> {
    let catalog = catalog_by_id();
    let mut built = Vec::new();
    for id in McpTool::iter().filter(|id| gate.allows(*id)) {
        let Some(entry) = catalog.get(id.as_ref()) else {
            continue;
        };
        let Ok(name) = ToolName::new(id.as_ref()) else {
            continue;
        };
        let description = entry["description"].as_str().unwrap_or("").to_string();
        let parameters = entry["inputSchema"].clone();
        let shim = ToolShim {
            tool: id,
            dispatch: dispatch.clone(),
            backend,
            target: target.clone(),
            sandbox: sandbox.clone(),
        };
        built.push(DynamicTool::new(
            name,
            description,
            parameters,
            move |args| {
                let shim = shim.clone();
                Box::pin(async move { shim.run(args) })
            },
        ));
    }
    if let Some(root) = skills {
        built.push(super::skills::tool(root));
    }
    built
}

#[derive(Clone)]
struct ToolShim {
    tool: McpTool,
    dispatch: Arc<dyn ToolDispatch>,
    backend: Backend,
    target: Option<String>,
    sandbox: Sandbox,
}

impl ToolShim {
    fn run(self, mut args: Value) -> Result<ToolOutput, ToolExecutionError> {
        if self.tool == McpTool::RunAnalysisGraph && !has_graph_arg(&args) {
            self.check_installed_graph()?;
        }
        self.sandbox
            .check(self.tool, &mut args)
            .map_err(ToolExecutionError::permission_denied)?;
        // A per-call `target` addresses another project; otherwise the run's fixed
        // "this" project is used.
        let target = args
            .get("target")
            .and_then(Value::as_str)
            .filter(|label| !label.is_empty())
            .map(str::to_string)
            .or_else(|| self.target.clone());
        let result = self
            .dispatch
            .call(self.tool.as_ref(), args, self.backend, target.as_deref())
            .map_err(ToolExecutionError::other)?;
        Ok(ToolOutput::json(result))
    }

    /// An installed graph can carry `scriptFile` / `export` `path` values resolved against
    /// the project directory, which may be outside the workspace — reject rather than run
    /// it; an explicit `graph` goes through the sandbox's rewrite.
    fn check_installed_graph(&self) -> Result<(), ToolExecutionError> {
        let result = self
            .dispatch
            .call(
                McpTool::GetGraph.as_ref(),
                json!({ "graph": "analysis" }),
                self.backend,
                self.target.as_deref(),
            )
            .map_err(ToolExecutionError::other)?;
        let has_refs = result
            .get("spec")
            .is_some_and(|spec| self.sandbox.contains_file_refs(spec));
        if has_refs {
            return Err(ToolExecutionError::permission_denied(
                "the installed analysis graph contains file paths; pass an explicit `graph` \
                 whose `scriptFile`/`path` values are inside the workspace",
            ));
        }
        Ok(())
    }
}

fn has_graph_arg(args: &Value) -> bool {
    args.get("graph").is_some_and(|graph| !graph.is_null()) || args.get("graphFile").is_some()
}

fn catalog_by_id() -> HashMap<String, Value> {
    tools::list()
        .into_iter()
        .filter_map(|entry| {
            let name = entry.get("name").and_then(Value::as_str)?.to_string();
            Some((name, entry))
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    struct FakeDispatch;

    impl ToolDispatch for FakeDispatch {
        fn call(
            &self,
            _tool: &str,
            _args: Value,
            _backend: Backend,
            _target: Option<&str>,
        ) -> Result<Value, String> {
            Ok(json!({}))
        }
    }

    fn names(tools: &[DynamicTool]) -> Vec<String> {
        tools
            .iter()
            .map(|tool| tool.name().as_str().to_string())
            .collect()
    }

    #[test]
    fn analysis_tools_wait_for_a_source() {
        let empty = ToolGate {
            has_source: false,
            live_visible: true,
        };
        assert!(!empty.allows(McpTool::RunAnalysis));
        assert!(!empty.allows(McpTool::ExportAudio));
        assert!(empty.allows(McpTool::OpenAudioFile));
        assert!(empty.allows(McpTool::GetState));

        let ready = ToolGate {
            has_source: true,
            live_visible: true,
        };
        assert!(ready.allows(McpTool::RunAnalysis));
        assert!(ready.allows(McpTool::RunAnalysisGraph));
    }

    #[test]
    fn silent_live_hides_playback_capture_and_editor_chrome() {
        let silent = ToolGate {
            has_source: true,
            live_visible: false,
        };
        assert!(!silent.allows(McpTool::StartCapture));
        assert!(!silent.allows(McpTool::Preview));
        assert!(!silent.allows(McpTool::SetSynthGraph));
        assert!(silent.allows(McpTool::CreateAnnotation));

        let visible = ToolGate {
            has_source: true,
            live_visible: true,
        };
        assert!(visible.allows(McpTool::StartCapture));
        assert!(visible.allows(McpTool::Preview));
        assert!(visible.allows(McpTool::SetSynthGraph));
    }

    #[test]
    fn theme_chrome_is_not_part_of_the_agent_surface() {
        let gate = ToolGate {
            has_source: true,
            live_visible: true,
        };
        for tool in [
            McpTool::ListThemes,
            McpTool::GetTheme,
            McpTool::SetTheme,
            McpTool::ImportTheme,
            McpTool::ExportTheme,
        ] {
            assert!(!gate.allows(tool), "{tool}");
        }
    }

    #[test]
    fn built_tools_use_the_catalog_names_and_skip_ineligible_ids() {
        let gate = ToolGate {
            has_source: false,
            live_visible: false,
        };
        let built = build(
            gate,
            Arc::new(FakeDispatch),
            Backend::LiveVisible,
            Some("main".to_string()),
            Sandbox::default(),
            None,
        );
        let names = names(&built);
        assert!(names.iter().any(|name| name == "get_state"));
        assert!(names.iter().any(|name| name == "open_audio_file"));
        assert!(!names.iter().any(|name| name == "run_analysis"));
        assert!(!names.iter().any(|name| name == "set_theme"));
        assert!(!names.iter().any(|name| name == "start_capture"));
        assert!(!names.iter().any(|name| name == "read_skill"));
        // Every built tool came from the catalog.
        let catalog = catalog_by_id();
        for name in &names {
            assert!(catalog.contains_key(name), "{name}");
        }
    }

    #[test]
    fn the_skill_reader_is_added_when_the_bundled_skills_exist() {
        let gate = ToolGate {
            has_source: false,
            live_visible: false,
        };
        let built = build(
            gate,
            Arc::new(FakeDispatch),
            Backend::SilentLive,
            None,
            Sandbox::default(),
            Some(PathBuf::from("/tmp/hey-listen-skills")),
        );
        assert!(
            names(&built).iter().any(|name| name == "read_skill"),
            "read_skill should be offered"
        );
    }
}

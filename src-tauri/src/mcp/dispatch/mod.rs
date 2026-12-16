//! The headless MCP dispatcher: the engine subset, with no window.
//!
//! `hey-listen-cli --mcp` runs a **core-native**
//! MCP server over stdio. It owns one [`WindowState`] — the source PCM, the filter,
//! and the preview player — plus the analysis setup the GUI keeps in its frontend
//! stores, and answers each tool by calling the **same engine functions** the GUI
//! commands call ([`crate::audio::analysis::run_window`], [`crate::audio::decode`],
//! [`crate::audio::graph`], …). So there is no second DSP path; the "same surface"
//! is the engine, not the webview.
//!
//! UI-only tools — editor-layout graph editing (`get_graph` / `set_synth_graph`) and
//! live preview/capture (real device I/O with no UI to configure it) — answer
//! "requires the app". Project save/load is supported headless from the session's own
//! state (source, setup, annotations, open tabs); `open_tool` / `close_tool` maintain the
//! `SETUP.openTools` restore list rather than a webview, and no `LAYOUT` is written.
//! `set_filter_graph` is supported
//! headless too, but takes a `GraphSpec` directly (there is no graph editor). See
//!
//! The implementation is split into focused submodules: [`args`] applies the agent's
//! patch objects, [`session`] holds the per-tool implementations, [`project`] the
//! headless project-file tools, [`cache`] the reused analyzer results, and [`tests`]
//! covers the table.

mod analysis_graph;
mod args;
mod audio_export;
mod cache;
mod channels;
mod compare;
mod envelope;
mod export;
mod project;
mod session;

#[cfg(test)]
mod tests;

use std::collections::HashMap;

use serde_json::{json, Value};

use crate::audio::analysis::{SharedParams, ToolOptions};
use crate::audio::analysis_graph::AnalysisGraphSpec;
use crate::audio::analyzers::{self, AnalyzerId};
use crate::audio::graph::GraphSpec;
use crate::project::{SourceKind, SourceStorage, StoredResult};
use crate::state::WindowState;

use args::{analyzer, clamp_span, default_params, merge_options, merge_params, number};

/// One headless project: the engine state plus the analysis setup the GUI keeps in
/// the frontend. Lives for the lifetime of the stdio session.
pub struct HeadlessSession {
    state: WindowState,
    params: SharedParams,
    /// Per-analyzer option overrides (only the keys the agent set).
    options: HashMap<AnalyzerId, ToolOptions>,
    /// The analysis window (source seconds).
    window: (f64, f64),
    /// The visible timeline range (source seconds) — tracked for `get_state` parity.
    view: (f64, f64),
    /// The last synth graph rendered (so a second `render_synth` can reuse it).
    synth: Option<GraphSpec>,
    /// The installed analysis graph (M48.E). Saved as `LAYOUT.graphs.analysis` and read
    /// back by `get_graph { graph: "analysis" }` / `run_analysis_graph`.
    analysis: Option<AnalysisGraphSpec>,
    /// The file the current source was decoded from (for a project `SOURCE` section).
    source_path: Option<String>,
    /// What kind of source the session holds (for exports / a project `SOURCE` section).
    source_kind: SourceKind,
    /// How a project saved from this session would persist the audio.
    source_storage: SourceStorage,
    /// The .heyl path and project name once the session has saved/opened a project.
    project_path: Option<String>,
    project_name: Option<String>,
    /// The analyzer tabs the project was saved with (`SETUP.openTools`), so a headless
    /// open → save round-trip keeps them.
    open_tools: Vec<crate::audio::analyzers::ToolId>,
    /// The cached analyzer results (`RESULTS`), the same entries the GUI keeps in
    /// `src/state/analyzer/cache.ts`: a `run_analysis` whose key matches one adopts it
    /// instead of recomputing, and `save_project` writes them. Cleared whenever the
    /// entries can no longer apply to the session's source or filter.
    results: Vec<StoredResult>,
    name: String,
}

impl Default for HeadlessSession {
    fn default() -> Self {
        Self {
            state: WindowState::default(),
            params: default_params(),
            options: HashMap::new(),
            window: (0.0, 0.0),
            view: (0.0, 0.0),
            synth: None,
            analysis: None,
            source_path: None,
            source_kind: SourceKind::File,
            source_storage: SourceStorage::Embedded,
            project_path: None,
            project_name: None,
            open_tools: Vec::new(),
            results: Vec::new(),
            name: String::new(),
        }
    }
}

impl HeadlessSession {
    /// Run one tool and return its result (or an error string for the agent).
    pub fn dispatch(&mut self, tool: &str, args: Value) -> Result<Value, String> {
        match tool {
            "get_state" => Ok(self.get_state()),
            "list_analyzers" => Ok(Value::Array(analyzers::list())),
            "get_analyzer" => {
                let id = analyzer(&args, "id")?;
                analyzers::detail(id).ok_or_else(|| analyzers::unknown_analyzer(id.as_ref()))
            }
            "open_audio_file" => self.open_audio_file(&args),
            "close_source" => {
                self.state.audio.clear();
                self.name.clear();
                self.source_path = None;
                self.source_kind = SourceKind::File;
                self.source_storage = SourceStorage::Embedded;
                self.synth = None;
                self.results.clear();
                self.window = (0.0, 0.0);
                self.view = (0.0, 0.0);
                Ok(json!({ "source": null }))
            }
            "render_synth" => self.render_synth(&args),
            "get_graph" => self.get_graph(&args),
            "list_nodes" => self.list_nodes(&args),
            "get_node" => self.get_node(&args),
            "set_analysis_graph" => self.set_analysis_graph(&args),
            "run_analysis_graph" => self.run_analysis_graph(&args),
            "save_project" => self.save_project(&args),
            "open_project" => self.open_project(&args),
            "new_project" => self.new_project(),
            "set_filter_graph" => self.set_filter_graph(&args),
            "open_tool" => self.open_tool(&args),
            "close_tool" => self.close_tool(&args),
            "run_analysis" => self.run_analysis(&args),
            "compare_analysis" => self.compare_analysis(&args),
            "export_analysis" => self.export_analysis(&args),
            "export_all" => self.export_all(&args),
            "export_audio" => self.export_audio(&args),
            "export_chart" => Err(
                "`export_chart` needs the rendered canvas — start Hey Listen and point the \
                 bridge at it, or use `export_analysis` for the data"
                    .to_string(),
            ),
            "set_analysis_window" => {
                let start = number(&args, "start")?;
                let end = number(&args, "end")?;
                let (a, b) = clamp_span(start, end, self.duration());
                self.window = (a, b);
                Ok(json!({ "window": { "start": a, "end": b } }))
            }
            "set_view" => {
                let start = number(&args, "start")?;
                let end = number(&args, "end")?;
                let (a, b) = clamp_span(start, end, self.duration());
                self.view = (a, b);
                Ok(json!({ "view": { "start": a, "end": b } }))
            }
            "set_shared_params" => {
                let params = args.get("params").ok_or("`params` is required")?;
                merge_params(&mut self.params, params)?;
                Ok(json!({ "params": serde_json::to_value(&self.params).unwrap_or(Value::Null) }))
            }
            "set_tool_options" => {
                let tool = analyzer(&args, "tool")?;
                let options = args
                    .get("options")
                    .and_then(Value::as_object)
                    .ok_or("`options` is required")?;
                let entry = self.options.entry(tool).or_default();
                merge_options(entry, tool, options)?;
                Ok(json!({
                    "tool": tool,
                    "options": self.options_for(tool),
                }))
            }
            "list_output_devices" => Ok(serde_json::to_value(
                crate::audio::playback::list_output_devices(),
            )
            .unwrap_or(Value::Null)),
            "list_input_devices" => {
                let devices =
                    crate::audio::capture::list_devices().map_err(|err| err.to_string())?;
                Ok(serde_json::to_value(devices).unwrap_or(Value::Null))
            }
            "list_processes" => {
                let processes =
                    crate::audio::capture::list_processes().map_err(|err| err.to_string())?;
                Ok(serde_json::to_value(processes).unwrap_or(Value::Null))
            }
            // Themes are chrome (app-level); headless has no webview to run the registry,
            // so it reports the bundled themes from `crate::themes`. Reading/writing the
            // active theme (and installed files) needs the app.
            "list_themes" => Ok(json!({
                "themes": crate::themes::builtin_summaries(),
                "installed": false,
                "active": Value::Null,
                "note": "headless lists the bundled themes; installed themes and the active mode need the app",
            })),
            "get_theme" => match args.get("id").and_then(Value::as_str) {
                Some(id) => crate::themes::builtin_summary(id)
                    .map(|theme| json!({ "theme": theme }))
                    .ok_or_else(|| format!("unknown bundled theme: {id}")),
                None => Err(
                    "reading the active theme needs the app — pass an explicit `id`".to_string(),
                ),
            },
            other => Err(format!(
                "`{other}` requires the app — headless mode runs the compute + project \
                 tools (open a source, run analyzers, compare against a project file, \
                 save/load projects). Start Hey Listen and point the bridge at it for the \
                 full surface."
            )),
        }
    }
}

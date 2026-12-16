//! Headless project-file tools: `save_project` / `open_project` / `new_project`.
//!
//! The binary format is Rust-owned ([`crate::project`]), so the headless session can
//! write a real `.heyl` without a webview. It fills `META`/`SETUP` from the session
//! (source, shared params, per-tool options, window/view, filter) and accepts the
//! annotations (`annotations`) the caller supplies. `LAYOUT` is empty: there is no
//! Workbench in headless mode, so there is nothing to restore.
//!
//! `embedSource: false` writes a **reference** project: the `SOURCE` descriptor keeps
//! the file path and the `DATA` section is empty. `open_project` (and the GUI loader)
//! decodes the referenced file again on load — useful when a batch produces hundreds
//! of annotation projects and embedding every recording would be wasteful.

use std::collections::BTreeMap;
use std::fs::File;
use std::path::Path;

use serde_json::{json, Map, Value};

use crate::audio::analysis::{canonical_option_key, ToolOptions};
use crate::audio::analysis_graph::AnalysisGraphSpec;
use crate::audio::analyzers::ToolId;
use crate::project::{
    read_project, write_project_atomic, AnalysisSetup, AnalysisWindow, Annotation, SaveProject,
    SourceDescriptor, SourceKind, SourceStorage,
};

use super::args::{default_params, restore_options};
use super::HeadlessSession;

impl HeadlessSession {
    /// Write the session's current project to `path`.
    ///
    /// Arguments: `path` (required), `name`, `annotations` (an array of `Annotation` objects;
    /// `id`/`createdMs`/`updatedMs` default harmlessly), `openTools` (tool ids to
    /// restore when the app opens the file), and `storage` ([`SourceStorage`]; the legacy
    /// `embedSource` boolean is still accepted when `storage` is absent).
    pub(super) fn save_project(&mut self, args: &Value) -> Result<Value, String> {
        let path = args
            .get("path")
            .and_then(Value::as_str)
            .ok_or("`path` is required")?
            .to_string();
        let now = crate::recent::now_ms();
        let name = args
            .get("name")
            .and_then(Value::as_str)
            .map(str::to_string)
            .or_else(|| {
                Path::new(&path)
                    .file_stem()
                    .and_then(|stem| stem.to_str())
                    .map(str::to_string)
            })
            .unwrap_or_else(|| "Untitled project".to_string());
        let annotations: Vec<Annotation> =
            crate::project::annotations::parse_annotations(args.get("annotations"), now)?;
        let open_tools = args
            .get("openTools")
            .and_then(Value::as_array)
            .map(|items| {
                items
                    .iter()
                    .filter_map(Value::as_str)
                    .filter_map(|id| id.parse().ok())
                    .collect()
            })
            .unwrap_or_else(|| self.open_tools.clone());
        let storage = match super::session::storage_arg(args)? {
            Some(storage) => storage,
            // The deprecated alias applies only when `storage` is absent.
            None => match args.get("embedSource").and_then(Value::as_bool) {
                Some(false) => SourceStorage::Linked,
                Some(true) => SourceStorage::Embedded,
                // Neither named: re-save the project in the mode it was opened with.
                None => self.source_storage,
            },
        };
        let setup = self.analysis_setup(open_tools.clone());
        self.open_tools = open_tools;
        // The mode is written into the descriptor before the save, so the file records how
        // its audio is stored and the writer's embedding decision matches it.
        let mut source = self.source_descriptor();
        // A session with no source has no audio to persist.
        let storage = if source.is_some() {
            storage
        } else {
            SourceStorage::Embedded
        };
        if let Some(source) = source.as_mut() {
            source.storage = storage;
        }
        let embedded = source
            .as_ref()
            .is_none_or(|source| source.storage == SourceStorage::Embedded);
        if !embedded
            && source
                .as_ref()
                .and_then(|source| source.path.as_deref())
                .is_none()
        {
            return Err(
                "a linked project needs a file source with a path — a synth or capture \
                 cannot be linked"
                    .to_string(),
            );
        }
        let annotations_len = annotations.len();

        // Snapshot the PCM under a short lock and release it before the disk write, so a
        // slow save cannot stall live capture (audit P2 #4).
        let pcm = if embedded {
            self.state.audio.snapshot_source()
        } else {
            None
        };
        {
            let save = SaveProject {
                name: name.clone(),
                created_ms: None,
                source,
                setup,
                // No Workbench in headless mode; only the installed analysis graph is
                // persisted (`LAYOUT.graphs.analysis`, M48.E.2).
                layout: json!({
                    "dockview": Value::Null,
                    "graphs": self.layout_graphs(),
                    "popouts": [],
                }),
                results: self.results.clone(),
                annotations,
                compare: self.state.saved_comparisons(),
                pcm: pcm.as_ref(),
            };
            // Atomic: a failed save cannot truncate the previous project (audit P1 #1).
            write_project_atomic(Path::new(&path), &save, now)
                .map_err(|err| format!("could not write {path}: {err}"))?;
        }

        self.project_path = Some(path.clone());
        self.project_name = Some(name.clone());
        self.source_storage = storage;
        Ok(json!({
            "path": path,
            "name": name,
            "embedded": embedded,
            "storage": storage,
            "annotations": annotations_len,
        }))
    }

    /// Load a `.heyl` project into the session: source PCM (or the referenced file),
    /// shared params, per-tool options, and the window/view.
    pub(super) fn open_project(&mut self, args: &Value) -> Result<Value, String> {
        let path = args
            .get("path")
            .and_then(Value::as_str)
            .ok_or("`path` is required")?;
        let mut file = File::open(path).map_err(|err| format!("could not open {path}: {err}"))?;
        let loaded = read_project(&mut file).map_err(|err| err.to_string())?;

        let pcm = loaded.pcm.clone().or_else(|| {
            crate::project::decode_reference(loaded.source.as_ref(), Path::new(path).parent())
        });
        self.state.audio.set_source(pcm);
        self.state.audio.set_filter(None);
        // The saved analysis graph lives in `LAYOUT.graphs.analysis` (M48.E.2).
        self.analysis = loaded
            .layout
            .get("graphs")
            .and_then(|graphs| graphs.get("analysis"))
            .filter(|value| !value.is_null())
            .map(|value| serde_json::from_value::<AnalysisGraphSpec>(value.clone()))
            .transpose()
            .map_err(|err| format!("invalid LAYOUT.graphs.analysis: {err}"))?;
        // The loaded project's saved comparisons (M25.C) become the session's snapshots;
        // headless has no compare view, but a later save keeps them.
        self.state.replace_saved_comparisons(loaded.compare.clone());
        // Its cached analyzer results (`RESULTS`) were computed for the source and filter
        // this project carries, which are the ones installed just above, so they seed the
        // session cache as-is — exactly what the GUI's `seedResults` does on load.
        self.results = loaded.results.clone();

        self.params = loaded.setup.shared;
        self.options.clear();
        for (tool, values) in &loaded.setup.tool_options {
            // A GUI save stores every tool option, including display-only keys
            // (`showMean`, `logFreq`, …). The engine only takes canonical engine keys;
            // ignore the rest instead of failing to open the project.
            let patch: Map<String, Value> = values
                .iter()
                .filter(|(key, _)| canonical_option_key(key).is_some())
                .map(|(key, value)| (key.clone(), json!(value)))
                .collect();
            let mut options = ToolOptions::default();
            restore_options(&mut options, *tool, &patch)?;
            self.options.insert(*tool, options);
        }

        let window = (loaded.setup.window.start_secs, loaded.setup.window.end_secs);
        let view = (loaded.setup.view.start_secs, loaded.setup.view.end_secs);
        self.window = window;
        self.view = view;
        self.open_tools = loaded.setup.open_tools.clone();
        self.name = loaded.meta.name.clone();
        self.project_name = Some(loaded.meta.name);
        self.project_path = Some(path.to_string());
        self.synth = loaded
            .source
            .as_ref()
            .and_then(|source| source.graph.clone());
        self.source_path = loaded
            .source
            .as_ref()
            .and_then(|source| source.path.clone());
        self.source_kind = loaded
            .source
            .as_ref()
            .map_or(SourceKind::File, |source| source.kind);
        self.source_storage = loaded
            .source
            .as_ref()
            .map_or(SourceStorage::Embedded, |source| source.storage);
        Ok(self.get_state())
    }

    /// Reset the session to an empty project (the headless `new_project`).
    pub(super) fn new_project(&mut self) -> Result<Value, String> {
        self.state.audio.clear();
        self.state.audio.set_filter(None);
        self.state.clear_saved_comparisons();
        self.params = default_params();
        self.options.clear();
        self.window = (0.0, 0.0);
        self.view = (0.0, 0.0);
        self.synth = None;
        self.analysis = None;
        self.source_path = None;
        self.source_kind = SourceKind::File;
        self.source_storage = SourceStorage::Embedded;
        self.results.clear();
        self.project_path = None;
        self.project_name = None;
        self.open_tools.clear();
        self.name.clear();
        Ok(self.get_state())
    }

    /// The `LAYOUT.graphs` map: the installed analysis graph when there is one.
    fn layout_graphs(&self) -> Value {
        match &self.analysis {
            Some(spec) => json!({ "analysis": spec }),
            None => json!({}),
        }
    }

    /// The `SETUP` section for the current session.
    fn analysis_setup(&self, open_tools: Vec<ToolId>) -> AnalysisSetup {
        let filter_enabled = self
            .state
            .audio
            .filter
            .lock()
            .unwrap_or_else(|poison| poison.into_inner())
            .is_some();
        AnalysisSetup {
            shared: self.params.clone(),
            tool_options: self
                .options
                .iter()
                .map(|(tool, options)| (*tool, numeric_options(options)))
                .collect(),
            open_tools,
            window: AnalysisWindow {
                start_secs: self.window.0,
                end_secs: self.window.1,
            },
            view: AnalysisWindow {
                start_secs: self.view.0,
                end_secs: self.view.1,
            },
            filter_enabled,
        }
    }

    /// The `SOURCE` section: the opened file, or the rendered synth graph.
    fn source_descriptor(&self) -> Option<SourceDescriptor> {
        if let Some(path) = &self.source_path {
            return Some(SourceDescriptor {
                kind: SourceKind::File,
                path: Some(path.clone()),
                ..Default::default()
            });
        }
        self.synth.as_ref().map(|graph| SourceDescriptor {
            kind: SourceKind::Synth,
            graph: Some(graph.clone()),
            ..Default::default()
        })
    }
}

/// The engine option values as the project's numeric map (dropping unset fields).
pub(super) fn numeric_options(
    options: &crate::audio::analysis::ToolOptions,
) -> BTreeMap<String, f64> {
    serde_json::to_value(options)
        .ok()
        .and_then(|value| value.as_object().cloned())
        .map(|map| {
            map.into_iter()
                .filter_map(|(key, value)| value.as_f64().map(|number| (key, number)))
                .collect()
        })
        .unwrap_or_default()
}

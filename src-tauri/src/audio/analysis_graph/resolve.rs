//! Resolving a node's keyed params into the engine's concrete setup (M48.B.4).
//!
//! Defaults come from the project's shared UI state (the same timeline window, shared
//! params and per-tool options the GUI pushes): the window falls back to the whole
//! source, and each node's own params overlay that base. All parsing and validation of
//! shared params, tool options, the window and result shaping goes through
//! [`crate::audio::analysis::setup`] — never a second option table.

use std::collections::HashMap;

use serde_json::{Map, Value};

use crate::audio::analysis::setup::{self, OutputMode};
use crate::audio::analysis::{canonical_option_key, compare, SharedParams, ToolOptions};
use crate::audio::analyzers::AnalyzerId;
use crate::state::WindowState;

use super::error::AnalysisGraphError;

/// One node ready to evaluate: the resolved window, shared params, tool options and
/// result shaping (everything [`crate::audio::analysis::run_window`] and its shaper need).
pub(super) struct ResolvedNode {
    pub id: String,
    pub start: f64,
    pub end: f64,
    pub params: SharedParams,
    pub options: ToolOptions,
    pub output: OutputMode,
}

/// The project-level defaults a graph node inherits.
pub(super) struct ProjectSetup {
    ui: HashMap<String, Value>,
    params: SharedParams,
    window: (f64, f64),
    duration: f64,
}

impl ProjectSetup {
    /// Read the project's current window, shared params and option map from `state.ui`.
    pub(super) fn read(state: &WindowState) -> Self {
        let duration = compare::source_shape(state)
            .map(|shape| shape.duration)
            .unwrap_or(0.0);
        let ui = state.ui_snapshot();
        let params = ui
            .get("params")
            .and_then(|value| serde_json::from_value::<SharedParams>(value.clone()).ok())
            .unwrap_or_else(setup::default_params);
        let window = setup::ui_window(&ui, duration);
        Self {
            ui,
            params,
            window,
            duration,
        }
    }

    /// The effective analysis window (source seconds) this project state resolves to.
    pub(super) fn window(&self) -> (f64, f64) {
        self.window
    }

    /// The shared analysis params this project state resolves to.
    pub(super) fn params(&self) -> &SharedParams {
        &self.params
    }

    /// Resolve one analyzer node's keyed params over the project defaults.
    pub(super) fn resolve(
        &self,
        id: &str,
        tool: AnalyzerId,
        node_params: &Map<String, Value>,
    ) -> Result<ResolvedNode, AnalysisGraphError> {
        let args = Value::Object(node_params.clone());

        // The window defaults to the project's current timeline window; the node's own
        // `start`/`end` override it (clamped to the source).
        let ((start, end), _) = setup::effective_window(self.window, &args, self.duration);

        let mut params = self.params.clone();
        setup::apply_shared_params(&mut params, node_params)
            .map_err(|error| node_error(id, error))?;

        // Per-tool options: resolved catalog defaults, overlaid with the project's stored
        // options for this tool, then the node's own option overrides.
        let ui_options = self
            .ui
            .get("toolOptions")
            .and_then(|value| value.get(tool.as_ref()))
            .and_then(Value::as_object)
            .map(option_map)
            .unwrap_or_default();
        let mut stored = ToolOptions::default();
        setup::restore_options(&mut stored, tool, &ui_options)
            .map_err(|error| node_error(id, error))?;
        let mut options =
            setup::resolved_options(tool, Some(&stored)).map_err(|error| node_error(id, error))?;
        let node_options = option_map(node_params);
        setup::merge_options(&mut options, tool, &node_options)
            .map_err(|error| node_error(id, error))?;

        // `output_mode` reads only the shaping keys and ignores the others.
        let output = setup::output_mode(&args).map_err(|error| node_error(id, error))?;

        Ok(ResolvedNode {
            id: id.to_string(),
            start,
            end,
            params,
            options,
            output,
        })
    }
}

/// The engine-option subset of a keyed param/option map (one canonical key table).
fn option_map(map: &Map<String, Value>) -> Map<String, Value> {
    map.iter()
        .filter(|(key, _)| canonical_option_key(key.as_str()).is_some())
        .map(|(key, value)| (key.clone(), value.clone()))
        .collect()
}

/// Map the shared resolver's error text onto the graph error variants.
fn node_error(id: &str, error: String) -> AnalysisGraphError {
    if error.contains("must be between") {
        AnalysisGraphError::ParamOutOfRange(format!("node '{id}': {error}"))
    } else {
        AnalysisGraphError::BadParamValue(format!("node '{id}': {error}"))
    }
}

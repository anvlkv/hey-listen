//! Analysis-graph commands: the single `run_analysis_graph` entry point (M48.E).
//!
//! Thin adapter over [`crate::audio::analysis_graph`]: it runs the graph over the
//! window's current state on the blocking pool and shapes the result into the same JSON
//! envelope the headless MCP `run_analysis_graph` returns, so the frontend renders
//! visualizer tabs identically.

use serde::Deserialize;
use serde_json::Value;
use tauri::WebviewWindow;

use crate::audio::analysis::{Axis, PointSelection, Shape};
use crate::audio::analysis_graph::{self, AnalysisGraphError, AnalysisGraphSpec};
use crate::commands::analysis::FinishOnDrop;
use crate::state::window_state;

/// One `run_analysis_graph` request: the graph plus an optional global response bound.
///
/// `shape` is the same `summary` / `compact` / `full` axis `run_analysis` uses. It is
/// **absent** for the app's own Run button (the visualizer tabs read each node's own
/// shaping); the MCP bridge sets it, defaulting to `compact`, so an agent's response is
/// bounded exactly like `run_analysis`.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalysisGraphRun {
    pub graph: AnalysisGraphSpec,
    /// `summary` / `compact` / `full`; absent = the node's own shaping.
    #[serde(default)]
    pub shape: Option<Shape>,
    /// Decimate the raw arrays of a `full` result to at most this many points.
    #[serde(default)]
    pub max_points: Option<usize>,
    /// How `max_points` picks kept points (default `poi`).
    #[serde(default)]
    pub max_points_mode: Option<PointSelection>,
    /// Spell a uniform `times` axis as `{ start, hop, length, end }` instead of an array.
    #[serde(default)]
    pub compact_axis: Option<bool>,
    /// Transient run token for `cancel_analysis` (`0` = no cancellation).
    #[serde(default)]
    pub request_id: u64,
}

/// Run an analysis graph over the window's current source and analysis window.
///
/// A graph with no visualizer is valid (compute-only). The response envelope is
/// `{ graph, window, params, nodes, rhai, visualizers }`, matching the headless MCP
/// response (`nodes`: analyzer envelopes, `rhai`: Rhai node ports, `visualizers`:
/// renderable sink outputs).
#[tauri::command]
pub async fn run_analysis_graph(
    window: WebviewWindow,
    request: AnalysisGraphRun,
) -> Result<Value, AnalysisGraphError> {
    let state = window_state(&window);
    let cancel = state.analysis_cancels.begin(request.request_id);
    tauri::async_runtime::spawn_blocking(move || {
        let AnalysisGraphRun {
            graph,
            shape,
            max_points,
            max_points_mode,
            compact_axis,
            request_id,
        } = request;
        let _finished = FinishOnDrop {
            state: state.as_ref(),
            request_id,
        };
        let output = analysis_graph::run_with_cancel(&graph, &state, &cancel)?;
        let axis = if compact_axis.unwrap_or(false) {
            Axis::Compact
        } else {
            Axis::Array
        };
        Ok(match shape {
            Some(shape) => analysis_graph::response_envelope_bounded_for_state(
                &graph,
                &output,
                &state,
                shape,
                max_points,
                max_points_mode.unwrap_or_default(),
                axis,
            ),
            None => analysis_graph::response_envelope_for_state(&graph, &output, &state),
        })
    })
    .await
    .map_err(|err| AnalysisGraphError::Analysis(err.to_string()))?
}

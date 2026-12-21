//! The JSON response envelope of a computed analysis graph (M48.E).
//!
//! Two callers share one shape so the frontend and the agent agree on the fields:
//! analyzers carry `{ kind, edgeType, summary, result? }`, Rhai nodes `{ ports }`, and
//! visualizer sinks `{ kind, edgeType, value? }`, all keyed by node id. The app command
//! keeps the full node-shaped result (the visualizer chart needs the arrays); the
//! headless MCP passes an [`OutputMode`] so an agent bounds the response exactly like
//! `run_analysis` (compact by default, `summaryOnly` / `includeData` / `maxPoints`).

use std::collections::HashMap;

use serde_json::{json, Map, Value};

use crate::audio::analysis::setup::OutputMode;
use crate::audio::analysis::{shape_result_with_selection, Shape, SharedParams};

use super::run::{AnalysisGraphOutput, ExportOutput, NodeOutput, RhaiNodeOutput, VisualizerOutput};
use super::AnalysisGraphSpec;

/// The wire shape of one analyzer node: its kind, typed edge, canonical summary and
/// shaped result — the same summary/result pair a single `run_analysis` reports.
fn node_envelope(kind: &str, node: &NodeOutput, mode: Option<&OutputMode>) -> Value {
    let mut envelope = json!({
        "kind": kind,
        "edgeType": &node.edge_type,
        "summary": &node.summary,
    });
    let shaped = match mode {
        Some(mode) => shape_result_with_selection(
            &node.result,
            mode.shape,
            mode.max_points,
            mode.axis,
            mode.point_selection,
            mode.preview_records,
        ),
        None => node.shaped.clone(),
    };
    if let Some(shaped) = shaped {
        envelope["result"] = shaped.clone();
    }
    envelope
}

/// The wire shape of one Rhai node: its output ports, each with its declared edge type.
fn rhai_envelope(node: &RhaiNodeOutput) -> Value {
    let ports: Vec<Value> = node
        .ports
        .iter()
        .map(|port| {
            json!({
                "name": port.name,
                "edgeType": &port.edge_type,
                "value": &port.value,
            })
        })
        .collect();
    json!({ "ports": ports, "console": node.console })
}

/// The wire shape of one visualizer sink: its renderer kind, edge type and value. The
/// value is the full upstream data the chart draws, so it is only included when the
/// caller wants it (the app chart always does; a bounded agent response omits it).
fn visualizer_envelope(visualizer: &VisualizerOutput, mode: Option<&OutputMode>) -> Value {
    let mut envelope = json!({
        "kind": visualizer.kind,
        "edgeType": &visualizer.edge_type,
    });
    let include = match mode {
        Some(mode) => mode.shape == Shape::Full,
        None => true,
    };
    if include {
        envelope["value"] = visualizer.value.clone();
    }
    envelope
}

/// The wire shape of one export sink: the resolved file path, format and byte count.
fn export_envelope(export: &ExportOutput) -> Value {
    json!({
        "path": export.path,
        "format": export.format,
        "bytes": export.bytes,
    })
}

fn build_envelope(
    spec: &AnalysisGraphSpec,
    output: &AnalysisGraphOutput,
    window: (f64, f64),
    params: &SharedParams,
    mode: Option<&OutputMode>,
) -> Value {
    let kinds: HashMap<&str, &str> = spec
        .nodes
        .iter()
        .map(|node| (node.id.as_str(), node.kind.as_str()))
        .collect();
    let nodes: Map<String, Value> = output
        .nodes
        .iter()
        .map(|(id, node)| {
            let kind = kinds.get(id.as_str()).copied().unwrap_or("");
            (id.clone(), node_envelope(kind, node, mode))
        })
        .collect();
    let rhai: Map<String, Value> = output
        .rhai
        .iter()
        .map(|(id, node)| (id.clone(), rhai_envelope(node)))
        .collect();
    let visualizers: Map<String, Value> = output
        .visualizers
        .iter()
        .map(|(id, visualizer)| (id.clone(), visualizer_envelope(visualizer, mode)))
        .collect();
    let exports: Map<String, Value> = output
        .exports
        .iter()
        .map(|(id, export)| (id.clone(), export_envelope(export)))
        .collect();
    json!({
        "graph": "analysis",
        "window": { "start": window.0, "end": window.1 },
        "params": serde_json::to_value(params).unwrap_or(Value::Null),
        "nodes": Value::Object(nodes),
        "rhai": Value::Object(rhai),
        "visualizers": Value::Object(visualizers),
        "exports": Value::Object(exports),
    })
}

/// Shape a full graph run into the app-side envelope (full node-shaped results).
pub fn response_envelope(
    spec: &AnalysisGraphSpec,
    output: &AnalysisGraphOutput,
    window: (f64, f64),
    params: &SharedParams,
) -> Value {
    build_envelope(spec, output, window, params, None)
}

/// Shape a full graph run into a bounded agent envelope: `mode` re-shapes each analyzer
/// result (compact by default) and omits the visualizer value unless `includeData`.
pub(crate) fn response_envelope_bounded(
    spec: &AnalysisGraphSpec,
    output: &AnalysisGraphOutput,
    window: (f64, f64),
    params: &SharedParams,
    mode: &OutputMode,
) -> Value {
    build_envelope(spec, output, window, params, Some(mode))
}

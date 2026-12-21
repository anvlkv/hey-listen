//! The analysis-graph compute entry (M48.B.4, M48.C).
//!
//! [`run`] validates the spec, resolves each analyzer node's keyed params into the
//! engine's setup (window, shared params, tool options, shaping), evaluates every node
//! in dependency order — analyzers through [`crate::audio::analysis::run_window`], Rhai
//! nodes through the sandboxed engine over the shaped outputs of their upstream nodes,
//! and visualizer sinks from their single upstream input — returning each analyzer's
//! typed result, each Rhai node's typed port values and each sink's renderable output.

use std::collections::HashMap;

use rhai::{Array, Dynamic};
use serde_json::{json, Map as JsonMap, Value};

use crate::audio::analysis::{self, AnalysisResult, Cancel, ResultSummary};
use crate::audio::analyzers::{family_of, AnalyzerId};
use crate::state::WindowState;

use super::compile::{compile_with, CompiledNode, NodeKind};
use super::error::AnalysisGraphError;
use super::export::{resolve_path, write_output};
use super::resolve::{ProjectSetup, ResolvedNode};
use super::rhai::{collect_outputs, eval_dynamic, json_to_dynamic};
use super::visualizer::{visualizer_edge_type, VisualizerKind};
use super::{analyzer_axis, AnalysisGraphSpec, EdgeType};
use crate::export::ExportFormat;

/// The output of one analysis-graph run: one [`NodeOutput`] per analyzer node, one
/// [`RhaiNodeOutput`] per Rhai node and one [`VisualizerOutput`] per visualizer sink,
/// keyed by node id.
#[derive(Debug, Clone)]
pub struct AnalysisGraphOutput {
    pub nodes: HashMap<String, NodeOutput>,
    pub rhai: HashMap<String, RhaiNodeOutput>,
    pub visualizers: HashMap<String, VisualizerOutput>,
    pub exports: HashMap<String, ExportOutput>,
}

/// One export sink's written file: its resolved path, format and byte count.
#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportOutput {
    pub path: String,
    pub format: ExportFormat,
    pub bytes: usize,
}

/// One analyzer node's computed result.
///
/// The full typed [`AnalysisResult`] is kept (so later Rhai / visualizer nodes can read
/// the typed payload), alongside its canonical summary and its shaped JSON view — the
/// data a downstream node sees, bounded by the node's `summaryOnly` / `includeData` /
/// `maxPoints` / `axis` params.
#[derive(Debug, Clone)]
pub struct NodeOutput {
    pub edge_type: EdgeType,
    pub result: AnalysisResult,
    pub summary: ResultSummary,
    pub shaped: Option<Value>,
}

/// One output port value produced by a Rhai node.
#[derive(Debug, Clone)]
pub struct RhaiPortOutput {
    pub name: String,
    pub edge_type: EdgeType,
    pub value: Value,
}

/// A Rhai node's result: one shaped JSON value per declared output port.
#[derive(Debug, Clone)]
pub struct RhaiNodeOutput {
    pub ports: Vec<RhaiPortOutput>,
    /// `print` / `debug` lines the script emitted during this run.
    pub console: Vec<String>,
}

/// A visualizer sink's renderable output: which chart renderer to draw, the edge type
/// of the data it received, and the shaped value the frontend renders.
#[derive(Debug, Clone)]
pub struct VisualizerOutput {
    pub kind: VisualizerKind,
    pub edge_type: EdgeType,
    pub value: Value,
}

/// Validate and run `spec` over the project's current source and window.
///
/// Validation, script compilation and every analyzer node's param resolution happen
/// before the first (expensive) analysis, so a malformed graph fails without computing
/// anything.
pub fn run(
    spec: &AnalysisGraphSpec,
    state: &WindowState,
) -> Result<AnalysisGraphOutput, AnalysisGraphError> {
    run_with_cancel(spec, state, &Cancel::never())
}

/// [`run`] with a cancellation token checked between nodes and inside each analyzer run.
pub fn run_with_cancel(
    spec: &AnalysisGraphSpec,
    state: &WindowState,
    cancel: &Cancel,
) -> Result<AnalysisGraphOutput, AnalysisGraphError> {
    let base_dir = project_dir(state);
    let compiled = compile_with(spec, base_dir.as_deref())?;
    let project = ProjectSetup::read(state);
    let index: HashMap<&str, usize> = compiled
        .iter()
        .enumerate()
        .map(|(position, entry)| (entry.node.id.as_str(), position))
        .collect();

    let mut resolved: Vec<Option<ResolvedNode>> = Vec::with_capacity(compiled.len());
    for entry in &compiled {
        match &entry.kind {
            NodeKind::Analyzer { tool, .. } => {
                let node = project.resolve(entry.node.id.as_str(), *tool, &entry.node.params)?;
                resolved.push(Some(node));
            }
            NodeKind::Rhai(_) | NodeKind::Visualizer(_) | NodeKind::Export(_) => {
                resolved.push(None)
            }
        }
    }

    let mut nodes: HashMap<String, NodeOutput> = HashMap::with_capacity(compiled.len());
    let mut rhai_outputs: HashMap<String, RhaiNodeOutput> = HashMap::new();
    let mut visualizers: HashMap<String, VisualizerOutput> = HashMap::new();
    let mut exports: HashMap<String, ExportOutput> = HashMap::new();

    for (position, entry) in compiled.iter().enumerate() {
        cancel
            .check()
            .map_err(|error| AnalysisGraphError::Analysis(error.to_string()))?;
        match &entry.kind {
            NodeKind::Analyzer { tool, .. } => {
                let node = resolved[position].as_ref().expect("analyzer node resolved");
                let result = analysis::run_window_with(
                    state,
                    *tool,
                    node.start,
                    node.end,
                    &node.params,
                    &node.options,
                    cancel,
                    &|_, _| {},
                )
                .map_err(|error| {
                    AnalysisGraphError::Analysis(format!("node '{}': {error}", node.id))
                })?;
                let summary = analysis::summarize(&result);
                let shaped = analysis::shape_result_with_selection(
                    &result,
                    node.output.shape,
                    node.output.max_points,
                    node.output.axis,
                    node.output.point_selection,
                    node.output.preview_records,
                );
                nodes.insert(
                    entry.node.id.clone(),
                    NodeOutput {
                        edge_type: edge_type(*tool),
                        result,
                        summary,
                        shaped,
                    },
                );
            }
            NodeKind::Rhai(rhai) => {
                // One argument per declared input port; an unconnected input is unit.
                let mut args: Array = vec![Dynamic::UNIT; rhai.inputs.len()];
                for edge in &spec.edges {
                    if edge.to != entry.node.id {
                        continue;
                    }
                    let source = &compiled[index[edge.from.as_str()]];
                    let value = input_json(source, edge.from_port, &nodes, &rhai_outputs);
                    if let Some(slot) = args.get_mut(edge.to_port) {
                        *slot = json_to_dynamic(&value);
                    }
                }
                let (returned, console) = eval_dynamic(rhai, args)?;
                let values = collect_outputs(rhai, returned)?;
                let ports = rhai
                    .outputs
                    .iter()
                    .zip(values)
                    .map(|(port, value)| RhaiPortOutput {
                        name: port.name.clone(),
                        edge_type: port.edge_type.clone(),
                        value,
                    })
                    .collect();
                rhai_outputs.insert(entry.node.id.clone(), RhaiNodeOutput { ports, console });
            }
            NodeKind::Visualizer(kind) => {
                let edge = spec
                    .edges
                    .iter()
                    .find(|edge| edge.to == entry.node.id)
                    .expect("validated visualizer has one input edge");
                let source_position = index[edge.from.as_str()];
                let source = &compiled[source_position];
                let value = visualizer_input_json(
                    source,
                    source_position,
                    edge.from_port,
                    &resolved,
                    &nodes,
                    &rhai_outputs,
                );
                let edge_type = source
                    .output_edge_type(edge.from_port)
                    .unwrap_or_else(|| visualizer_edge_type(*kind));
                visualizers.insert(
                    entry.node.id.clone(),
                    VisualizerOutput {
                        kind: *kind,
                        edge_type,
                        value,
                    },
                );
            }
            NodeKind::Export(export) => {
                let edge = spec
                    .edges
                    .iter()
                    .find(|edge| edge.to == entry.node.id)
                    .expect("validated export has one input edge");
                let source = &compiled[index[edge.from.as_str()]];
                let value = input_json(source, edge.from_port, &nodes, &rhai_outputs);
                let base = project_dir(state);
                let path = resolve_path(&export.path, base.as_deref());
                let bytes = write_output(&path, export.format, &value)?;
                exports.insert(
                    entry.node.id.clone(),
                    ExportOutput {
                        path: path.display().to_string(),
                        format: export.format,
                        bytes,
                    },
                );
            }
        }
    }
    Ok(AnalysisGraphOutput {
        nodes,
        rhai: rhai_outputs,
        visualizers,
        exports,
    })
}

/// The value a visualizer sink renders: a chart needs the analyzer's **full** result
/// arrays, regardless of the node's `summaryOnly` / `includeData` shaping (only the
/// node's `maxPoints` still thins it). A Rhai source keeps its script-returned port
/// value.
fn visualizer_input_json(
    source: &CompiledNode,
    source_position: usize,
    from_port: usize,
    resolved: &[Option<ResolvedNode>],
    nodes: &HashMap<String, NodeOutput>,
    rhai: &HashMap<String, RhaiNodeOutput>,
) -> Value {
    if !matches!(&source.kind, NodeKind::Analyzer { .. }) {
        return input_json(source, from_port, nodes, rhai);
    }
    let node = &nodes[&source.node.id];
    let output = resolved[source_position]
        .as_ref()
        .map(|resolved| &resolved.output);
    let max_points = output.and_then(|output| output.max_points);
    let selection = output
        .map(|output| output.point_selection)
        .unwrap_or_default();
    let Some(full) = analysis::shape_result_with_selection(
        &node.result,
        analysis::Shape::Full,
        max_points,
        analysis::Axis::Array,
        selection,
        0,
    ) else {
        return Value::Null;
    };
    // A multi-port analyzer (noteMetrics) exposes named sub-result fields.
    if source.output_count() > 1 {
        if let Some(name) = source.output_port_name(from_port) {
            if let Some(field) = full.get(name) {
                return field.clone();
            }
        }
    }
    full
}

/// The JSON value a downstream node reads from output port `from_port` of `source`.
fn input_json(
    source: &CompiledNode,
    from_port: usize,
    nodes: &HashMap<String, NodeOutput>,
    rhai: &HashMap<String, RhaiNodeOutput>,
) -> Value {
    match &source.kind {
        NodeKind::Analyzer { .. } => {
            let node = &nodes[&source.node.id];
            let Some(shaped) = &node.shaped else {
                return summary_value(&node.summary);
            };
            // A multi-port analyzer (noteMetrics) exposes named sub-result fields.
            if source.output_count() > 1 {
                if let Some(name) = source.output_port_name(from_port) {
                    if let Some(field) = shaped.get(name) {
                        return field.clone();
                    }
                }
            }
            shaped.clone()
        }
        NodeKind::Rhai(_) => rhai
            .get(&source.node.id)
            .and_then(|node| node.ports.get(from_port))
            .map(|port| port.value.clone())
            .unwrap_or(Value::Null),
        NodeKind::Visualizer(_) | NodeKind::Export(_) => Value::Null,
    }
}

/// The project directory from the window's UI snapshot, used to resolve relative export
/// paths (and relative Rhai script files).
fn project_dir(state: &WindowState) -> Option<std::path::PathBuf> {
    state
        .ui_snapshot()
        .get("project")
        .and_then(|project| project.get("path"))
        .and_then(Value::as_str)
        .filter(|path| !path.is_empty())
        .and_then(|path| {
            std::path::Path::new(path)
                .parent()
                .map(std::path::Path::to_path_buf)
        })
}

/// The value a `summaryOnly` upstream feeds: the summary as a Rhai map.
fn summary_value(summary: &ResultSummary) -> Value {
    let values: JsonMap<String, Value> = summary
        .items
        .iter()
        .map(|item| (item.key.clone(), Value::from(item.value)))
        .collect();
    let items = serde_json::to_value(&summary.items).unwrap_or(Value::Null);
    json!({
        "tool": summary.tool.as_ref(),
        "label": summary.label.as_str(),
        "text": summary.text.as_str(),
        "items": items,
        "values": values,
    })
}

/// The typed edge an analyzer node emits: its result family plus implied axis.
fn edge_type(id: AnalyzerId) -> EdgeType {
    EdgeType {
        family: family_of(id),
        axis: analyzer_axis(id),
    }
}

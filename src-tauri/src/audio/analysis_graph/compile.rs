//! Spec validation and dependency ordering for analysis graphs (M48.B.4, M48.C).
//!
//! Mirrors the audio graph compiler's rules — unique node ids, known kinds, declared
//! keyed params, known edge endpoints, no cycles/self-links, valid ports and one source
//! per input — while dispatching a node kind to an **analyzer** (the catalog), a
//! **Rhai** code node (instance-declared ports) or a **visualizer** sink (one typed
//! input, no outputs). The topological order is computed from `edges`.

use std::collections::{HashMap, HashSet};
use std::path::Path;

use serde_json::Value;

use crate::audio::analyzers::AnalyzerId;

use super::error::AnalysisGraphError;
use super::export::ExportNode;
use super::params::ParamKind;
use super::rhai::RhaiNode;
use super::visualizer::{visualizer_edge_type, VisualizerKind};
use super::{
    node as catalog_node, sinks, AnalysisGraphSpec, AnalysisNode, AnalysisNodeDef,
    AnalysisParamDef, EdgeType,
};

mod validate;
use validate::{topo_order, validate_edge_types, validate_edges, validate_ports, validate_sinks};

/// The kind of a compiled node: an analyzer from the catalog, an instance-declared Rhai
/// code node, or a visualizer sink renderer.
pub(super) enum NodeKind {
    Analyzer {
        tool: AnalyzerId,
        def: &'static AnalysisNodeDef,
    },
    Rhai(RhaiNode),
    Visualizer(VisualizerKind),
    Export(ExportNode),
}

/// One validated node: its source [`AnalysisNode`] and its resolved [`NodeKind`].
pub(super) struct CompiledNode<'a> {
    pub node: &'a AnalysisNode,
    pub kind: NodeKind,
}

impl CompiledNode<'_> {
    pub fn input_count(&self) -> usize {
        match &self.kind {
            NodeKind::Analyzer { .. } => 0,
            NodeKind::Rhai(rhai) => rhai.inputs.len(),
            NodeKind::Visualizer(_) | NodeKind::Export(_) => 1,
        }
    }

    pub fn output_count(&self) -> usize {
        match &self.kind {
            NodeKind::Analyzer { def, .. } => def.output_ports.len(),
            NodeKind::Rhai(rhai) => rhai.outputs.len(),
            NodeKind::Visualizer(_) | NodeKind::Export(_) => 0,
        }
    }

    /// The declared type of output port `port` (analyzer catalog or Rhai declaration).
    pub fn output_edge_type(&self, port: usize) -> Option<EdgeType> {
        match &self.kind {
            NodeKind::Analyzer { def, .. } => def
                .output_ports
                .get(port)
                .map(|entry| entry.edge_type.clone()),
            NodeKind::Rhai(rhai) => rhai.outputs.get(port).map(|entry| entry.edge_type.clone()),
            NodeKind::Visualizer(_) | NodeKind::Export(_) => None,
        }
    }

    /// The name of output port `port` (used to pick a `noteMetrics` sub-result).
    pub fn output_port_name(&self, port: usize) -> Option<&str> {
        match &self.kind {
            NodeKind::Analyzer { def, .. } => def.output_ports.get(port).map(|entry| entry.name),
            NodeKind::Rhai(rhai) => rhai.outputs.get(port).map(|entry| entry.name.as_str()),
            NodeKind::Visualizer(_) | NodeKind::Export(_) => None,
        }
    }

    /// The expected type of input port `port`.
    ///
    /// Analyzers take no inputs; Rhai inputs are **untyped in M48.C** (the script
    /// consumes whatever arrives); a visualizer sink declares one typed input, checked
    /// against the upstream edge's type.
    pub fn input_edge_type(&self, port: usize) -> Option<EdgeType> {
        match &self.kind {
            NodeKind::Visualizer(kind) if port == 0 => Some(visualizer_edge_type(*kind)),
            _ => None,
        }
    }
}

/// Validate `spec` and return its nodes in dependency order.
pub(super) fn compile<'a>(
    spec: &'a AnalysisGraphSpec,
) -> Result<Vec<CompiledNode<'a>>, AnalysisGraphError> {
    compile_with(spec, None)
}

/// [`compile`] with a project directory used to resolve relative `scriptFile` paths.
pub(super) fn compile_with<'a>(
    spec: &'a AnalysisGraphSpec,
    base_dir: Option<&Path>,
) -> Result<Vec<CompiledNode<'a>>, AnalysisGraphError> {
    let mut seen = HashSet::new();
    let mut compiled = Vec::with_capacity(spec.nodes.len());
    for graph_node in &spec.nodes {
        if !seen.insert(graph_node.id.as_str()) {
            return Err(AnalysisGraphError::DuplicateNode(graph_node.id.clone()));
        }
        if graph_node.kind.trim().is_empty() {
            return Err(AnalysisGraphError::MissingKind(graph_node.id.clone()));
        }
        let kind = compile_kind(graph_node, base_dir)?;
        compiled.push(CompiledNode {
            node: graph_node,
            kind,
        });
    }

    let index: HashMap<&str, usize> = spec
        .nodes
        .iter()
        .enumerate()
        .map(|(position, graph_node)| (graph_node.id.as_str(), position))
        .collect();
    validate_edges(spec, &index)?;
    let order = topo_order(spec, &index)?;
    // Port and type validation after ordering so an edge cycle reports `Cycle` first.
    validate_ports(spec, &compiled, &index)?;
    validate_sinks(spec, &compiled)?;
    validate_edge_types(spec, &compiled, &index)?;
    let mut slots: Vec<Option<CompiledNode>> = compiled.into_iter().map(Some).collect();
    Ok(order
        .into_iter()
        .map(|position| {
            slots[position]
                .take()
                .expect("topological order visits each node once")
        })
        .collect())
}

/// Dispatch one node's `kind` to an analyzer catalog entry or a compiled Rhai node.
fn compile_kind(
    graph_node: &AnalysisNode,
    base_dir: Option<&Path>,
) -> Result<NodeKind, AnalysisGraphError> {
    if graph_node.kind == "rhai" {
        return Ok(NodeKind::Rhai(RhaiNode::from_params(
            &graph_node.id,
            &graph_node.params,
            base_dir,
        )?));
    }
    if graph_node.kind == "export" {
        return Ok(NodeKind::Export(ExportNode::from_params(
            &graph_node.id,
            &graph_node.params,
        )?));
    }
    if let Some(visualizer) = VisualizerKind::parse_node_kind(&graph_node.kind) {
        validate_params(graph_node, sinks::sink_for(visualizer))?;
        return Ok(NodeKind::Visualizer(visualizer));
    }
    let tool = graph_node
        .kind
        .parse::<AnalyzerId>()
        .map_err(|_| AnalysisGraphError::UnknownKind(graph_node.kind.clone()))?;
    let def = catalog_node(&graph_node.kind)
        .ok_or_else(|| AnalysisGraphError::UnknownKind(graph_node.kind.clone()))?;
    validate_params(graph_node, def)?;
    Ok(NodeKind::Analyzer { tool, def })
}

/// Reject an undeclared param key or a value that does not match its catalog metadata.
fn validate_params(
    graph_node: &AnalysisNode,
    def: &AnalysisNodeDef,
) -> Result<(), AnalysisGraphError> {
    for (key, value) in &graph_node.params {
        let param = def
            .params
            .iter()
            .find(|param| param.key == key.as_str())
            .ok_or_else(|| {
                AnalysisGraphError::UnknownParam(format!(
                    "`{key}` (node '{}', kind '{}')",
                    graph_node.id, def.kind
                ))
            })?;
        check_value(param, value)?;
    }
    Ok(())
}

/// Check one param value against its [`AnalysisParamDef`]: type, enum choices, range.
fn check_value(param: &AnalysisParamDef, value: &Value) -> Result<(), AnalysisGraphError> {
    let key = param.key;
    match param.kind {
        ParamKind::NullableNumber => {
            if !value.is_null() {
                check_number(param, value)?;
            }
        }
        ParamKind::NullableString => {
            if !value.is_null() && !value.is_string() {
                return Err(AnalysisGraphError::BadParamValue(format!(
                    "`{key}` must be a string or null"
                )));
            }
        }
        ParamKind::Boolean => {
            if !value.is_boolean() {
                return Err(AnalysisGraphError::BadParamValue(format!(
                    "`{key}` must be a boolean"
                )));
            }
        }
        ParamKind::String => {
            let Some(text) = value.as_str() else {
                return Err(AnalysisGraphError::BadParamValue(format!(
                    "`{key}` must be a string"
                )));
            };
            if let Some(choices) = param.choices {
                if !choices.contains(&text) {
                    return Err(AnalysisGraphError::BadParamValue(format!(
                        "`{key}` must be one of {}",
                        choices.join(", ")
                    )));
                }
            }
        }
        ParamKind::Number => check_number(param, value)?,
    }
    Ok(())
}

/// Check a numeric (or nullable numeric) param value against its declared range.
fn check_number(param: &AnalysisParamDef, value: &Value) -> Result<(), AnalysisGraphError> {
    let key = param.key;
    let number = value
        .as_f64()
        .filter(|number| number.is_finite())
        .ok_or_else(|| {
            AnalysisGraphError::BadParamValue(format!("`{key}` must be a finite number"))
        })?;
    if let Some(min) = param.min {
        if number < min {
            return Err(AnalysisGraphError::ParamOutOfRange(format!(
                "`{key}` must be at least {min} (got {number})"
            )));
        }
    }
    if let Some(max) = param.max {
        if number > max {
            return Err(AnalysisGraphError::ParamOutOfRange(format!(
                "`{key}` must be at most {max} (got {number})"
            )));
        }
    }
    Ok(())
}

//! Spec validation and dependency ordering for analysis graphs (M48.B.4, M48.C).
//!
//! Mirrors the audio graph compiler's rules — unique node ids, known kinds, declared
//! keyed params, known edge endpoints, no cycles/self-links, valid ports and one source
//! per input — while dispatching a node kind to an **analyzer** (the catalog), a
//! **Rhai** code node (instance-declared ports) or a **visualizer** sink (one typed
//! input, no outputs). The topological order is computed from `edges`.

use std::collections::{HashMap, HashSet, VecDeque};

use serde_json::Value;

use crate::audio::analyzers::AnalyzerId;

use super::error::AnalysisGraphError;
use super::params::ParamKind;
use super::rhai::RhaiNode;
use super::typecheck::typecheck as typecheck_edge;
use super::visualizer::{visualizer_edge_type, VisualizerKind};
use super::{
    node as catalog_node, sinks, AnalysisGraphSpec, AnalysisNode, AnalysisNodeDef,
    AnalysisParamDef, EdgeType,
};

/// The kind of a compiled node: an analyzer from the catalog, an instance-declared Rhai
/// code node, or a visualizer sink renderer.
pub(super) enum NodeKind {
    Analyzer {
        tool: AnalyzerId,
        def: &'static AnalysisNodeDef,
    },
    Rhai(RhaiNode),
    Visualizer(VisualizerKind),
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
            NodeKind::Visualizer(_) => 1,
        }
    }

    pub fn output_count(&self) -> usize {
        match &self.kind {
            NodeKind::Analyzer { def, .. } => def.output_ports.len(),
            NodeKind::Rhai(rhai) => rhai.outputs.len(),
            NodeKind::Visualizer(_) => 0,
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
            NodeKind::Visualizer(_) => None,
        }
    }

    /// The name of output port `port` (used to pick a `noteMetrics` sub-result).
    pub fn output_port_name(&self, port: usize) -> Option<&str> {
        match &self.kind {
            NodeKind::Analyzer { def, .. } => def.output_ports.get(port).map(|entry| entry.name),
            NodeKind::Rhai(rhai) => rhai.outputs.get(port).map(|entry| entry.name.as_str()),
            NodeKind::Visualizer(_) => None,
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
pub(super) fn compile(
    spec: &AnalysisGraphSpec,
) -> Result<Vec<CompiledNode<'_>>, AnalysisGraphError> {
    let mut seen = HashSet::new();
    let mut compiled = Vec::with_capacity(spec.nodes.len());
    for graph_node in &spec.nodes {
        if !seen.insert(graph_node.id.as_str()) {
            return Err(AnalysisGraphError::DuplicateNode(graph_node.id.clone()));
        }
        if graph_node.kind.trim().is_empty() {
            return Err(AnalysisGraphError::MissingKind(graph_node.id.clone()));
        }
        let kind = compile_kind(graph_node)?;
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
fn compile_kind(graph_node: &AnalysisNode) -> Result<NodeKind, AnalysisGraphError> {
    if graph_node.kind == "rhai" {
        return Ok(NodeKind::Rhai(RhaiNode::from_params(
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

/// Every edge names declared nodes and no node feeds itself.
fn validate_edges(
    spec: &AnalysisGraphSpec,
    index: &HashMap<&str, usize>,
) -> Result<(), AnalysisGraphError> {
    for edge in &spec.edges {
        if !index.contains_key(edge.from.as_str()) {
            return Err(AnalysisGraphError::UnknownNode(edge.from.clone()));
        }
        if !index.contains_key(edge.to.as_str()) {
            return Err(AnalysisGraphError::UnknownNode(edge.to.clone()));
        }
        if edge.from == edge.to {
            return Err(AnalysisGraphError::Cycle);
        }
    }
    Ok(())
}

/// Kahn's topological sort over the edge graph; rejects any cycle.
fn topo_order(
    spec: &AnalysisGraphSpec,
    index: &HashMap<&str, usize>,
) -> Result<Vec<usize>, AnalysisGraphError> {
    let count = spec.nodes.len();
    let mut indegree = vec![0usize; count];
    let mut next: Vec<Vec<usize>> = vec![Vec::new(); count];
    for edge in &spec.edges {
        let from = *index
            .get(edge.from.as_str())
            .ok_or_else(|| AnalysisGraphError::UnknownNode(edge.from.clone()))?;
        let to = *index
            .get(edge.to.as_str())
            .ok_or_else(|| AnalysisGraphError::UnknownNode(edge.to.clone()))?;
        next[from].push(to);
        indegree[to] += 1;
    }
    let mut ready: VecDeque<usize> = (0..count).filter(|&i| indegree[i] == 0).collect();
    let mut order = Vec::with_capacity(count);
    while let Some(position) = ready.pop_front() {
        order.push(position);
        for &to in &next[position] {
            indegree[to] -= 1;
            if indegree[to] == 0 {
                ready.push_back(to);
            }
        }
    }
    if order.len() != count {
        return Err(AnalysisGraphError::Cycle);
    }
    Ok(order)
}

/// Edge port indices must exist and each input port takes at most one source.
fn validate_ports(
    spec: &AnalysisGraphSpec,
    compiled: &[CompiledNode<'_>],
    index: &HashMap<&str, usize>,
) -> Result<(), AnalysisGraphError> {
    let mut occupied: HashSet<(usize, usize)> = HashSet::new();
    for edge in &spec.edges {
        let from = index[edge.from.as_str()];
        let to = index[edge.to.as_str()];
        let outputs = compiled[from].output_count();
        let inputs = compiled[to].input_count();
        if edge.from_port >= outputs || edge.to_port >= inputs {
            return Err(AnalysisGraphError::BadEdge(format!(
                "{}:{} -> {}:{}",
                edge.from, edge.from_port, edge.to, edge.to_port
            )));
        }
        if !occupied.insert((to, edge.to_port)) {
            return Err(AnalysisGraphError::InputConflict(format!(
                "{}:{}",
                edge.to, edge.to_port
            )));
        }
    }
    Ok(())
}

/// A visualizer sink is terminal: exactly one incoming edge and no outgoing edges.
fn validate_sinks(
    spec: &AnalysisGraphSpec,
    compiled: &[CompiledNode<'_>],
) -> Result<(), AnalysisGraphError> {
    for entry in compiled
        .iter()
        .filter(|entry| matches!(&entry.kind, NodeKind::Visualizer(_)))
    {
        let id = entry.node.id.as_str();
        let incoming = spec
            .edges
            .iter()
            .filter(|edge| edge.to.as_str() == id)
            .count();
        let outgoing = spec
            .edges
            .iter()
            .filter(|edge| edge.from.as_str() == id)
            .count();
        if incoming != 1 || outgoing != 0 {
            return Err(AnalysisGraphError::BadEdge(format!(
                "visualizer '{id}' needs exactly one input edge and no outputs"
            )));
        }
    }
    Ok(())
}

/// Typecheck every edge whose sink declares an input type (a visualizer sink's one
/// input). Rhai inputs are untyped in M48.C, so edges into Rhai nodes are accepted
/// as-is (see `input_edge_type`); an axis mismatch is a warning, not an error.
fn validate_edge_types(
    spec: &AnalysisGraphSpec,
    compiled: &[CompiledNode<'_>],
    index: &HashMap<&str, usize>,
) -> Result<(), AnalysisGraphError> {
    for edge in &spec.edges {
        let from = index[edge.from.as_str()];
        let to = index[edge.to.as_str()];
        let Some(source) = compiled[from].output_edge_type(edge.from_port) else {
            continue;
        };
        let Some(sink) = compiled[to].input_edge_type(edge.to_port) else {
            continue;
        };
        if !typecheck_edge(&source, &sink).ok {
            return Err(AnalysisGraphError::TypeMismatch(format!(
                "{}:{} ({} / {}) -> {}:{} ({} / {})",
                edge.from,
                edge.from_port,
                source.family.as_ref(),
                source.axis.as_ref(),
                edge.to,
                edge.to_port,
                sink.family.as_ref(),
                sink.axis.as_ref(),
            )));
        }
    }
    Ok(())
}

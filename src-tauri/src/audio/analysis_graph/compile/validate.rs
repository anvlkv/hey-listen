//! Edge, port, terminal-sink and edge-type validation for [`super::compile`] (M48.B/E/J),
//! split out of `compile.rs` to stay inside the source-size budget.

use std::collections::{HashMap, HashSet, VecDeque};

use super::super::typecheck::typecheck as typecheck_edge;
use super::{CompiledNode, NodeKind};
use crate::audio::analysis_graph::{AnalysisGraphError, AnalysisGraphSpec};

/// Every edge names declared nodes and no node feeds itself.
pub(super) fn validate_edges(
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
pub(super) fn topo_order(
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
pub(super) fn validate_ports(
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

/// A visualizer or export sink is terminal: exactly one incoming edge and no outgoing edges.
pub(super) fn validate_sinks(
    spec: &AnalysisGraphSpec,
    compiled: &[CompiledNode<'_>],
) -> Result<(), AnalysisGraphError> {
    for entry in compiled
        .iter()
        .filter(|entry| matches!(&entry.kind, NodeKind::Visualizer(_) | NodeKind::Export(_)))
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
            let kind = match &entry.kind {
                NodeKind::Export(_) => "export",
                _ => "visualizer",
            };
            return Err(AnalysisGraphError::BadEdge(format!(
                "{kind} '{id}' needs exactly one input edge and no outputs"
            )));
        }
    }
    Ok(())
}

/// Typecheck every edge whose sink declares an input type (a visualizer sink's one
/// input). Rhai and export inputs are untyped, so edges into them are accepted as-is
/// (see `input_edge_type`); an axis mismatch is a warning, not an error.
pub(super) fn validate_edge_types(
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

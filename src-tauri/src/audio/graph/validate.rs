//! Compile-time input guards and reachability warnings (M45.A).
//!
//! A graph that cannot make sound should fail to compile (or be given a sensible
//! default) instead of rendering silence. The node catalog carries one [`InputRule`]
//! per input port, and `build_with_ids` calls [`enforce_inputs`] after it connects the
//! edges, so every path that compiles a graph — render, CLI, `set_filter_graph`, the
//! live session, a subsystem — agrees on the same rules.
//!
//! [`warnings`] is the soft counterpart: an `output` with nothing wired into it and a
//! node that never reaches an `output` are reported, not rejected, so the editor can
//! show them without blocking an in-progress edit.

use std::collections::{HashMap, HashSet};

use fundsp::prelude64::{dc, Net, NodeId};

use super::nodes::{input_rule, node, InputRule};
use super::{GraphError, GraphSpec};

/// Reject a `Required` input that has no incoming edge and wire a constant into every
/// unwired `Defaulted` input. Anchors are bridged to the net's globals, so they are
/// skipped.
pub(super) fn enforce_inputs(
    spec: &GraphSpec,
    ids: &HashMap<String, NodeId>,
    occupied: &HashSet<(NodeId, usize)>,
    net: &mut Net,
    _sample_rate: u32,
) -> Result<(), GraphError> {
    for graph_node in &spec.nodes {
        let kind = graph_node.kind.as_str();
        if kind == "input" || kind == "output" {
            continue;
        }
        let Some(def) = node(kind) else { continue };
        let Some(&node_id) = ids.get(&graph_node.id) else {
            continue;
        };
        for (port, name) in def.input_ports.iter().enumerate() {
            if occupied.contains(&(node_id, port)) {
                continue;
            }
            match input_rule(def, port) {
                InputRule::Optional => {}
                InputRule::Required => {
                    return Err(GraphError::UnconnectedInput {
                        node: graph_node.id.clone(),
                        port: (*name).to_string(),
                        hint: hint_for(name),
                    });
                }
                InputRule::Defaulted(value) => {
                    let source = net.push(Box::new(dc(value)));
                    net.connect(source, 0, node_id, port);
                }
            }
        }
    }
    Ok(())
}

/// An actionable explanation for a required port left unconnected.
fn hint_for(port: &str) -> &'static str {
    match port {
        "cut" | "center" => {
            "an unwired cutoff is 0 Hz and silences the filter — wire a control signal into it"
        }
        "audio" => "wire an audio signal into 'audio'",
        "B" => "wire the second operand into 'B'",
        _ => "wire a signal into this input",
    }
}

/// Non-fatal graph problems: an `output` with no input (a silent channel) and a node
/// whose output never reaches any `output` node (dead work).
pub fn warnings(spec: &GraphSpec) -> Vec<String> {
    // Every node that can reach an output, walking edges backwards from the outputs.
    let mut reaches: HashSet<&str> = spec
        .nodes
        .iter()
        .filter(|node| node.kind == "output")
        .map(|node| node.id.as_str())
        .collect();
    let mut grew = true;
    while grew {
        grew = false;
        for edge in &spec.edges {
            if reaches.contains(edge.to.as_str()) && reaches.insert(edge.from.as_str()) {
                grew = true;
            }
        }
    }

    let mut warnings = Vec::new();
    for node in &spec.nodes {
        if node.kind == "output" {
            if !spec.edges.iter().any(|edge| edge.to == node.id) {
                warnings.push(format!(
                    "output '{}' has no input — this channel is silent",
                    node.id
                ));
            }
        } else if node.kind != "input" && !reaches.contains(node.id.as_str()) {
            warnings.push(format!("node '{}' is not connected to any output", node.id));
        }
    }
    warnings
}

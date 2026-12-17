//! DOT **emission**: an [`AnalysisGraphSpec`] as text. The parser lives in
//! [`super::parse`].
//!
//! A node statement carries `kind` plus its keyed params; a multi-port record node
//! (a `noteMetrics` analyzer, or a Rhai node with more than one input/output) also
//! carries the same `label="<port> port | …"` record label the audio graph uses.
//! Edge endpoints use the audio convention: a single-port node needs no port name,
//! a multi-port node does (`id:port`), and a compass-initial port name is quoted.

use std::collections::HashMap;

use serde_json::Value;

use crate::audio::graph::needs_quoting;

use super::super::{AnalysisGraphError, AnalysisGraphSpec, AnalysisNode};
use super::codec::{encode_embedded_json, encode_scalar, quote};
use super::ports::{catalog_def, expected_label, node_ports, NodePorts};

/// Emit a graph spec as DOT. `AnalysisGraphSpec → DOT → AnalysisGraphSpec` is identity.
pub fn emit(spec: &AnalysisGraphSpec) -> Result<String, AnalysisGraphError> {
    let mut out = String::from("digraph {\n    node [shape=record];\n");
    let mut ports: HashMap<&str, NodePorts> = HashMap::with_capacity(spec.nodes.len());
    for node in &spec.nodes {
        out.push_str("    ");
        out.push_str(&node_statement(node)?);
        out.push('\n');
        ports.insert(node.id.as_str(), node_ports(node)?);
    }
    for edge in &spec.edges {
        let source = ports
            .get(edge.from.as_str())
            .ok_or_else(|| AnalysisGraphError::UnknownNode(edge.from.clone()))?;
        let target = ports
            .get(edge.to.as_str())
            .ok_or_else(|| AnalysisGraphError::UnknownNode(edge.to.clone()))?;
        let from = endpoint(&edge.from, &source.outputs, edge.from_port)?;
        let to = endpoint(&edge.to, &target.inputs, edge.to_port)?;
        out.push_str(&format!("    {from} -> {to};\n"));
    }
    out.push_str("}\n");
    Ok(out)
}

/// One node statement: `id [kind="…", key=value, …, label="…"];`.
fn node_statement(node: &AnalysisNode) -> Result<String, AnalysisGraphError> {
    let mut attrs = vec![format!("kind={}", quote(&node.kind))];
    if node.kind == "rhai" {
        for key in node.params.keys() {
            if !matches!(key.as_str(), "script" | "scriptFile" | "inputs" | "outputs") {
                return Err(AnalysisGraphError::UnknownParam(format!(
                    "`{key}` (node '{}', kind 'rhai')",
                    node.id
                )));
            }
        }
        // Emit the four keys in their documented order when present.
        for key in ["script", "scriptFile", "inputs", "outputs"] {
            let Some(value) = node.params.get(key) else {
                continue;
            };
            let token = match key {
                "script" | "scriptFile" => match value {
                    Value::String(script) => quote(script),
                    _ => return Err(bad(node, "`{key}` must be a string")),
                },
                "inputs" => {
                    if !value.is_array() {
                        return Err(bad(node, "`inputs` must be an array of strings"));
                    }
                    encode_embedded_json(value)?
                }
                "outputs" => {
                    if !value.is_object() {
                        return Err(bad(node, "`outputs` must be an object of port types"));
                    }
                    encode_embedded_json(value)?
                }
                _ => unreachable!("only the three Rhai keys are read"),
            };
            attrs.push(format!("{key}={token}"));
        }
    } else {
        let def = catalog_def(&node.kind)
            .ok_or_else(|| AnalysisGraphError::UnknownKind(node.kind.clone()))?;
        for (key, value) in &node.params {
            if !def.params.iter().any(|param| param.key == key.as_str()) {
                return Err(AnalysisGraphError::UnknownParam(format!(
                    "`{key}` (node '{}', kind '{}')",
                    node.id, def.kind
                )));
            }
            attrs.push(format!("{key}={}", encode_scalar(value)?));
        }
    }
    if let Some(label) = expected_label(node)? {
        attrs.push(format!("label={}", quote(&label)));
    }
    Ok(format!("{} [{}];", dot_id(&node.id), attrs.join(", ")))
}

/// A DOT edge endpoint: `node`, or `node:port` when the node has several ports on
/// that side. A multi-port endpoint's name is quoted when the DOT parser would
/// otherwise read its leading compass letter (`notes`, `syllables`) or when it is
/// not a plain identifier.
fn endpoint(node: &str, ports: &[String], port: usize) -> Result<String, AnalysisGraphError> {
    if port >= ports.len() {
        return Err(AnalysisGraphError::BadEdge(format!(
            "{node}:{port} has no port (the node has {})",
            ports.len()
        )));
    }
    if ports.len() <= 1 {
        return Ok(dot_id(node));
    }
    Ok(format!("{}:{}", dot_id(node), port_token(&ports[port])))
}

fn port_token(name: &str) -> String {
    if needs_quoting(name) || !is_bare_id(name) {
        quote(name)
    } else {
        name.to_string()
    }
}

/// A DOT id, quoted unless it is a plain identifier.
fn dot_id(id: &str) -> String {
    if is_bare_id(id) {
        id.to_string()
    } else {
        quote(id)
    }
}

fn is_bare_id(id: &str) -> bool {
    let mut chars = id.chars();
    let Some(first) = chars.next() else {
        return false;
    };
    if !(first.is_ascii_alphabetic() || first == '_') {
        return false;
    }
    if !chars.all(|ch| ch.is_ascii_alphanumeric() || ch == '_') {
        return false;
    }
    !matches!(
        id,
        "node" | "edge" | "graph" | "digraph" | "subgraph" | "strict"
    )
}

fn bad(node: &AnalysisNode, message: &str) -> AnalysisGraphError {
    AnalysisGraphError::BadParamValue(format!("node '{}': {message}", node.id))
}

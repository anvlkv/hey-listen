//! DOT **parsing** for analysis graphs: node statements, keyed params, record
//! labels and edge endpoints. [`super`] holds the public API; [`super::emit`]
//! writes a spec back.

use std::collections::{HashMap, HashSet};

use dot_parser::ast::{NodeID, NodeStmt, Port, Stmt};
use serde_json::{Map, Value};

use crate::audio::graph::{edge_chain, flatten, GraphEdge, PortSide};

use super::super::{AnalysisGraphError, AnalysisGraphSpec, AnalysisNode, AnalysisNodeDef};
use super::codec::{decode, decode_embedded_json, decode_param};
use super::ports::{catalog_def, expected_label, node_ports, NodePorts};

/// Parse the statement list of a directed DOT graph.
pub(super) fn parse_statements(
    stmts: &[Stmt<(&str, &str)>],
) -> Result<AnalysisGraphSpec, AnalysisGraphError> {
    let mut nodes = Vec::new();
    let mut ports: HashMap<String, NodePorts> = HashMap::new();
    let mut seen: HashSet<String> = HashSet::new();
    for stmt in stmts {
        if let Stmt::NodeStmt(node_stmt) = stmt {
            let node = parse_node(node_stmt)?;
            if !seen.insert(node.id.clone()) {
                return Err(AnalysisGraphError::DuplicateNode(node.id));
            }
            ports.insert(node.id.clone(), node_ports(&node)?);
            nodes.push(node);
        }
    }
    let mut edges = Vec::new();
    for stmt in stmts {
        if let Stmt::EdgeStmt(edge_stmt) = stmt {
            let pairs = edge_chain(edge_stmt)
                .map_err(|err| AnalysisGraphError::DotSyntax(err.to_string()))?;
            for (from, to) in pairs {
                let source = resolve_endpoint(&from, PortSide::Output, &ports)?;
                let target = resolve_endpoint(&to, PortSide::Input, &ports)?;
                edges.push(GraphEdge {
                    from: source.0,
                    from_port: source.1,
                    to: target.0,
                    to_port: target.1,
                });
            }
        }
    }
    Ok(AnalysisGraphSpec { nodes, edges })
}

/// Parse one node statement into an [`AnalysisNode`], validating its `kind`,
/// keyed params and (for a multi-port record) its `label`.
fn parse_node(stmt: &NodeStmt<(&str, &str)>) -> Result<AnalysisNode, AnalysisGraphError> {
    let id = decode(&stmt.node.id);
    let attrs = flatten(stmt);
    let kind = attrs
        .iter()
        .find(|(key, _)| *key == "kind")
        .map(|(_, value)| decode(value))
        .ok_or_else(|| AnalysisGraphError::MissingKind(id.clone()))?;
    let params = if kind == "rhai" {
        parse_rhai_params(&id, &attrs)?
    } else {
        let def =
            catalog_def(&kind).ok_or_else(|| AnalysisGraphError::UnknownKind(kind.clone()))?;
        parse_catalog_params(&id, def, &attrs)?
    };
    let label = attrs
        .iter()
        .find(|(key, _)| *key == "label")
        .map(|(_, value)| decode(value));
    let node = AnalysisNode { id, kind, params };
    if let Some(expected) = expected_label(&node)? {
        match label {
            Some(found) if found == expected => {}
            Some(found) => {
                return Err(AnalysisGraphError::BadLabel(format!(
                    "{}: expected `{expected}`, got `{found}`",
                    node.id
                )));
            }
            None => {
                return Err(AnalysisGraphError::BadLabel(format!(
                    "{}: a record node needs a label naming its ports (`{expected}`)",
                    node.id
                )));
            }
        }
    }
    Ok(node)
}

/// The node's param attributes with `kind` skipped and keys decoded. A `label`
/// attribute is kept here because it doubles as a visualizer sink's own `label` param;
/// the callers decide whether that key is a param or the DOT record label.
fn param_attrs<'a>(
    attrs: &'a [(&'a str, &'a str)],
) -> impl Iterator<Item = (String, &'a str)> + 'a {
    attrs.iter().filter_map(|(key, raw)| {
        if *key == "kind" {
            None
        } else {
            Some((decode(key), *raw))
        }
    })
}

/// Parse a catalog (analyzer or visualizer) node's keyed params, using the
/// catalog's [`AnalysisNodeDef`] to reconstruct each param's JSON type.
fn parse_catalog_params(
    id: &str,
    def: &AnalysisNodeDef,
    attrs: &[(&str, &str)],
) -> Result<Map<String, Value>, AnalysisGraphError> {
    let mut params = Map::new();
    for (key, raw) in param_attrs(attrs) {
        let Some(param) = def.params.iter().find(|param| param.key == key.as_str()) else {
            // A multi-port node's `label` is its DOT record label, not a param.
            if key == "label" {
                continue;
            }
            return Err(AnalysisGraphError::UnknownParam(format!(
                "`{key}` (node '{id}', kind '{}')",
                def.kind
            )));
        };
        params.insert(key, decode_param(param, raw)?);
    }
    Ok(params)
}

/// Parse a `rhai` node's `script` / `inputs` / `outputs` params.
fn parse_rhai_params(
    id: &str,
    attrs: &[(&str, &str)],
) -> Result<Map<String, Value>, AnalysisGraphError> {
    let mut params = Map::new();
    for (key, raw) in param_attrs(attrs) {
        let value = match key.as_str() {
            "script" | "scriptFile" => Value::String(decode(raw)),
            "inputs" => {
                let value = decode_embedded_json(&key, raw)?;
                if !value.is_array() {
                    return Err(bad(id, "`inputs` must be an array of strings"));
                }
                value
            }
            "outputs" => {
                let value = decode_embedded_json(&key, raw)?;
                if !value.is_object() {
                    return Err(bad(id, "`outputs` must be an object of port types"));
                }
                value
            }
            // A Rhai node's `label` is its DOT record label, not a param.
            "label" => continue,
            _ => {
                return Err(AnalysisGraphError::UnknownParam(format!(
                    "`{key}` (node '{id}', kind 'rhai')"
                )));
            }
        };
        params.insert(key, value);
    }
    Ok(params)
}

/// Resolve `node[:port]` to the node id and its port index on `side`.
fn resolve_endpoint(
    id: &NodeID,
    side: PortSide,
    ports: &HashMap<String, NodePorts>,
) -> Result<(String, usize), AnalysisGraphError> {
    let name = decode(&id.id);
    let node_ports = ports
        .get(&name)
        .ok_or_else(|| AnalysisGraphError::UnknownNode(name.clone()))?;
    let names = node_ports.side(side);
    let index = match &id.port {
        Some(Port::ID(port, _)) => {
            let port = decode(port);
            node_ports
                .index_of(side, &port)
                .ok_or_else(|| AnalysisGraphError::UnknownPort(format!("{name}:{port}")))?
        }
        Some(Port::Compass(_)) => {
            return Err(AnalysisGraphError::BadEdge(format!("{name}: compass port")));
        }
        None if names.len() > 1 => {
            return Err(AnalysisGraphError::BadEdge(format!(
                "{name}: name the port on each edge"
            )));
        }
        None => 0,
    };
    if index >= names.len() {
        return Err(AnalysisGraphError::UnknownPort(name));
    }
    Ok((name, index))
}

fn bad(id: &str, message: &str) -> AnalysisGraphError {
    AnalysisGraphError::BadParamValue(format!("node '{id}': {message}"))
}

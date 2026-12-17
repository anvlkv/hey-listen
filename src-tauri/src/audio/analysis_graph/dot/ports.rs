//! Node-port resolution for the analysis-graph DOT interchange.
//!
//! A node's ports come from the catalog for analyzer and visualizer kinds, and
//! from the instance-declared `inputs` / `outputs` params for a `rhai` code node.
//! Emit (record labels, edge endpoints) and parse (label validation, port lookup)
//! share this one resolution so the two directions cannot drift.

use serde_json::{Map, Value};

use crate::audio::graph::PortSide;

use super::super::{
    node as analyzer_def, record_label, sink as sink_def, AnalysisGraphError, AnalysisNode,
    AnalysisNodeDef,
};

/// A node's input and output port names, in declaration order.
pub(super) struct NodePorts {
    pub inputs: Vec<String>,
    pub outputs: Vec<String>,
}

impl NodePorts {
    pub(super) fn side(&self, side: PortSide) -> &[String] {
        match side {
            PortSide::Input => &self.inputs,
            PortSide::Output => &self.outputs,
        }
    }

    pub(super) fn index_of(&self, side: PortSide, name: &str) -> Option<usize> {
        self.side(side).iter().position(|port| port == name)
    }
}

/// The catalog entry for a non-Rhai node kind (analyzer or visualizer sink).
pub(super) fn catalog_def(kind: &str) -> Option<&'static AnalysisNodeDef> {
    analyzer_def(kind)
        .or_else(|| sink_def(kind))
        .or_else(|| (kind == "export").then(|| super::super::export::def()))
}

/// The input/output port names of `node`.
pub(super) fn node_ports(node: &AnalysisNode) -> Result<NodePorts, AnalysisGraphError> {
    if node.kind == "rhai" {
        return rhai_ports(&node.id, &node.params);
    }
    let def = catalog_def(&node.kind)
        .ok_or_else(|| AnalysisGraphError::UnknownKind(node.kind.clone()))?;
    Ok(NodePorts {
        inputs: def
            .input_ports
            .iter()
            .map(|port| port.name.to_string())
            .collect(),
        outputs: def
            .output_ports
            .iter()
            .map(|port| port.name.to_string())
            .collect(),
    })
}

/// The `label=` a multi-port record node carries, or `None` when the node has at
/// most one input and one output (the audio graph's record rule). Catalog kinds
/// reuse [`record_label`]; a Rhai node's ports are its instance declaration.
pub(super) fn expected_label(node: &AnalysisNode) -> Result<Option<String>, AnalysisGraphError> {
    if node.kind != "rhai" {
        let def = catalog_def(&node.kind)
            .ok_or_else(|| AnalysisGraphError::UnknownKind(node.kind.clone()))?;
        return Ok(record_label(def));
    }
    let ports = rhai_ports(&node.id, &node.params)?;
    if ports.inputs.len() <= 1 && ports.outputs.len() <= 1 {
        return Ok(None);
    }
    Ok(Some(
        ports
            .inputs
            .iter()
            .chain(ports.outputs.iter())
            .map(|port| format!("<{port}> {port}"))
            .collect::<Vec<_>>()
            .join(" | "),
    ))
}

/// A Rhai node's ports are the instance-declared `inputs` array and `outputs`
/// object keys, exactly as the Rhai code node (`super::super::rhai`) reads them.
fn rhai_ports(id: &str, params: &Map<String, Value>) -> Result<NodePorts, AnalysisGraphError> {
    let inputs = match params.get("inputs") {
        Some(Value::Array(items)) => items
            .iter()
            .map(|item| match item.as_str() {
                Some(name) if !name.is_empty() => Ok(name.to_string()),
                _ => Err(bad(id, "`inputs` must be an array of non-empty strings")),
            })
            .collect::<Result<Vec<_>, _>>()?,
        Some(_) => return Err(bad(id, "`inputs` must be an array of strings")),
        None => Vec::new(),
    };
    let outputs = match params.get("outputs") {
        Some(Value::Object(entries)) => entries.keys().cloned().collect(),
        Some(_) | None => return Err(bad(id, "`outputs` must be an object of port types")),
    };
    Ok(NodePorts { inputs, outputs })
}

fn bad(id: &str, message: &str) -> AnalysisGraphError {
    AnalysisGraphError::BadParamValue(format!("node '{id}': {message}"))
}

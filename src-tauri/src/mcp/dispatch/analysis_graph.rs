//! Analysis-graph tools on the headless session (M48.E.1 / M48.E.4).
//!
//! `set_analysis_graph` parses and validates a graph (DOT, `graphFile`, or a legacy JSON
//! [`AnalysisGraphSpec`]) and stores it on the session; `get_graph { graph: "analysis" }`
//! emits it back as DOT; `run_analysis_graph` computes it headless (a visualizer is
//! optional). The graph is persisted as `LAYOUT.graphs.analysis` by `save_project` and
//! restored by `open_project`.
//!
//! `list_nodes` / `get_node` take an optional `graph: "analysis"` discriminator that
//! reads the analysis catalog (`analysis_graph::list_json` / `detail_json` plus the
//! `viz:*` sink catalog), defaulting to the audio catalog when it is absent.

use serde_json::{json, Map, Value};

use crate::audio::analysis_graph::{self, AnalysisGraphSpec, AnalysisNode};
use crate::audio::graph::GraphEdge;

use super::HeadlessSession;

/// The editor's `AnalysisGraphLayout` JSON for `spec`: `data.kind` + keyed params, and
/// edge endpoints as handle strings. Positions are omitted, so the app lays the nodes
/// out when it opens the file.
///
/// A headless-saved project must use the same shape the app writes (`LAYOUT` is the
/// frontend's layout, not the wire spec).
pub(super) fn analysis_layout(spec: &AnalysisGraphSpec) -> Value {
    let nodes: Vec<Value> = spec
        .nodes
        .iter()
        .map(|node| {
            json!({
                "id": node.id,
                "data": { "kind": node.kind, "params": node.params },
            })
        })
        .collect();
    let edges: Vec<Value> = spec
        .edges
        .iter()
        .enumerate()
        .map(|(index, edge)| {
            json!({
                "id": format!("edge-{}", index + 1),
                "source": edge.from,
                "target": edge.to,
                "sourceHandle": edge.from_port.to_string(),
                "targetHandle": edge.to_port.to_string(),
            })
        })
        .collect();
    json!({ "nodes": nodes, "edges": edges })
}

/// Parse `LAYOUT.graphs.analysis`: the editor layout (`nodes[].data.kind`, handle
/// strings) the app writes, or a wire spec (`nodes[].kind`, numeric ports) written by
/// an older headless save.
pub(super) fn analysis_spec_from_layout(value: &Value) -> Result<AnalysisGraphSpec, String> {
    if value
        .get("nodes")
        .and_then(Value::as_array)
        .is_some_and(|nodes| nodes.iter().all(|node| node.get("kind").is_some()))
    {
        return serde_json::from_value::<AnalysisGraphSpec>(value.clone())
            .map_err(|err| format!("invalid LAYOUT.graphs.analysis: {err}"));
    }
    let nodes = value
        .get("nodes")
        .and_then(Value::as_array)
        .ok_or("invalid LAYOUT.graphs.analysis: no nodes")?;
    let nodes = nodes
        .iter()
        .map(|node| {
            let id = text_field(node, "id")?;
            let data = node
                .get("data")
                .ok_or("invalid LAYOUT.graphs.analysis: node data")?;
            let kind = text_field(data, "kind")?;
            let params = data
                .get("params")
                .cloned()
                .map(serde_json::from_value::<Map<String, Value>>)
                .transpose()
                .map_err(|err| format!("invalid LAYOUT.graphs.analysis: {err}"))?
                .unwrap_or_default();
            Ok(AnalysisNode { id, kind, params })
        })
        .collect::<Result<Vec<_>, String>>()?;
    let edges = value
        .get("edges")
        .and_then(Value::as_array)
        .map(|edges| {
            edges
                .iter()
                .map(|edge| {
                    Ok(GraphEdge {
                        from: text_field(edge, "source")?,
                        from_port: handle_index(edge.get("sourceHandle")),
                        to: text_field(edge, "target")?,
                        to_port: handle_index(edge.get("targetHandle")),
                    })
                })
                .collect::<Result<Vec<_>, String>>()
        })
        .transpose()?
        .unwrap_or_default();
    Ok(AnalysisGraphSpec { nodes, edges })
}

fn text_field(value: &Value, key: &str) -> Result<String, String> {
    value
        .get(key)
        .and_then(Value::as_str)
        .map(str::to_string)
        .ok_or_else(|| format!("invalid LAYOUT.graphs.analysis: node {key}"))
}

fn handle_index(value: Option<&Value>) -> usize {
    match value {
        Some(Value::String(text)) => text.parse().unwrap_or(0),
        Some(Value::Number(number)) => number.as_u64().unwrap_or(0) as usize,
        _ => 0,
    }
}

/// Which node catalog `list_nodes` / `get_node` answer from.
enum Catalog {
    Audio,
    Analysis,
}

impl HeadlessSession {
    /// Install (or clear) the analysis graph. A supplied graph is compiled/validated
    /// before it is stored, so an invalid graph fails at install.
    pub(super) fn set_analysis_graph(&mut self, args: &Value) -> Result<Value, String> {
        if args.get("graph").is_none() && args.get("graphFile").is_none() {
            return Err(
                "`graph` or `graphFile` is required (pass `graph: null` to clear)".to_string(),
            );
        }
        let spec = match analysis_graph_arg(args)? {
            Some(spec) if !spec.is_empty() => {
                analysis_graph::validate(&spec).map_err(|err| err.to_string())?;
                Some(spec)
            }
            _ => None,
        };
        let installed = spec.is_some();
        self.analysis = spec;
        Ok(json!({ "graph": "analysis", "installed": installed }))
    }

    /// The installed analysis graph as DOT (plus its spec). Shares the response shape of
    /// `get_graph` for filter/synth. No whole-graph typecheck warnings are collected yet,
    /// so `warnings` is always empty.
    pub(super) fn get_analysis_graph(&self) -> Result<Value, String> {
        let dot = self
            .analysis
            .as_ref()
            .map(analysis_graph::emit)
            .transpose()
            .map_err(|err| err.to_string())?;
        Ok(json!({
            "graph": "analysis",
            "dot": dot,
            "spec": self.analysis.as_ref(),
            "warnings": [],
        }))
    }

    /// Compute an analysis graph over the session's current source + setup headless.
    ///
    /// A `graph` / `graphFile` argument is a one-shot override; without one the installed
    /// graph runs. A graph with no visualizer is valid (compute-only). Every analyzer node
    /// returns `{ kind, edgeType, summary, result? }`, every Rhai node `{ ports }`, and
    /// every visualizer `{ kind, edgeType, value }`, keyed by node id.
    pub(super) fn run_analysis_graph(&mut self, args: &Value) -> Result<Value, String> {
        let spec = match analysis_graph_arg(args)? {
            Some(spec) => spec,
            None => self.analysis.clone().ok_or(
                "`run_analysis_graph` needs a `graph` or `graphFile` — no analysis graph is \
                 installed",
            )?,
        };

        // Resolve the output mode before the (expensive) run so a bad shaping request
        // fails without computing anything; it bounds the response exactly like
        // `run_analysis` (compact by default, `includeData` for arrays + visualizer values).
        let mode = super::args::output_mode(args)?;

        // `analysis_graph::run` resolves node defaults from the project's shared UI state
        // (the same keys the GUI pushes); push the session's setup first so a graph run
        // and `run_analysis` see the same window / params / per-tool options.
        self.sync_setup_ui();
        let output = analysis_graph::run(&spec, &self.state).map_err(|err| err.to_string())?;
        Ok(analysis_graph::response_envelope_bounded(
            &spec,
            &output,
            self.window,
            &self.params,
            &mode,
        ))
    }

    /// `list_nodes`, with an optional `graph: "analysis"` catalog discriminator.
    pub(super) fn list_nodes(&self, args: &Value) -> Result<Value, String> {
        match catalog_arg(args)? {
            Catalog::Audio => Ok(crate::audio::graph::list_json()),
            Catalog::Analysis => Ok(analysis_graph::catalog_json()),
        }
    }

    /// `get_node`, with the same optional `graph: "analysis"` discriminator.
    pub(super) fn get_node(&self, args: &Value) -> Result<Value, String> {
        let kind = args
            .get("kind")
            .and_then(Value::as_str)
            .ok_or("`kind` is required")?;
        match catalog_arg(args)? {
            Catalog::Audio => crate::audio::graph::detail_json(kind)
                .ok_or_else(|| format!("unknown node kind: {kind}")),
            Catalog::Analysis => analysis_node_detail(kind)
                .ok_or_else(|| format!("unknown analysis node kind: {kind}")),
        }
    }

    /// Push the session's setup onto `state.ui` so `analysis_graph::run` resolves the
    /// same window / shared params / per-tool options as the headless `run_analysis`.
    fn sync_setup_ui(&self) {
        if let Ok(params) = serde_json::to_value(&self.params) {
            self.state.set_ui("params", params);
        }
        self.state.set_ui(
            "timeline",
            json!({
                "windowStart": self.window.0,
                "windowEnd": self.window.1,
                "viewStart": self.view.0,
                "viewEnd": self.view.1,
            }),
        );
        let mut tool_options = Map::new();
        for (tool, options) in &self.options {
            let values = super::project::numeric_options(options);
            tool_options.insert(
                tool.as_ref().to_string(),
                serde_json::to_value(values).unwrap_or(Value::Null),
            );
        }
        self.state
            .set_ui("toolOptions", Value::Object(tool_options));
    }
}

/// The analysis graph an agent sent: a `graphFile` path, an inline DOT string, or a
/// legacy JSON `AnalysisGraphSpec`. `None` when neither key is present.
fn analysis_graph_arg(args: &Value) -> Result<Option<AnalysisGraphSpec>, String> {
    if let Some(path) = args.get("graphFile").and_then(Value::as_str) {
        let text = std::fs::read_to_string(path)
            .map_err(|err| format!("invalid graph file {path}: {err}"))?;
        return analysis_graph::parse_text(&text)
            .map(Some)
            .map_err(|err| format!("invalid graph file {path}: {err}"));
    }
    match args.get("graph") {
        None | Some(Value::Null) => Ok(None),
        Some(Value::String(text)) => analysis_graph::parse_input(text)
            .map(Some)
            .map_err(|err| format!("invalid graph: {err}")),
        Some(value) => serde_json::from_value::<AnalysisGraphSpec>(value.clone())
            .map(Some)
            .map_err(|err| format!("invalid graph: {err}")),
    }
}

fn catalog_arg(args: &Value) -> Result<Catalog, String> {
    match args.get("graph") {
        None | Some(Value::Null) => Ok(Catalog::Audio),
        Some(Value::String(name)) if name == "analysis" => Ok(Catalog::Analysis),
        Some(Value::String(name)) => Err(format!(
            "`graph` must be `analysis` (omit it for the filter/synth catalog), got `{name}`"
        )),
        Some(_) => Err("`graph` must be a string".to_string()),
    }
}

/// One analysis node's detail: the catalog entry plus its DOT skeleton (`rhai` has no
/// static skeleton because its ports are declared per instance).
fn analysis_node_detail(kind: &str) -> Option<Value> {
    if kind == "rhai" {
        return Some(json!({ "node": analysis_graph::rhai_entry(), "dot": Value::Null }));
    }
    let detail =
        analysis_graph::detail_json(kind).or_else(|| analysis_graph::sink_detail_json(kind))?;
    Some(json!({ "node": detail, "dot": dot_skeleton(kind) }))
}

/// A ready-to-paste DOT skeleton for one analyzer or sink kind, with every catalog param
/// at its default (mirrors `audio::graph::detail_json`'s `dot`).
fn dot_skeleton(kind: &str) -> Option<String> {
    let def = analysis_graph::node(kind).or_else(|| analysis_graph::sink(kind))?;
    let params: Map<String, Value> = def
        .params
        .iter()
        .map(|param| (param.key.to_string(), param.default.clone()))
        .collect();
    let spec = AnalysisGraphSpec {
        nodes: vec![AnalysisNode {
            id: "node".to_string(),
            kind: kind.to_string(),
            params,
        }],
        edges: Vec::new(),
    };
    analysis_graph::emit(&spec).ok()
}

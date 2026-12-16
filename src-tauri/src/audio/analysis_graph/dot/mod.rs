//! Graphviz DOT as the canonical text form of an [`AnalysisGraphSpec`] (M48.E).
//!
//! A sibling to the audio graph's [`dot`](crate::audio::graph::dot) interchange,
//! keeping its conventions: `digraph { node [shape=record]; … }`, one statement per
//! node and edge, quoted string attributes, a record `label` for multi-port nodes,
//! and `id:port` edge endpoints with a compass-initial port name quoted.
//!
//! The differences follow the spec's shape: a node's params are **keyed and
//! mixed-type** (not positional `f32`s), and the three kinds are an analyzer
//! (`kind` is its [`AnalyzerId`](crate::audio::analyzers::AnalyzerId) string), a
//! Rhai code node (`kind = "rhai"`, params `script`/`inputs`/`outputs`) and a
//! visualizer sink (`kind = "viz:<VisualizerKind>"`, params `xField`/`yField`/
//! `colorField`). [`codec`] owns the exact keyed-param encode/decode pair (including
//! the Rhai multi-line `script` escaping); [`ports`] owns the port resolution both
//! directions share.
//!
//! `emit(spec) → parse(text) == spec` is identity for a valid spec. Both DOT and a
//! legacy JSON `AnalysisGraphSpec` are accepted at the text/input boundary.

use crate::audio::graph::{parse_digraph, parse_input_with};

use super::{AnalysisGraphError, AnalysisGraphSpec};

mod codec;
mod emit;
mod parse;
mod ports;

pub use crate::audio::graph::looks_like_dot;
pub use emit::emit;

/// Parse a DOT string into an analysis graph spec.
pub fn parse(source: &str) -> Result<AnalysisGraphSpec, AnalysisGraphError> {
    let ast = parse_digraph(source).map_err(AnalysisGraphError::DotSyntax)?;
    parse::parse_statements(&ast.stmts.stmts)
}

/// Parse either a DOT string or, when `input` names an existing file, its contents
/// (DOT or a legacy JSON spec). This is the CLI / MCP boundary.
pub fn parse_input(input: &str) -> Result<AnalysisGraphSpec, AnalysisGraphError> {
    parse_input_with(input, parse_text, AnalysisGraphError::DotSyntax)
}

/// Parse text that is either JSON (legacy) or DOT.
pub fn parse_text(text: &str) -> Result<AnalysisGraphSpec, AnalysisGraphError> {
    if !text.trim_start().starts_with('{') {
        return parse(text);
    }
    serde_json::from_str::<AnalysisGraphSpec>(text)
        .map_err(|err| AnalysisGraphError::InvalidGraph(err.to_string()))
}

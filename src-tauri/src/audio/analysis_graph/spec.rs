//! The analysis graph wire spec (M48.B).
//!
//! A **sibling** to the audio [`GraphSpec`](crate::audio::graph::GraphSpec): edges reuse
//! [`GraphEdge`] and the DOT record conventions, but a node's params are **keyed and
//! mixed-type** (floats, an int-or-null `channel`, the `WindowKind` enum, keyed options)
//! rather than the audio graph's positional `Vec<f32>`. The audio `GraphNode` is left
//! untouched so the filter/synth format does not change.

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

use crate::audio::graph::GraphEdge;

/// A serializable analysis graph: analyzer nodes with keyed params and typed edges.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AnalysisGraphSpec {
    #[serde(default)]
    pub nodes: Vec<AnalysisNode>,
    #[serde(default)]
    pub edges: Vec<GraphEdge>,
}

impl AnalysisGraphSpec {
    pub fn is_empty(&self) -> bool {
        self.nodes.is_empty()
    }
}

/// One node: a `kind` (an [`AnalyzerId`](crate::audio::analyzers::AnalyzerId) string)
/// plus keyed, mixed-type `params`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AnalysisNode {
    pub id: String,
    /// The analyzer id string (e.g. `"spectrum"`, `"noteMetrics"`).
    pub kind: String,
    #[serde(default)]
    pub params: Map<String, Value>,
}

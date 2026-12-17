//! The generated visualizer-sink node catalog for analysis graphs (M48.D).
//!
//! One sink kind per [`VisualizerKind`], spelled `viz:<kind>`. Every sink has **one
//! typed input** (the renderer's family and representative axis) and **zero outputs**;
//! its params are the optional axis mapping (`xField` / `yField` / `colorField`).
//! Mirrors [`super::nodes`] so `list_nodes` / `get_node` reuse one `AnalysisNodeDef`
//! shape and the record-label contract.

use serde_json::Value;
use strum::IntoEnumIterator;

use crate::audio::analyzers::Section;

use super::nodes::{with_record_contract, AnalysisNodeDef, AnalysisPortDef};
use super::params::visualizer_params;
use super::visualizer::{visualizer_edge_type, VisualizerKind};

/// The single input port name of every visualizer sink.
pub const IN_PORT: &str = "in";

fn label(kind: VisualizerKind) -> &'static str {
    match kind {
        VisualizerKind::Series => "Series chart",
        VisualizerKind::Spectrum => "Spectrum chart",
        VisualizerKind::Spectrogram => "Spectrogram",
        VisualizerKind::Matrix => "Matrix view",
        VisualizerKind::Events => "Events chart",
        VisualizerKind::Notes => "Note segments",
        VisualizerKind::Modulation => "Modulation chart",
        VisualizerKind::Waveform => "Waveform",
        VisualizerKind::Scalar => "Readout",
    }
}

fn hint(kind: VisualizerKind) -> &'static str {
    match kind {
        VisualizerKind::Series => "Plot a scalar series over its x axis.",
        VisualizerKind::Spectrum => "Plot frequency bins as a spectrum.",
        VisualizerKind::Spectrogram => "Draw the time-frequency heatmap.",
        VisualizerKind::Matrix => "Draw a frame x band matrix.",
        VisualizerKind::Events => "Mark detected events on the time axis.",
        VisualizerKind::Notes => "Draw detected note spans and gaps.",
        VisualizerKind::Modulation => "Plot the AM/FM modulation series.",
        VisualizerKind::Waveform => "Draw the time-domain waveform.",
        VisualizerKind::Scalar => "Show scalar summary values as a readout.",
    }
}

/// The palette grouping: a placeholder until M48.E lays out the graph palette.
fn category(kind: VisualizerKind) -> Section {
    match kind {
        VisualizerKind::Series
        | VisualizerKind::Waveform
        | VisualizerKind::Modulation
        | VisualizerKind::Events
        | VisualizerKind::Notes => Section::Time,
        VisualizerKind::Spectrum | VisualizerKind::Spectrogram | VisualizerKind::Matrix => {
            Section::Spectral
        }
        VisualizerKind::Scalar => Section::Loudness,
    }
}

/// The static `viz:<kind>` string. The catalog is process-static (`all()`), so this
/// one small allocation per variant lives for the process.
fn node_kind(kind: VisualizerKind) -> &'static str {
    Box::leak(kind.node_kind().into_boxed_str())
}

fn def_from(kind: VisualizerKind) -> AnalysisNodeDef {
    AnalysisNodeDef {
        kind: node_kind(kind),
        label: label(kind),
        category: category(kind),
        input_ports: vec![AnalysisPortDef {
            name: IN_PORT,
            edge_type: visualizer_edge_type(kind),
        }],
        output_ports: Vec::new(),
        params: visualizer_params(),
        hint: hint(kind),
    }
}

/// Every visualizer sink kind, in [`VisualizerKind`] order.
pub fn all() -> &'static [AnalysisNodeDef] {
    static NODES: std::sync::OnceLock<Vec<AnalysisNodeDef>> = std::sync::OnceLock::new();
    NODES.get_or_init(|| VisualizerKind::iter().map(def_from).collect())
}

/// One sink catalog entry by kind (`viz:<kind>`).
pub fn sink(kind: &str) -> Option<&'static AnalysisNodeDef> {
    all().iter().find(|def| def.kind == kind)
}

/// The sink catalog entry for a renderer kind (every kind has one by construction).
pub fn sink_for(kind: VisualizerKind) -> &'static AnalysisNodeDef {
    all()
        .iter()
        .find(|def| VisualizerKind::parse_node_kind(def.kind) == Some(kind))
        .expect("every visualizer kind has a sink node")
}

/// The sink catalog as the JSON shape `list_nodes` reports.
pub fn list_json() -> Value {
    serde_json::to_value(all()).unwrap_or(Value::Null)
}

/// One sink kind's detail, mirroring [`super::nodes::detail_json`].
pub fn detail_json(kind: &str) -> Option<Value> {
    with_record_contract(sink(kind)?)
}

#[cfg(test)]
mod tests {
    use std::collections::HashSet;

    use strum::IntoEnumIterator;

    use super::*;
    use crate::audio::analysis_graph::{Axis, EdgeType};
    use crate::audio::analyzers::{AnalyzerId, Family};

    #[test]
    fn every_visualizer_kind_has_a_sink_node() {
        let analyzer_kinds: HashSet<&'static str> = AnalyzerId::iter()
            .map(|id| {
                let kind: &'static str = id.into();
                kind
            })
            .collect();
        for kind in VisualizerKind::iter() {
            let expected_kind = kind.node_kind();
            assert!(
                !analyzer_kinds.contains(expected_kind.as_str()),
                "{expected_kind} collides with an AnalyzerId"
            );
            let entry =
                sink(&expected_kind).unwrap_or_else(|| panic!("missing sink node {expected_kind}"));
            assert_eq!(VisualizerKind::parse_node_kind(entry.kind), Some(kind));
            assert_eq!(entry.input_ports.len(), 1);
            assert_eq!(entry.input_ports[0].name, IN_PORT);
            assert_eq!(entry.input_ports[0].edge_type, visualizer_edge_type(kind));
            assert!(entry.output_ports.is_empty());
            let keys: Vec<&str> = entry.params.iter().map(|param| param.key).collect();
            assert_eq!(keys, ["xField", "yField", "colorField", "label"]);
        }
        assert_eq!(all().len(), VisualizerKind::iter().count());
    }

    #[test]
    fn sink_catalog_exposes_typed_inputs_and_record_contract() {
        let entry = sink("viz:spectrum").expect("spectrum sink");
        assert_eq!(
            entry.input_ports[0].edge_type,
            EdgeType {
                family: Family::Spectrum,
                axis: Axis::Frequency,
            }
        );
        assert!(entry.output_ports.is_empty());
        let items = list_json();
        let items = items.as_array().expect("an array");
        assert_eq!(items.len(), all().len());
        assert!(detail_json("viz:spectrum").is_some());
        assert!(detail_json("viz:nope").is_none());
        assert_eq!(sink_for(VisualizerKind::Spectrum).kind, entry.kind);
    }
}

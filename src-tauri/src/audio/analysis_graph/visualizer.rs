//! Visualizer sink kinds for analysis graphs (M48.D).
//!
//! One renderer per chart family: mirrors `CompareViewFamily` in
//! `src/state/compare/id.ts` (the frontend's renderer set). A visualizer node kind is
//! spelled `viz:<kind>` so it can never collide with an [`AnalyzerId`] string (which is
//! bare camelCase, e.g. `"spectrum"`) or the `"rhai"` code node.
//!
//! [`visualizer_family`] is the exhaustive input-family map and [`visualizer_axis`] its
//! representative axis; both keep sink types in step with the renderer set.
//!
//! [`AnalyzerId`]: crate::audio::analyzers::AnalyzerId

use crate::audio::analyzers::Family;

use super::{Axis, EdgeType};

/// The kind-string prefix of a visualizer node: `viz:<kind>` (e.g. `viz:spectrum`).
pub const VIZ_PREFIX: &str = "viz:";

crate::id_enum! {
    [serde::Serialize, serde::Deserialize]
    [serde(rename_all = "camelCase")]
    /// A chart renderer a visualizer sink can display.
    ///
    /// Mirrors the frontend `CompareViewFamily` union. `Waveform` and `Modulation` are
    /// distinct renderers over [`Family::Series`] data; the rest map to the family of the
    /// same name.
    pub enum VisualizerKind {
        Series,
        Spectrum,
        Spectrogram,
        Matrix,
        Events,
        Notes,
        Modulation,
        Waveform,
        Scalar,
    }
}

impl VisualizerKind {
    /// The analysis-graph node kind string for this renderer (`viz:<kind>`).
    pub fn node_kind(self) -> String {
        format!("{VIZ_PREFIX}{self}")
    }

    /// Parse a visualizer node kind string (`viz:<kind>`), or `None` when `kind` is not
    /// a visualizer kind.
    pub fn parse_node_kind(kind: &str) -> Option<Self> {
        kind.strip_prefix(VIZ_PREFIX)?.parse().ok()
    }
}

/// The input [`Family`] a visualizer sink requires: the renderer's shape.
pub fn visualizer_family(kind: VisualizerKind) -> Family {
    match kind {
        VisualizerKind::Series | VisualizerKind::Waveform | VisualizerKind::Modulation => {
            Family::Series
        }
        VisualizerKind::Spectrum => Family::Spectrum,
        VisualizerKind::Spectrogram => Family::Spectrogram,
        VisualizerKind::Matrix => Family::Matrix,
        VisualizerKind::Events => Family::Events,
        VisualizerKind::Notes => Family::Notes,
        VisualizerKind::Scalar => Family::Scalar,
    }
}

/// The representative input [`Axis`] of a visualizer sink's expected edge type.
///
/// Only a warning is raised when an upstream axis differs (e.g. `mfcc`'s `Bin` into a
/// `Matrix` sink's `Band`), so this names the common case rather than restricting edges.
pub fn visualizer_axis(kind: VisualizerKind) -> Axis {
    match kind {
        VisualizerKind::Series
        | VisualizerKind::Waveform
        | VisualizerKind::Modulation
        | VisualizerKind::Events
        | VisualizerKind::Notes => Axis::Time,
        VisualizerKind::Spectrum | VisualizerKind::Spectrogram => Axis::Frequency,
        VisualizerKind::Matrix => Axis::Band,
        VisualizerKind::Scalar => Axis::Scalar,
    }
}

/// The typed edge a visualizer sink expects on its single input port.
pub fn visualizer_edge_type(kind: VisualizerKind) -> EdgeType {
    EdgeType {
        family: visualizer_family(kind),
        axis: visualizer_axis(kind),
    }
}

#[cfg(test)]
mod tests {
    use std::str::FromStr;

    use strum::IntoEnumIterator;

    use super::*;

    #[test]
    fn every_visualizer_kind_has_a_family() {
        for kind in VisualizerKind::iter() {
            assert!(!visualizer_family(kind).as_ref().is_empty());
            assert!(!visualizer_axis(kind).as_ref().is_empty());
        }
        assert_eq!(
            visualizer_family(VisualizerKind::Spectrum),
            Family::Spectrum
        );
        assert_eq!(visualizer_family(VisualizerKind::Scalar), Family::Scalar);
        assert_eq!(visualizer_axis(VisualizerKind::Spectrum), Axis::Frequency);
        assert_eq!(visualizer_axis(VisualizerKind::Scalar), Axis::Scalar);
    }

    #[test]
    fn waveform_and_modulation_are_the_series_renderers() {
        let series: Vec<VisualizerKind> = VisualizerKind::iter()
            .filter(|kind| {
                *kind != VisualizerKind::Series && visualizer_family(*kind) == Family::Series
            })
            .collect();
        assert_eq!(
            series,
            vec![VisualizerKind::Modulation, VisualizerKind::Waveform]
        );
    }

    #[test]
    fn every_visualizer_kind_round_trips() {
        for kind in VisualizerKind::iter() {
            let name: &'static str = kind.into();
            assert_eq!(name, kind.as_ref());
            assert_eq!(name, kind.to_string());
            let json = serde_json::to_string(&kind).expect("serialize");
            assert_eq!(json, format!("\"{name}\""));
            let parsed: VisualizerKind = serde_json::from_str(&json).expect("parse json");
            assert_eq!(parsed, kind);
            let parsed = VisualizerKind::from_str(name).expect("parse strum");
            assert_eq!(parsed, kind);
            let bytes = postcard::to_allocvec(&kind).expect("postcard encode");
            let decoded: VisualizerKind = postcard::from_bytes(&bytes).expect("postcard decode");
            assert_eq!(decoded, kind);
        }
    }

    #[test]
    fn node_kinds_round_trip_with_their_prefix() {
        for kind in VisualizerKind::iter() {
            let node = kind.node_kind();
            assert!(node.starts_with(VIZ_PREFIX));
            assert_eq!(VisualizerKind::parse_node_kind(&node), Some(kind));
            assert_eq!(VisualizerKind::parse_node_kind("spectrum"), None);
        }
    }
}

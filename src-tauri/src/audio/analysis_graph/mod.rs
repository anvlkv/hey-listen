//! Analysis graphs: the edge type lattice (M48.A) and analyzer-as-node (M48.B).
//!
//! A graph edge carries an [`EdgeType`]: the result `Family` plus the dimension
//! [`Axis`]. [`analyzer_axis`] maps every analyzer to its implied output axis,
//! [`typecheck`] validates an edge against a sink port, and the analyzer-node catalog
//! ([`all`] / [`node`] / [`list_json`] / [`detail_json`]) is generated from the
//! analyzer catalog. [`run`] validates a spec and evaluates its analyzer nodes over the
//! current source/window through [`crate::audio::analysis::run_window`].

mod axis;
mod catalog;
mod compile;
mod dot;
mod envelope;
mod error;
mod export;
mod node_catalog;
mod nodes;
mod params;
mod resolve;
mod rhai;
mod rhai_value;
mod run;
mod sinks;
mod spec;
mod typecheck;
mod visualizer;

#[cfg(test)]
mod tests;
#[cfg(test)]
mod tests_catalog;
#[cfg(test)]
mod tests_dot;
#[cfg(test)]
mod tests_envelope;
#[cfg(test)]
mod tests_export;
#[cfg(test)]
mod tests_rhai_file;
#[cfg(test)]
mod tests_visualizer;

pub use axis::{Axis, EdgeType};
pub use catalog::analyzer_axis;
pub use dot::{emit, looks_like_dot, parse, parse_input, parse_text};
pub use envelope::response_envelope;
pub(crate) use envelope::response_envelope_bounded;
pub use error::AnalysisGraphError;
pub use node_catalog::{catalog_json, rhai_entry};
pub use nodes::{
    all, detail_json, list_json, node, record_label, record_ports, AnalysisNodeDef,
    AnalysisPortDef, OUT_PORT,
};
pub(crate) use params::shared_params;
pub use params::{AnalysisParamDef, ParamKind};
pub use run::{
    run, run_with_cancel, AnalysisGraphOutput, ExportOutput, NodeOutput, RhaiNodeOutput,
    RhaiPortOutput, VisualizerOutput,
};
pub use sinks::{all as all_sinks, detail_json as sink_detail_json, sink, sink_for, IN_PORT};
pub use spec::{AnalysisGraphSpec, AnalysisNode};
pub use typecheck::{typecheck, TypecheckResult, TypecheckWarning};

/// Validate `spec` without computing anything: the same compile check [`run`] starts
/// with (unique ids, known kinds, declared params and ranges, edge endpoints, ports,
/// terminal sinks and edge types). Used by the MCP install boundary so an invalid graph
/// is rejected before it is stored.
pub fn validate(spec: &AnalysisGraphSpec) -> Result<(), AnalysisGraphError> {
    compile::compile(spec).map(|_| ())
}

/// Shape a computed graph run into the shared response envelope, reading the project's
/// effective window and shared params from `state`'s UI snapshot (the app command path).
pub fn response_envelope_for_state(
    spec: &AnalysisGraphSpec,
    output: &AnalysisGraphOutput,
    state: &crate::state::WindowState,
) -> serde_json::Value {
    let setup = resolve::ProjectSetup::read(state);
    envelope::response_envelope(spec, output, setup.window(), setup.params())
}

/// Shape a computed graph run into the bounded agent envelope, reading the project's
/// window and shared params from `state` (the app command path with an explicit global
/// [`crate::audio::analysis::Shape`] bound). The visualizer value is only included when
/// `shape` is `Full`.
pub fn response_envelope_bounded_for_state(
    spec: &AnalysisGraphSpec,
    output: &AnalysisGraphOutput,
    state: &crate::state::WindowState,
    shape: crate::audio::analysis::Shape,
    max_points: Option<usize>,
    point_selection: crate::audio::analysis::PointSelection,
    axis: crate::audio::analysis::Axis,
) -> serde_json::Value {
    let setup = resolve::ProjectSetup::read(state);
    let mode = crate::audio::analysis::setup::OutputMode {
        shape,
        max_points,
        point_selection,
        axis,
        preview_records: crate::audio::analysis::DEFAULT_PREVIEW_RECORDS,
    };
    envelope::response_envelope_bounded(spec, output, setup.window(), setup.params(), &mode)
}

pub use visualizer::{
    visualizer_axis, visualizer_edge_type, visualizer_family, VisualizerKind, VIZ_PREFIX,
};

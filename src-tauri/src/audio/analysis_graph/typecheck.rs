//! Edge type checking for analysis graphs (M48.A).
//!
//! A source feeding a sink requires an exact `Family` match. An `Axis` mismatch is a
//! warning only until M48.D formalizes the mapping.

use super::{Axis, EdgeType};

/// The outcome of checking that a source edge may feed a sink port.
#[derive(Debug, Clone, PartialEq)]
pub struct TypecheckResult {
    pub ok: bool,
    pub warnings: Vec<TypecheckWarning>,
}

/// A non-fatal type mismatch between a source and a sink edge.
#[derive(Debug, Clone, PartialEq)]
pub enum TypecheckWarning {
    AxisMismatch { source: Axis, sink: Axis },
}

/// Check whether `source` may feed `sink`: families must match exactly; a differing
/// axis is reported as a warning while the family matches.
pub fn typecheck(source: &EdgeType, sink: &EdgeType) -> TypecheckResult {
    if source.family != sink.family {
        return TypecheckResult {
            ok: false,
            warnings: Vec::new(),
        };
    }
    let mut warnings = Vec::new();
    if source.axis != sink.axis {
        warnings.push(TypecheckWarning::AxisMismatch {
            source: source.axis,
            sink: sink.axis,
        });
    }
    TypecheckResult { ok: true, warnings }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::audio::analyzers::Family;

    fn edge(family: Family, axis: Axis) -> EdgeType {
        EdgeType { family, axis }
    }

    #[test]
    fn family_mismatch_is_an_error() {
        let source = edge(Family::Series, Axis::Time);
        let sink = edge(Family::Spectrum, Axis::Frequency);
        let result = typecheck(&source, &sink);
        assert!(!result.ok);
        assert!(result.warnings.is_empty());
    }

    #[test]
    fn axis_mismatch_within_a_family_warns_only() {
        let source = edge(Family::Series, Axis::Time);
        let sink = edge(Family::Series, Axis::Channel);
        let result = typecheck(&source, &sink);
        assert!(result.ok);
        assert_eq!(
            result.warnings,
            vec![TypecheckWarning::AxisMismatch {
                source: Axis::Time,
                sink: Axis::Channel,
            }]
        );
    }

    #[test]
    fn matching_edges_pass_cleanly() {
        let typed = edge(Family::Spectrum, Axis::Frequency);
        let result = typecheck(&typed, &typed);
        assert!(result.ok);
        assert!(result.warnings.is_empty());
    }
}

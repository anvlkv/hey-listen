//! The analyzer → axis map (M48.A).
//!
//! The `Family` stays owned by [`crate::audio::analyzers::family_of`]; this module
//! only adds the implied output axis. `AnalyzerId` is the source of truth, so the
//! exhaustive match below keeps the two in step.

use crate::audio::analyzers::{family_of, AnalyzerId, Family};

use super::Axis;

/// The implied output axis for an analyzer id.
///
/// Derived from [`family_of`], so the analyzer set stays owned there: the family gives
/// the dimension meaning and only the few variants that share a family but differ in
/// axis are refined here (`Mfcc` is indexed, `Spatial` is per-channel).
pub fn analyzer_axis(id: AnalyzerId) -> Axis {
    match family_of(id) {
        Family::Scalar => Axis::Scalar,
        Family::Spectrum | Family::Spectrogram => Axis::Frequency,
        Family::Matrix => match id {
            AnalyzerId::Mfcc => Axis::Bin,
            _ => Axis::Band,
        },
        Family::Events | Family::Notes => Axis::Time,
        Family::Series => match id {
            AnalyzerId::Spatial => Axis::Channel,
            _ => Axis::Time,
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use strum::IntoEnumIterator;

    #[test]
    fn every_analyzer_has_an_axis() {
        for id in AnalyzerId::iter() {
            // The match is exhaustive by construction; this pins the interesting ones.
            let axis = analyzer_axis(id);
            assert!(!axis.as_ref().is_empty());
        }
        assert_eq!(analyzer_axis(AnalyzerId::Spectrum), Axis::Frequency);
        assert_eq!(analyzer_axis(AnalyzerId::Spectrogram), Axis::Frequency);
        assert_eq!(analyzer_axis(AnalyzerId::Mfcc), Axis::Bin);
        assert_eq!(analyzer_axis(AnalyzerId::MelSpectrogram), Axis::Band);
        assert_eq!(analyzer_axis(AnalyzerId::Spatial), Axis::Channel);
        assert_eq!(analyzer_axis(AnalyzerId::NoteMetrics), Axis::Time);
        assert_eq!(analyzer_axis(AnalyzerId::Levels), Axis::Scalar);
    }
}

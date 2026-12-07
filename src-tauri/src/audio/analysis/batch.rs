//! Window slicing shared by [`run_window_with`](super::run_window_with) and the
//! `channels` sweep (M45.B).
//!
//! A sweep runs the same tool once per output channel; the slice and the active filter
//! are identical across channels, so both paths take the region from this one helper and
//! neither restates the clamp logic.

use crate::audio::graph::GraphSpec;

use super::AnalysisError;

/// Slice `start..end` (source seconds, clamped to the source) and read the active filter.
///
/// Returns `(region, channels, sample_rate, filter)` where `region` is the interleaved
/// copy of the windowed samples. Errors with [`AnalysisError::NoSource`] or
/// [`AnalysisError::EmptyWindow`] exactly as the engine's window slice always has.
pub(crate) fn slice_window(
    state: &crate::state::WindowState,
    start: f64,
    end: f64,
) -> Result<(Vec<f32>, u16, u32, Option<GraphSpec>), AnalysisError> {
    // Read the source and the filter under the lock, then release it before the
    // CPU-bound work runs.
    let guard = state
        .audio
        .source
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    let source = guard.as_ref().ok_or(AnalysisError::NoSource)?;

    let channels = source.channels.max(1) as usize;
    let frames = source.samples.len() / channels;
    let sample_rate = source.sample_rate.max(1);

    let first = ((start.max(0.0) * f64::from(sample_rate)).floor() as usize).min(frames);
    let last = ((end.max(0.0) * f64::from(sample_rate)).ceil() as usize)
        .min(frames)
        .max(first);
    if last <= first {
        return Err(AnalysisError::EmptyWindow);
    }
    let region = source.samples[first * channels..last * channels].to_vec();

    let filter = state
        .audio
        .filter
        .lock()
        .unwrap_or_else(|poison| poison.into_inner())
        .clone();

    Ok((region, source.channels.max(1), sample_rate, filter))
}

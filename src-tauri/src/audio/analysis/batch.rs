//! Window slicing shared by [`run_window_with`](super::run_window_with) and the
//! `channels` sweep (M45.B).
//!
//! A sweep runs the same tool once per output channel; the slice and the active filter
//! are identical across channels, so both paths take the region from this one helper and
//! neither restates the clamp logic.

use crate::audio::graph::GraphSpec;

use super::AnalysisError;

/// The half-open source bounds of the window `start..end` (source seconds) in a source of
/// `frames` frames at `sample_rate`: the first sample at or after `start`
/// (`ceil(start * sr)`) through the first sample at or after `end` (`ceil(end * sr)`),
/// clamped to the source. `None` when the clamp is empty.
///
/// This is the one place the window rule is written down: [`slice_window`] and the saved
/// comparison's window capture both take their bounds from it.
pub(crate) fn window_bounds(
    frames: usize,
    sample_rate: u32,
    start: f64,
    end: f64,
) -> Option<(usize, usize)> {
    let rate = f64::from(sample_rate.max(1));
    let first = ((start.max(0.0) * rate).ceil() as usize).min(frames);
    let last = ((end.max(0.0) * rate).ceil() as usize)
        .min(frames)
        .max(first);
    (last > first).then_some((first, last))
}

/// One sliced project window: the interleaved region, its layout, the active filter and
/// the source time its first sample sits at.
pub(crate) struct WindowSlice {
    /// Interleaved copy of the windowed samples.
    pub(crate) region: Vec<f32>,
    pub(crate) channels: u16,
    pub(crate) sample_rate: u32,
    pub(crate) filter: Option<GraphSpec>,
    /// The source second of the region's first sample (`first as f64 / sample_rate`) —
    /// the value a result re-bases onto, not the requested `start`.
    pub(crate) origin: f64,
}

/// Slice `start..end` (source seconds, clamped to the source) and read the active filter.
///
/// Errors with [`AnalysisError::NoSource`] or [`AnalysisError::EmptyWindow`] exactly as
/// the engine's window slice always has.
pub(crate) fn slice_window(
    state: &crate::state::WindowState,
    start: f64,
    end: f64,
) -> Result<WindowSlice, AnalysisError> {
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

    let (first, last) =
        window_bounds(frames, sample_rate, start, end).ok_or(AnalysisError::EmptyWindow)?;
    let origin = first as f64 / f64::from(sample_rate);
    let region = source.samples[first * channels..last * channels].to_vec();

    let filter = state
        .audio
        .filter
        .lock()
        .unwrap_or_else(|poison| poison.into_inner())
        .clone();

    Ok(WindowSlice {
        region,
        channels: source.channels.max(1),
        sample_rate,
        filter,
        origin,
    })
}

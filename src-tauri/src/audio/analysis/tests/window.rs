//! Window slicing and re-base origin tests (M50.G.B, finding F-2).
//!
//! The slice is half-open in source seconds: samples with `start <= n / sr < end`,
//! i.e. `first = ceil(start * sr)`, `last = ceil(end * sr)`, and the result re-bases onto
//! the first sample's source time `first / sr` (not the requested `start`).

use std::sync::Arc;

use crate::audio::analysis::{
    run_window, window_bounds, AnalysisResult, SharedParams, ToolOptions, WindowKind,
};
use crate::audio::analyzers::AnalyzerId;
use crate::state::{SourceData, WindowState};

use super::{params, RATE};

/// A source with an impulse at sample `5925` (just before `0.12345 * 48000 = 5925.6`).
fn pulse_source() -> SourceData {
    let mut samples = vec![0.0f32; RATE as usize];
    samples[5925] = 0.8;
    SourceData {
        samples,
        sample_rate: RATE,
        channels: 1,
    }
}

fn state_with(source: SourceData) -> Arc<WindowState> {
    let state = WindowState::default();
    *state
        .audio
        .source
        .lock()
        .unwrap_or_else(|poison| poison.into_inner()) = Some(source);
    Arc::new(state)
}

fn options() -> ToolOptions {
    ToolOptions::default()
}

fn params_with_hop() -> SharedParams {
    let mut p: SharedParams = params(1024);
    p.hop = 0.01;
    p.window_fn = WindowKind::Hann;
    p
}

#[test]
fn window_bounds_are_both_ceilings_clamped_to_the_source() {
    // Unaligned: ceil(0.12345 * 48000) = 5926, ceil(0.87345 * 48000) = 41926.
    assert_eq!(
        window_bounds(48_000, RATE, 0.12345, 0.87345),
        Some((5926, 41926))
    );
    // Aligned windows are unchanged (floor == ceil).
    assert_eq!(
        window_bounds(48_000, RATE, 0.125, 0.875),
        Some((6000, 42000))
    );
    // Clamped to the source, and an empty clamp is `None`.
    assert_eq!(window_bounds(100, RATE, -1.0, 10.0), Some((0, 100)));
    assert_eq!(window_bounds(100, RATE, 0.5, 0.5), None);
}

#[test]
fn an_unaligned_window_excludes_the_pre_window_pulse() {
    // The pulse at sample 5925 lies before ceil(0.12345 * 48000) = 5926, so the
    // half-open window `0.12345..0.87345` must exclude it: 36000 samples, peak 0.
    let state = state_with(pulse_source());
    let result = run_window(
        &state,
        AnalyzerId::Levels,
        0.12345,
        0.87345,
        &params_with_hop(),
        &options(),
    )
    .expect("levels");
    match result {
        AnalysisResult::Levels(levels) => {
            assert_eq!(levels.frames, 36_000, "slice length");
            assert!(levels.peak < 1e-6, "pulse included: peak = {}", levels.peak);
        }
        other => panic!("unexpected result: {other:?}"),
    }
}

#[test]
fn the_result_rebases_onto_the_first_sample_and_frame_count_drops() {
    let state = state_with(pulse_source());
    let result = run_window(
        &state,
        AnalyzerId::FrameRms,
        0.12345,
        0.87345,
        &params_with_hop(),
        &options(),
    )
    .expect("frameRms");
    let series = match result {
        AnalysisResult::FrameRms(r) => r,
        other => panic!("unexpected result: {other:?}"),
    };
    let origin = 5926.0 / f64::from(RATE);
    assert!(
        (series.window_start - origin).abs() < 1e-9,
        "windowStart = {}, expected {origin}",
        series.window_start
    );
    // The 36000-sample slice at a 480-sample hop gives 149 frames (the old 36001-sample
    // slice with the requested-start origin had 150).
    assert_eq!(series.frames, 149, "frames = {}", series.frames);
    let first = f64::from(series.times[0]);
    assert!(
        first >= origin - 1e-6,
        "times[0] = {first} < origin {origin}"
    );
}

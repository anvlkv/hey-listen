//! The three `PitchResult` tools — pYIN, YIN and autocorrelation.
//!
//! Shared shape: each tool resolves its f0 range from the options, runs its tracker on
//! the pitch grid, and wraps the frames into a `PitchResult` through `pitch_series`. The
//! trackers disagree on timestamp and voicing conventions, which is why they live here
//! together rather than in the big dispatcher: every `PitchResult` reports frame-centre
//! times (`(i·hop + fft/2)/sr`) and voicing as "a finite, positive f0 on a non-silent
//! frame" (see `pitch_yin` and `pyin`).

use oxiaudio::AudioBuffer;

use super::super::support::pitch_series;
use super::super::{AnalysisResult, ToolOptions};
use crate::audio::analyzers::AnalyzerId;

/// The pitch tools' shared arm: pYIN, YIN or autocorrelation. Returns `None` for any
/// other tool so the dispatcher can fall through to its own arms.
pub(super) fn pitch_result(
    tool: AnalyzerId,
    lib_buf: &impl Fn() -> AudioBuffer<f32>,
    sample_rate: u32,
    pitch_fft: usize,
    pitch_hop: usize,
    options: &ToolOptions,
) -> Option<AnalysisResult> {
    match tool {
        AnalyzerId::PitchPyin => {
            let (min_f0, max_f0) = options.pyin_range();
            let output =
                super::super::pyin::detect(&lib_buf(), pitch_fft, pitch_hop, min_f0, max_f0);
            // The realized domain (bin centres inside the request, limited by the lags the
            // frame allows), not an echo of the requested bounds.
            let effective =
                super::super::pyin::effective_range(sample_rate, pitch_fft, min_f0, max_f0);
            let mut result = pitch_series(output.frames, pitch_hop, sample_rate, effective);
            result.candidates = Some(output.candidates);
            result.octave_ambiguous = output.octave_ambiguous;
            Some(AnalysisResult::PitchPyin(result))
        }
        AnalyzerId::PitchYin => {
            let (min_f0, max_f0) = options.yin_range();
            let frames = super::super::pitch_yin::detect(
                &lib_buf(),
                pitch_fft,
                pitch_hop,
                min_f0,
                max_f0,
                options.yin_threshold(),
            );
            Some(AnalysisResult::PitchYin(pitch_series(
                frames,
                pitch_hop,
                sample_rate,
                (min_f0, max_f0),
            )))
        }
        AnalyzerId::PitchAutocorr => {
            let (min_f0, max_f0) = options.autocorr_range();
            // `detect_pitch_autocorr` reports frame-**start** times; every `PitchResult`
            // track reports frame **centres** (`(i·hop + fft/2)/sr`), so re-time the
            // autocorrelation frames to match YIN and pYIN.
            let frames: Vec<_> = oxiaudio::dsp::detect_pitch_autocorr(
                &lib_buf(),
                pitch_fft,
                pitch_hop,
                min_f0,
                max_f0,
            )
            .into_iter()
            .enumerate()
            .map(|(index, mut frame)| {
                frame.time_seconds = (index * pitch_hop) as f64 / f64::from(sample_rate)
                    + pitch_fft as f64 / (2.0 * f64::from(sample_rate));
                frame
            })
            .collect();
            Some(AnalysisResult::PitchAutocorr(pitch_series(
                frames,
                pitch_hop,
                sample_rate,
                (min_f0, max_f0),
            )))
        }
        _ => None,
    }
}

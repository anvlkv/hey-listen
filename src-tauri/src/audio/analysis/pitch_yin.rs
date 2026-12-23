//! YIN pitch tracking with an explicit f0 range, matching librosa 0.11 `yin`.
//!
//! `oxiaudio`'s `PitchTracker` marks a frame voiced only when the CMNDF trough crosses
//! its absolute threshold (`confidence >= 1 - threshold`), so a frame whose best trough is
//! the global minimum but whose CMNDF value sits above the threshold is reported unvoiced
//! even though librosa's `yin` (which falls back to the global minimum and returns a
//! finite f0) reports it voiced. The reference defines a frame as voiced when the frame is
//! non-silent (`mean(frame²) > 1e-12`) and the returned f0 is finite and positive, so this
//! module computes the same candidate list as `oxiaudio` (first local minimum below the
//! threshold, else the global minimum, parabolic refinement) but marks such a frame voiced.
//!
//! The CMNDF and parabolic refinement are the shared YIN helpers in [`pitch_common`] (the
//! same ones ranged pYIN uses), so the two trackers stay consistent and the helper code is
//! not duplicated.

use oxiaudio::dsp::PitchFrame;
use oxiaudio::AudioBuffer;

use super::pitch_common;

/// Below this mean-square a frame is silence: no f0 is reported whatever the CMNDF says.
pub(super) const MIN_FRAME_ENERGY: f32 = 1e-12;
/// YIN's default absolute threshold.
const DEFAULT_THRESHOLD: f32 = 0.12;

/// Detect f0 with YIN over `min_f0..max_f0` Hz.
///
/// Returns one frame per hop with frame-centre times (`(i·hop + frame/2)/sr`), matching
/// the other pitch trackers. A frame is voiced when its periodicity trough yields a
/// finite, positive f0 and the frame is not silent — the reference's voicing rule — not
/// only when the trough crosses `threshold`.
pub(super) fn detect(
    buf: &AudioBuffer<f32>,
    frame_size: usize,
    hop_size: usize,
    min_f0: f32,
    max_f0: f32,
    threshold: f32,
) -> Vec<PitchFrame> {
    let samples = &buf.samples;
    let sr = buf.sample_rate as f32;
    if frame_size == 0 || hop_size == 0 || sr <= 0.0 || samples.len() < frame_size {
        return Vec::new();
    }
    let Some((min_period, max_period)) =
        pitch_common::librosa_periods(sr, frame_size, min_f0, max_f0)
    else {
        return Vec::new();
    };
    let domain = pitch_common::LagDomain {
        tau_min: min_period.max(1),
        tau_max: max_period,
    };
    let hop = hop_size.max(1);
    let n_frames = (samples.len() - frame_size) / hop + 1;
    let threshold = if threshold.is_finite() && threshold > 0.0 {
        threshold.min(1.0)
    } else {
        DEFAULT_THRESHOLD
    };
    let mut frames = Vec::with_capacity(n_frames);
    for frame_index in 0..n_frames {
        let start = frame_index * hop;
        let frame = &samples[start..start + frame_size];
        let time_seconds = ((start as f64) + frame_size as f64 / 2.0) / f64::from(buf.sample_rate);
        let energy = pitch_common::mean_square(frame);
        let is_voiced = energy > MIN_FRAME_ENERGY;
        let estimate = pitch_common::yin_estimate(frame, sr, domain, threshold);
        frames.push(match estimate {
            Some((frequency, confidence))
                if is_voiced && frequency.is_finite() && frequency > 0.0 =>
            {
                PitchFrame {
                    time_seconds,
                    frequency_hz: frequency,
                    confidence,
                    is_voiced: true,
                }
            }
            _ => PitchFrame {
                time_seconds,
                frequency_hz: 0.0,
                confidence: 0.0,
                is_voiced: false,
            },
        });
    }
    frames
}

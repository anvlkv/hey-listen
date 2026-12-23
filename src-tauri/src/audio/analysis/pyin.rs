//! pYIN with an **explicit** f0 search range.
//!
//! `oxiaudio` 0.2's `detect_pitch_pyin` hardcodes a 50–2000 Hz search window (its tau
//! bounds are fixed), which excludes the high fundamentals of most bird vocalisations and
//! makes cross-tracker agreement unevaluable above 2 kHz (hey-listen-report §2.2/§6.2).
//! The crate exposes no ranged pYIN, so this module is the reference algorithm (librosa
//! 0.11 `pyin`) with the tau bounds taken from the tool's `minF0Hz`/`maxF0Hz`:
//!
//! - YIN candidates over 100 thresholds `linspace(0, 1, 101)` weighted by a Beta(2, 18)
//!   prior, each trough weighted by a Boltzmann prior and the `no_trough_prob` fallback
//!   (`observation` module);
//! - a Viterbi pass over a fine pitch-bin grid (0.1 semitone) with librosa's local
//!   triangular transition and voiced/unvoiced switch (`viterbi` module).
//!
//! The pitch *bins* reported are the crate's semitone grid (A0 = 27.5 Hz, 108 bins to
//! B8), so a reported f0 is quantized to a semitone like the crate's own pYIN, and only
//! bins whose **centre** lies inside the requested range are reportable; when a range is
//! thinner than the grid (or the frame cannot realize it), nothing is reported and
//! [`effective_range`] says so rather than echoing the request. Ranges too narrow for
//! librosa's fine-grid transition fall back to the semitone-grid decoder.

use oxiaudio::dsp::PitchFrame;
use oxiaudio::AudioBuffer;

use super::pitch_common;
use super::pitch_common::{bin_centre_hz, bin_to_freq, freq_to_bin, N_BINS};
use crate::audio::analysis::CandidateGrid;

mod candidates;
mod observation;
mod semitone;
mod viterbi;

use observation::{PitchBins, Thresholds, N_BINS_PER_SEMITONE};

/// Probability floor before taking the log (avoids `log(0)`).
const LOG_FLOOR: f64 = 1e-30;

/// The detector's output: one frame per hop, plus the candidate evidence behind each
/// frame's choice.
#[derive(Default)]
pub(super) struct PyinOutput {
    pub frames: Vec<PitchFrame>,
    /// Frame-major `frames × N_BINS` candidate probabilities, aligned with `frames`.
    pub candidates: CandidateGrid,
    /// Parallel to `frames`: a comparable octave-away candidate competes with the choice.
    pub octave_ambiguous: Vec<bool>,
}

/// Detect f0 with pYIN over `min_f0..max_f0` Hz.
///
/// `buf` must already be the mono signal the engine analyses. Returns one frame per hop,
/// with unvoiced frames having `frequency_hz == 0.0`, and the per-frame candidate grid
/// those frames were chosen from (see the `candidates` module).
pub(super) fn detect(
    buf: &AudioBuffer<f32>,
    frame_size: usize,
    hop_size: usize,
    min_f0: f32,
    max_f0: f32,
) -> PyinOutput {
    let samples = &buf.samples;
    let sr = buf.sample_rate as f32;
    if frame_size == 0 || hop_size == 0 || sr <= 0.0 || samples.len() < frame_size {
        return PyinOutput::default();
    }
    let Some(domain) = domain(sr, frame_size, min_f0, max_f0) else {
        return PyinOutput::default();
    };
    if domain.range(sr).is_none() {
        return PyinOutput::default();
    }
    let hop = hop_size.max(1);
    let n_frames = (samples.len() - frame_size) / hop + 1;
    let fine = PitchBins::new(min_f0, max_f0).filter(|bins| {
        let max_semitones = viterbi::max_semitones_per_frame(hop, sr);
        let width = viterbi::transition_width(max_semitones, N_BINS_PER_SEMITONE);
        viterbi::fine_grid_viable(bins.n_bins, width)
    });
    match fine {
        Some(bins) => fine_detect(
            buf, frame_size, hop, n_frames, sr, min_f0, max_f0, &bins, &domain,
        ),
        None => semitone::detect(buf, frame_size, hop, n_frames, sr, domain),
    }
}

/// The librosa-faithful detector over the fine pitch-bin grid, quantized back to the
/// semitone grid for reporting.
#[allow(clippy::too_many_arguments)]
fn fine_detect(
    buf: &AudioBuffer<f32>,
    frame_size: usize,
    hop: usize,
    n_frames: usize,
    sr: f32,
    min_f0: f32,
    max_f0: f32,
    bins: &PitchBins,
    domain: &Domain,
) -> PyinOutput {
    let Some((min_period, max_period)) =
        pitch_common::librosa_periods(sr, frame_size, min_f0, max_f0)
    else {
        return PyinOutput::default();
    };
    let thresholds = Thresholds::new();
    let samples = &buf.samples;
    let observed: Vec<observation::FrameObservation> = (0..n_frames)
        .map(|frame_index| {
            let start = frame_index * hop;
            let frame = &samples[start..start + frame_size];
            let cmnd = pitch_common::cmndf(frame, max_period);
            observation::observe(&cmnd, min_period, max_period, bins, sr, &thresholds)
        })
        .collect();
    let observations: Vec<Vec<f64>> = observed
        .iter()
        .map(|frame| viterbi::state_observation(bins.n_bins, &frame.bins, frame.voiced_prob))
        .collect();
    let max_semitones = viterbi::max_semitones_per_frame(hop, sr);
    let width = viterbi::transition_width(max_semitones, N_BINS_PER_SEMITONE);
    let transition = viterbi::transition_matrix(bins.n_bins, width);
    let path = viterbi::decode(
        &observations,
        &transition,
        2 * bins.n_bins,
        viterbi::TINY_PROB,
    );

    let rate = f64::from(buf.sample_rate);
    let frames: Vec<PitchFrame> = (0..n_frames)
        .map(|frame_index| {
            let time_seconds = ((frame_index * hop) as f64 + frame_size as f64 / 2.0) / rate;
            let state = path.get(frame_index).copied().unwrap_or(bins.n_bins);
            let voiced = state < bins.n_bins;
            let frequency = if voiced {
                // Quantize the decoded fine f0 onto the crate's semitone grid, clamped
                // into the realized domain.
                let bin =
                    freq_to_bin(bins.freqs[state] as f32).clamp(domain.bin_min, domain.bin_max);
                bin_to_freq(bin)
            } else {
                0.0
            };
            pitch_common::frame(
                time_seconds,
                frequency,
                observed[frame_index].voiced_prob as f32,
                voiced,
            )
        })
        .collect();

    // The candidate grid aggregates the fine observation onto the semitone bins.
    let mut obs_voiced = vec![vec![0.0f64; N_BINS]; n_frames];
    let mut voiced_prob = vec![0.0f64; n_frames];
    for (frame_index, frame) in observed.iter().enumerate() {
        for (bin, &probability) in frame.bins.iter().enumerate() {
            let semitone = freq_to_bin(bins.freqs[bin] as f32);
            if (domain.bin_min..=domain.bin_max).contains(&semitone) {
                obs_voiced[frame_index][semitone] += probability;
                voiced_prob[frame_index] += probability;
            }
        }
    }
    let candidates = candidates::grid(&obs_voiced, &voiced_prob);
    let semitone_path: Vec<usize> = frames
        .iter()
        .map(|frame| {
            if frame.is_voiced {
                freq_to_bin(frame.frequency_hz)
            } else {
                N_BINS
            }
        })
        .collect();
    let octave_ambiguous = candidates::octave_ambiguous(&candidates, &semitone_path);
    PyinOutput {
        frames,
        candidates,
        octave_ambiguous,
    }
}

/// The f0 domain a call can actually realize: the semitone bins whose centre lies
/// inside the requested range, further limited by the lags the frame and sample rate
/// allow. `(0.0, 0.0)` means nothing in the request is representable (or realizable),
/// so no frame is reported voiced.
pub(super) fn effective_range(
    sample_rate: u32,
    frame_size: usize,
    min_f0: f32,
    max_f0: f32,
) -> (f32, f32) {
    let sr = sample_rate as f32;
    domain(sr, frame_size, min_f0, max_f0)
        .and_then(|domain| domain.range(sr))
        .unwrap_or((0.0, 0.0))
}

/// The realized search domain: the lags the CMNDF can search and the bins it may report.
#[derive(Debug, Clone, Copy)]
struct Domain {
    tau_min: usize,
    tau_max: usize,
    bin_min: usize,
    bin_max: usize,
}

impl Domain {
    /// The frequency interval this domain reports, or `None` when the lag bounds leave
    /// no room for the bins.
    fn range(&self, sample_rate: f32) -> Option<(f32, f32)> {
        let low = bin_to_freq(self.bin_min).max(sample_rate / self.tau_max as f32);
        let high = bin_to_freq(self.bin_max).min(sample_rate / self.tau_min as f32);
        (low <= high).then_some((low, high))
    }
}

/// Resolve the realized domain, or `None` when the request cannot be realized.
fn domain(sample_rate: f32, frame_size: usize, min_f0: f32, max_f0: f32) -> Option<Domain> {
    if frame_size == 0 || sample_rate <= 0.0 {
        return None;
    }
    let tau_min = ((sample_rate / max_f0.max(1.0)).floor() as usize).max(2);
    let tau_max = ((sample_rate / min_f0.max(1.0)).ceil() as usize).min(frame_size / 2);
    if tau_max <= tau_min {
        return None;
    }
    // Rounding a range endpoint to the nearest bin can land its centre outside the
    // request, so narrow both ends until every reportable centre is inside it.
    let mut bin_min = freq_to_bin(min_f0.max(1.0));
    let mut bin_max = freq_to_bin(max_f0.max(min_f0));
    while bin_min <= bin_max && bin_centre_hz(bin_min) < f64::from(min_f0) {
        bin_min += 1;
    }
    while bin_min <= bin_max && bin_centre_hz(bin_max) > f64::from(max_f0) {
        bin_max -= 1;
    }
    (bin_min <= bin_max).then_some(Domain {
        tau_min,
        tau_max,
        bin_min,
        bin_max,
    })
}

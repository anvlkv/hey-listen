//! The semitone-grid pYIN decoder, kept as the fallback for ranges too narrow for
//! librosa's fine-grid transition (e.g. a request thinner than a semitone), which the
//! unit tests pin as the engine's realized-domain behaviour.
//!
//! It is the engine's original algorithm: 19 Beta-weighted thresholds over the semitone
//! bins, a geometric-decay transition across semitone steps, and a voiced/unvoiced state.
//! It shares the CMNDF, trough search, parabolic refinement and Viterbi decoder with the
//! fine-grid detector (`pitch_common`, `viterbi`), so the two paths cannot drift apart.

use oxiaudio::dsp::PitchFrame;
use oxiaudio::AudioBuffer;

use super::super::pitch_common;
use super::super::pitch_common::{bin_to_freq, freq_to_bin, N_BINS};
use super::candidates;
use super::viterbi;
use super::{Domain, PyinOutput, LOG_FLOOR};

/// The geometric step decay across semitone steps.
const PITCH_STEP_DECAY: f64 = 0.7;
/// Voiced-to-voiced (same bin) / voiced-to-unvoiced split.
const VOICED_VOICED_SAME: f64 = 0.99;
const VOICED_UNVOICED: f64 = 0.01;
const UNVOICED_UNVOICED: f64 = 0.99;

/// The semitone-grid decoder: 19 thresholds `0.05 … 0.95`, geometric transition, and the
/// voiced/unvoiced state, reporting semitone-bin centres.
pub(super) fn detect(
    buf: &AudioBuffer<f32>,
    frame_size: usize,
    hop: usize,
    n_frames: usize,
    sr: f32,
    domain: Domain,
) -> PyinOutput {
    let Domain {
        tau_min,
        tau_max,
        bin_min,
        bin_max,
    } = domain;
    let samples = &buf.samples;
    let n_states = N_BINS + 1;
    let unvoiced_state = N_BINS;
    let mut obs_voiced: Vec<Vec<f64>> = vec![vec![0.0; N_BINS]; n_frames];
    let mut voiced_prob = vec![0.0f64; n_frames];
    let thresholds: Vec<f32> = (1..=19).map(|i| i as f32 * 0.05).collect();
    let threshold_weights = beta_weights(&thresholds);
    for frame_index in 0..n_frames {
        let start = frame_index * hop;
        let frame = &samples[start..start + frame_size];
        let cmnd = pitch_common::cmndf(frame, tau_max);
        let troughs = pitch_common::troughs(&cmnd, tau_min, tau_max);
        for (threshold_index, &threshold) in thresholds.iter().enumerate() {
            let Some(tau) = troughs.iter().copied().find(|&tau| cmnd[tau] < threshold) else {
                continue;
            };
            let (lag, _) = pitch_common::refined_lag(&cmnd, tau);
            if lag <= 0.0 {
                continue;
            }
            let frequency = sr / lag;
            let bin = freq_to_bin(frequency);
            if bin < bin_min || bin > bin_max {
                continue;
            }
            let weight = threshold_weights[threshold_index] as f64;
            obs_voiced[frame_index][bin] += weight;
            voiced_prob[frame_index] += weight;
        }
    }
    let transition = semitone_transition(n_states, unvoiced_state);
    let observations: Vec<Vec<f64>> = (0..n_frames)
        .map(|frame_index| {
            let mut values = obs_voiced[frame_index].clone();
            values.push((1.0 - voiced_prob[frame_index]).max(0.0));
            values
        })
        .collect();
    let path = viterbi::decode(&observations, &transition, n_states, LOG_FLOOR);
    let frames = (0..n_frames)
        .map(|frame_index| {
            let time_seconds =
                ((frame_index * hop) as f64 + frame_size as f64 / 2.0) / f64::from(buf.sample_rate);
            let state = path[frame_index];
            let voiced = state != unvoiced_state && (bin_min..=bin_max).contains(&state);
            let confidence = if voiced {
                observations[frame_index][state]
                    .max(LOG_FLOOR)
                    .clamp(0.0, 1.0) as f32
            } else {
                0.0
            };
            pitch_common::frame(
                time_seconds,
                if voiced { bin_to_freq(state) } else { 0.0 },
                confidence,
                voiced,
            )
        })
        .collect::<Vec<PitchFrame>>();
    let candidates = candidates::grid(&obs_voiced, &voiced_prob);
    let octave_ambiguous = candidates::octave_ambiguous(&candidates, &path);
    PyinOutput {
        frames,
        candidates,
        octave_ambiguous,
    }
}

/// The semitone-grid fallback's transition matrix (probabilities, row-major).
fn semitone_transition(n_states: usize, unvoiced_state: usize) -> Vec<f64> {
    let mut transition = vec![0.0f64; n_states * n_states];
    for from in 0..N_BINS {
        let mut weights = vec![0.0f64; N_BINS];
        let mut row_sum = VOICED_UNVOICED;
        for (to, weight) in weights.iter_mut().enumerate() {
            let distance = from.abs_diff(to) as i32;
            *weight = if distance == 0 {
                VOICED_VOICED_SAME
            } else {
                VOICED_VOICED_SAME * PITCH_STEP_DECAY.powi(distance)
            };
            row_sum += *weight;
        }
        for (to, &weight) in weights.iter().enumerate() {
            transition[from * n_states + to] = weight / row_sum;
        }
        transition[from * n_states + unvoiced_state] = VOICED_UNVOICED / row_sum;
    }
    let unvoiced_to_voiced = (1.0 - UNVOICED_UNVOICED) / N_BINS as f64;
    for to in 0..N_BINS {
        transition[unvoiced_state * n_states + to] = unvoiced_to_voiced;
    }
    transition[unvoiced_state * n_states + unvoiced_state] = UNVOICED_UNVOICED;
    transition
}

/// Beta(2, 18) weights at the given thresholds, normalized to sum to 1.
fn beta_weights(thresholds: &[f32]) -> Vec<f32> {
    let weights: Vec<f64> = thresholds
        .iter()
        .map(|&threshold| {
            let threshold = threshold as f64;
            threshold.powf(1.0) * (1.0 - threshold).powf(17.0)
        })
        .collect();
    let sum: f64 = weights.iter().sum();
    if sum > 0.0 {
        weights
            .iter()
            .map(|&weight| (weight / sum) as f32)
            .collect()
    } else {
        vec![1.0 / thresholds.len() as f32; thresholds.len()]
    }
}

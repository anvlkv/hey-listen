//! pYIN's Viterbi decoder: librosa 0.11's local triangular transition matrix combined
//! with a voiced/unvoiced switch probability, over the fine pitch-bin grid.
//!
//! librosa builds `transition_local(n_pitch_bins, max_semitones·n_bins_per_semitone + 1,
//! window="triangle", wrap=False)` (a `max_semitones`-bin neighbourhood, triangular and
//! row-normalized), combines it with `transition_loop(2, 1 − switch_prob)` by Kronecker
//! product, and runs Viterbi from a uniform initial distribution. This module does the
//! same in `f64` log space.

/// A candidate transition bound: the most semitones a frame may move at
/// `max_transition_rate` (35.92 semitones/s).
const MAX_TRANSITION_RATE: f64 = 35.92;
/// Voiced ↔ unvoiced switch probability per frame.
const SWITCH_PROB: f64 = 0.01;
/// librosa's `tiny(prob)` for `f64`: the smallest usable positive probability.
pub(super) const TINY_PROB: f64 = f64::MIN_POSITIVE;

/// The maximum number of semitones the pitch may move in one hop, rounded like librosa
/// (`round(max_transition_rate·12·hop/sr)`).
pub(super) fn max_semitones_per_frame(hop: usize, sample_rate: f32) -> usize {
    let semitones = MAX_TRANSITION_RATE * 12.0 * hop as f64 / f64::from(sample_rate);
    semitones.round().max(0.0) as usize
}

/// The transition matrix width (the local triangular window's length) for `n_bins` and
/// `max_semitones`: `max_semitones·bins_per_semitone + 1`, so the decoder can move
/// `max_semitones` semitones per hop.
pub(super) fn transition_width(max_semitones: usize, bins_per_semitone: usize) -> usize {
    max_semitones * bins_per_semitone + 1
}

/// Whether the fine grid supports librosa's transition window: the local triangular
/// window must fit inside the grid, and the grid must have at least two bins.
pub(super) fn fine_grid_viable(n_bins: usize, width: usize) -> bool {
    n_bins >= 2 && width <= n_bins
}

/// The `2·n_states` transition matrix of librosa's pYIN: `kron(transition_loop(2, 1 −
/// switch_prob), transition_local(n_bins, width, triangle, wrap=False))`.
///
/// State order is `[voiced bins 0..n_bins, unvoiced bins 0..n_bins]`, matching librosa's
/// `states < n_pitch_bins` voicing test.
pub(super) fn transition_matrix(n_bins: usize, width: usize) -> Vec<f64> {
    let local = local_triangle(n_bins, width);
    let n_states = 2 * n_bins;
    let mut transition = vec![0.0f64; n_states * n_states];
    // t_switch = [[1−s, s], [s, 1−s]]: self-loop `1 − switch_prob`, switch `switch_prob`.
    let stay = 1.0 - SWITCH_PROB;
    for from_phase in 0..2 {
        for to_phase in 0..2 {
            let factor = if from_phase == to_phase {
                stay
            } else {
                SWITCH_PROB
            };
            for from_bin in 0..n_bins {
                let from = from_phase * n_bins + from_bin;
                for to_bin in 0..n_bins {
                    let to = to_phase * n_bins + to_bin;
                    transition[from * n_states + to] = factor * local[from_bin * n_bins + to_bin];
                }
            }
        }
    }
    transition
}

/// librosa's `transition_local(n_states, width, window="triangle", wrap=False)`:
/// a scipy `triangle` window (non-periodic) of length `width`, centre-padded to
/// `n_states`, rolled by `n_states/2 + i + 1`, zeroed outside the `i ± width/2` band,
/// and row-normalized.
fn local_triangle(n_states: usize, width: usize) -> Vec<f64> {
    let width = width.max(1).min(n_states);
    let half = width / 2;
    let window: Vec<f64> = (0..width)
        .map(|index| {
            let centre = (width as f64 - 1.0) / 2.0;
            let scale = if width.is_multiple_of(2) {
                width as f64 / 2.0
            } else {
                (width as f64 + 1.0) / 2.0
            };
            1.0 - (index as f64 - centre).abs() / scale
        })
        .collect();
    let mut transition = vec![0.0f64; n_states * n_states];
    for from in 0..n_states {
        // `pad_center(window, n_states)` places the window at `(n_states − width) / 2`,
        // then `np.roll` shifts it by `n_states/2 + from + 1` (mod `n_states`).
        let base = (n_states as isize - width as isize) / 2;
        let shift = (n_states / 2 + from + 1) as isize;
        for (offset, &value) in window.iter().enumerate() {
            let padded_index = base + offset as isize;
            let rolled = (padded_index + shift).rem_euclid(n_states as isize) as usize;
            transition[from * n_states + rolled] = value;
        }
        // Zero outside the `i ± width/2` band (librosa's `wrap=False` guard).
        let low = from.saturating_sub(half);
        let high = (from + half + 1).min(n_states);
        for to in 0..n_states {
            if to < low || to >= high {
                transition[from * n_states + to] = 0.0;
            }
        }
    }
    for from in 0..n_states {
        let row = &mut transition[from * n_states..(from + 1) * n_states];
        let sum: f64 = row.iter().sum();
        if sum > 0.0 {
            for value in row.iter_mut() {
                *value /= sum;
            }
        }
    }
    transition
}

/// The observation probabilities of one frame over the `2·n_bins` states: the voiced bins
/// and the per-bin unvoiced probability `(1 − voiced_prob) / n_bins`.
pub(super) fn state_observation(n_bins: usize, voiced_bins: &[f64], voiced_prob: f64) -> Vec<f64> {
    let mut observation = vec![0.0f64; 2 * n_bins];
    observation[..n_bins].copy_from_slice(voiced_bins);
    let unvoiced = (1.0 - voiced_prob.clamp(0.0, 1.0)) / n_bins as f64;
    for value in &mut observation[n_bins..] {
        *value = unvoiced;
    }
    observation
}

/// Viterbi decoding from uniform initial probabilities; returns the most likely state
/// per frame (indices into the state space).
///
/// `transition` is the `n_states × n_states` probability matrix (row-major), and
/// `observations[frame][state]` the state likelihoods. Probabilities are floored at
/// `log_floor` before taking the log (librosa uses `tiny(prob)`; the semitone fallback
/// keeps its older `1e-30` floor).
pub(super) fn decode(
    observations: &[Vec<f64>],
    transition: &[f64],
    n_states: usize,
    log_floor: f64,
) -> Vec<usize> {
    let n_frames = observations.len();
    if n_frames == 0 || n_states == 0 {
        return Vec::new();
    }
    let log_trans: Vec<f64> = transition
        .iter()
        .map(|&value| value.max(log_floor).ln())
        .collect();
    // The transition matrix is sparse (banded): collect each target's incoming edges so
    // the decode loops over the nonzero entries rather than the dense matrix.
    let incoming: Vec<Vec<(usize, f64)>> = (0..n_states)
        .map(|to| {
            (0..n_states)
                .filter(|&from| transition[from * n_states + to] > 0.0)
                .map(|from| (from, log_trans[from * n_states + to]))
                .collect()
        })
        .collect();
    let log_obs: Vec<Vec<f64>> = observations
        .iter()
        .map(|frame| {
            frame
                .iter()
                .map(|&value| value.max(log_floor).ln())
                .collect()
        })
        .collect();
    let initial = (1.0 / n_states as f64).ln();
    let mut previous = vec![0.0f64; n_states];
    for state in 0..n_states {
        previous[state] = initial + log_obs[0][state];
    }
    let mut back_pointers = vec![0u16; n_frames * n_states];
    let mut current = vec![0.0f64; n_states];
    for frame in 1..n_frames {
        for state in 0..n_states {
            let mut best = f64::NEG_INFINITY;
            let mut best_previous = 0usize;
            for &(candidate, log_transition) in &incoming[state] {
                let score = previous[candidate] + log_transition;
                if score > best {
                    best = score;
                    best_previous = candidate;
                }
            }
            current[state] = best + log_obs[frame][state];
            back_pointers[frame * n_states + state] = best_previous as u16;
        }
        previous.copy_from_slice(&current);
    }
    let mut path = vec![0usize; n_frames];
    path[n_frames - 1] = previous
        .iter()
        .enumerate()
        .max_by(|a, b| a.1.partial_cmp(b.1).unwrap_or(std::cmp::Ordering::Equal))
        .map(|(state, _)| state)
        .unwrap_or(0);
    for frame in (1..n_frames).rev() {
        path[frame - 1] = back_pointers[frame * n_states + path[frame]] as usize;
    }
    path
}

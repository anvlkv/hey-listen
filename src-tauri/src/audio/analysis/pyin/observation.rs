//! The pYIN observation model: librosa 0.11's threshold-weighted YIN candidate
//! probabilities over a fine pitch-bin grid.
//!
//! `oxiaudio`'s pYIN and the engine's original semitone-grid pYIN used 19 thresholds
//! (0.05 … 0.95) and no trough prior. librosa's `pyin` uses 100 thresholds
//! `linspace(0, 1, 101)`, a Beta(2, 18) threshold prior, a Boltzmann trough prior, and a
//! `no_trough_prob` fallback that puts the mass of thresholds with no trough below them
//! on the frame's global-minimum trough. This module reproduces that observation model
//! over `n_pitch_bins = floor(12·n_bins_per_semitone·log2(fmax/fmin)) + 1` bins spaced
//! `1/n_bins_per_semitone` semitone apart, anchored on `min_f0`.

use super::super::pitch_common;

/// Candidate bins per semitone: 10 gives 0.1-semitone resolution, librosa's default.
pub(super) const N_BINS_PER_SEMITONE: usize = 10;
/// Number of threshold steps (`linspace(0, 1, n_thresholds + 1)`).
const N_THRESHOLDS: usize = 100;
/// Beta(α, β) prior over the thresholds. The CDF below uses the closed form for α = 2.
const BETA_B: f64 = 18.0;
/// Boltzmann trough-prior temperature.
const BOLTZMANN_K: f64 = 2.0;
/// Probability mass a threshold with no trough below it adds to the global minimum.
const NO_TROUGH_PROB: f64 = 0.01;

/// One frame's candidate probabilities over the fine pitch grid, plus the total voiced
/// probability (the sum of the bin probabilities, clamped to `[0, 1]`).
#[derive(Default)]
pub(super) struct FrameObservation {
    pub bins: Vec<f64>,
    pub voiced_prob: f64,
}

/// The fine pitch-bin grid for `min_f0..max_f0`: the bin count, the bin-centre
/// frequencies, and the resolution that maps a frequency to a bin.
pub(super) struct PitchBins {
    pub n_bins: usize,
    pub freqs: Vec<f64>,
    pub min_f0: f64,
    per_semitone: f64,
}

impl PitchBins {
    /// The bins spanning `min_f0..max_f0` at librosa's default 0.1-semitone resolution.
    pub(super) fn new(min_f0: f32, max_f0: f32) -> Option<Self> {
        let min_f0 = f64::from(min_f0);
        let max_f0 = f64::from(max_f0);
        if !(min_f0 > 0.0 && max_f0 > min_f0) {
            return None;
        }
        let per_semitone = N_BINS_PER_SEMITONE as f64;
        let n_bins = (12.0 * per_semitone * (max_f0 / min_f0).log2()).floor() as usize + 1;
        if n_bins < 2 {
            return None;
        }
        let freqs = (0..n_bins)
            .map(|bin| min_f0 * 2.0_f64.powf(bin as f64 / (12.0 * per_semitone)))
            .collect();
        Some(Self {
            n_bins,
            freqs,
            min_f0,
            per_semitone,
        })
    }

    /// The nearest bin for `frequency`, clipped to the grid.
    pub(super) fn bin_for(&self, frequency: f64) -> usize {
        let position = 12.0 * self.per_semitone * (frequency / self.min_f0).log2();
        position.round().clamp(0.0, (self.n_bins - 1) as f64) as usize
    }
}

/// The 100 threshold values `linspace(0, 1, 101)[1:]` and their Beta(2, 18) weights.
pub(super) struct Thresholds {
    values: Vec<f64>,
    weights: Vec<f64>,
}

impl Thresholds {
    pub(super) fn new() -> Self {
        let thresholds: Vec<f64> = (1..=N_THRESHOLDS)
            .map(|step| step as f64 / N_THRESHOLDS as f64)
            .collect();
        let mut cdf = Vec::with_capacity(thresholds.len() + 2);
        cdf.push(0.0);
        for &threshold in &thresholds {
            cdf.push(beta_cdf(threshold));
        }
        let weights = cdf.windows(2).map(|pair| pair[1] - pair[0]).collect();
        Self {
            values: thresholds,
            weights,
        }
    }
}

/// The regularized incomplete Beta(2, 18) CDF: `1 − (1−x)^18 (1 + 18x)`.
fn beta_cdf(x: f64) -> f64 {
    let x = x.clamp(0.0, 1.0);
    let one_minus = 1.0 - x;
    1.0 - one_minus.powi(BETA_B as i32) * (1.0 + BETA_B * x)
}

/// The Boltzmann (truncated discrete exponential) pmf `k` with temperature
/// `λ = BOLTZMANN_K` over `support` points.
fn boltzmann_pmf(k: f64, support: f64) -> f64 {
    if support <= 0.0 || k < 0.0 || k >= support {
        return 0.0;
    }
    let lambda = BOLTZMANN_K;
    ((1.0 - (-lambda).exp()) / (1.0 - (-lambda * support).exp())) * (-lambda * k).exp()
}

/// The per-frame candidate probabilities over the fine grid and the voiced probability.
///
/// `cmnd` is the frame's CMNDF (indexed by lag), searched over `[min_period, max_period]`.
pub(super) fn observe(
    cmnd: &[f32],
    min_period: usize,
    max_period: usize,
    bins: &PitchBins,
    sample_rate: f32,
    thresholds: &Thresholds,
) -> FrameObservation {
    let limit = max_period.min(cmnd.len().saturating_sub(1));
    let trough_indexes = pitch_common::troughs(cmnd, min_period, limit);
    let mut observation = FrameObservation {
        bins: vec![0.0; bins.n_bins],
        voiced_prob: 0.0,
    };
    if trough_indexes.is_empty() {
        return observation;
    }
    let heights: Vec<f64> = trough_indexes.iter().map(|&tau| cmnd[tau] as f64).collect();
    let global_min = heights
        .iter()
        .enumerate()
        .min_by(|a, b| a.1.partial_cmp(b.1).unwrap_or(std::cmp::Ordering::Equal))
        .map(|(index, _)| index)
        .unwrap_or(0);
    // `below[t][k]`: trough `t` is below threshold `k`.
    let below: Vec<Vec<bool>> = heights
        .iter()
        .map(|&height| {
            thresholds
                .values
                .iter()
                .map(|&value| height < value)
                .collect()
        })
        .collect();
    let mut trough_probs = vec![0.0f64; trough_indexes.len()];
    for (threshold_index, &weight) in thresholds.weights.iter().enumerate() {
        let n_troughs = below.iter().filter(|row| row[threshold_index]).count();
        if n_troughs == 0 {
            trough_probs[global_min] += weight;
            continue;
        }
        let mut position = 0i32;
        for (trough, row) in below.iter().enumerate() {
            if row[threshold_index] {
                trough_probs[trough] += boltzmann_pmf(position as f64, n_troughs as f64) * weight;
                position += 1;
            }
        }
    }
    let thresholds_below_min = below[global_min]
        .iter()
        .filter(|&&below_min| !below_min)
        .count();
    if thresholds_below_min > 0 {
        let missed: f64 = thresholds.weights[..thresholds_below_min].iter().sum();
        trough_probs[global_min] += NO_TROUGH_PROB * missed;
    }
    for (&tau, &probability) in trough_indexes.iter().zip(&trough_probs) {
        if probability <= 0.0 {
            continue;
        }
        let lag = tau as f64 + f64::from(pitch_common::parabolic_shift(cmnd, tau));
        if lag <= 0.0 {
            continue;
        }
        let frequency = f64::from(sample_rate) / lag;
        let bin = bins.bin_for(frequency);
        observation.bins[bin] += probability;
    }
    observation.voiced_prob = observation.bins.iter().sum::<f64>().clamp(0.0, 1.0);
    observation
}

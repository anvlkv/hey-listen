//! Shared YIN helpers for the engine's pitch trackers.
//!
//! `oxiaudio` 0.2 lacks a ranged pYIN and its YIN's voicing rule differs from librosa
//! 0.11 (it requires the CMNDF trough to cross the absolute threshold, so a frame that
//! falls back to the global minimum is reported unvoiced). The engine therefore carries
//! its own YIN/pYIN front end; this module holds the pieces both trackers share: the
//! cumulative mean normalized difference function, the trough search, the parabolic
//! refinement, and the semitone-bin grid.

use oxiaudio::dsp::PitchFrame;

/// Semitone bins spanning A0–B8 (MIDI-like), as in the reference implementation.
pub(super) const N_BINS: usize = 108;
/// The lowest bin's centre frequency (A0).
pub(super) const BIN_BASE_HZ: f64 = 27.5;
/// Lag search bounds in samples: the shortest and longest period the f0 range implies.
#[derive(Debug, Clone, Copy)]
pub(super) struct LagDomain {
    pub tau_min: usize,
    pub tau_max: usize,
}

/// The librosa bounds: `min_period = floor(sr/fmax)`, `max_period = min(ceil(sr/fmin), frame-1)`.
pub(super) fn librosa_periods(
    sample_rate: f32,
    frame_len: usize,
    min_f0: f32,
    max_f0: f32,
) -> Option<(usize, usize)> {
    if frame_len < 2 || sample_rate <= 0.0 {
        return None;
    }
    let min_period = (sample_rate / max_f0.max(1.0)).floor() as usize;
    let max_period = ((sample_rate / min_f0.max(1.0)).ceil() as usize).min(frame_len - 1);
    (max_period > min_period && min_period >= 1).then_some((min_period, max_period))
}

/// Mean square of a frame: the reference's non-silence test (`> 1e-12`).
pub(super) fn mean_square(frame: &[f32]) -> f32 {
    if frame.is_empty() {
        return 0.0;
    }
    let sum: f64 = frame.iter().map(|&sample| f64::from(sample).powi(2)).sum();
    (sum / frame.len() as f64) as f32
}

/// The cumulative mean normalized difference function, up to `tau_max` (inclusive).
///
/// Uses librosa's autocorrelation form: `d(k) = 2·(acf(0) − acf(k)) − cumsum(k−1)` with
/// `d'(k) = d(k)·k / cumsum(1..k)`. The result is indexed by lag `k` and has length
/// `tau_max + 1`; `d'(0) = 1` by convention.
pub(super) fn cmndf(frame: &[f32], tau_max: usize) -> Vec<f32> {
    let width = frame.len();
    let limit = tau_max.min(width.saturating_sub(1));
    let acf = autocorrelation(frame, limit);
    // Cumulative energy of the first k samples: `energy[k] = sum_{j<k} x_j^2`.
    let mut energy = vec![0.0f64; limit + 1];
    for k in 1..=limit {
        energy[k] = energy[k - 1] + f64::from(frame[k - 1]).powi(2);
    }
    let acf0 = acf[0];
    let mut difference = vec![0.0f64; limit + 1];
    for k in 1..=limit {
        difference[k] = 2.0 * (acf0 - acf[k]) - energy[k - 1];
    }
    let mut cmnd = vec![1.0f32; limit + 1];
    let mut running = 0.0f64;
    for k in 1..=limit {
        running += difference[k];
        if running > 0.0 {
            cmnd[k] = (difference[k] * k as f64 / running) as f32;
        }
    }
    cmnd
}

/// Full autocorrelation `acf(k) = sum_{j<width-k} x_j x_{j+k}`, for `k <= limit`.
fn autocorrelation(frame: &[f32], limit: usize) -> Vec<f64> {
    let width = frame.len();
    let limit = limit.min(width.saturating_sub(1));
    let mut acf = vec![0.0f64; limit + 1];
    for (k, value) in acf.iter_mut().enumerate() {
        let mut sum = 0.0f64;
        for j in 0..(width - k) {
            sum += f64::from(frame[j]) * f64::from(frame[j + k]);
        }
        *value = sum;
    }
    acf
}

/// The local minima (troughs) of `cmnd` inside `[tau_min, tau_max]`, in increasing lag.
///
/// librosa's `util.localmin` rule: an interior sample is a trough when it is strictly
/// below the previous sample and at most the next one (`x[i] < x[i-1] && x[i] <= x[i+1]`),
/// the final sample when it is below the previous one, and the first searched lag when it
/// sits below the next sample (`is_trough[0] = yin_frame[0] < yin_frame[1]`).
pub(super) fn troughs(cmnd: &[f32], tau_min: usize, tau_max: usize) -> Vec<usize> {
    let limit = tau_max.min(cmnd.len().saturating_sub(1));
    let mut found = Vec::new();
    let mut tau = tau_min;
    while tau <= limit {
        let trough = if tau == limit {
            tau > 0 && cmnd[tau] < cmnd[tau - 1]
        } else if tau == tau_min {
            cmnd[tau] < cmnd[tau + 1]
        } else {
            cmnd[tau] < cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1]
        };
        if trough {
            found.push(tau);
        }
        tau += 1;
    }
    found
}

/// Parabolic refinement of a minimum at integer lag `tau`, relative to `tau` (librosa's
/// `_pi_stencil`): `0` when the parabola would shift more than one bin.
pub(super) fn parabolic_shift(cmnd: &[f32], tau: usize) -> f32 {
    if tau == 0 || tau + 1 >= cmnd.len() {
        return 0.0;
    }
    let before = cmnd[tau - 1];
    let at = cmnd[tau];
    let after = cmnd[tau + 1];
    let a = after + before - 2.0 * at;
    let b = (after - before) / 2.0;
    if b.abs() >= a.abs() {
        return 0.0;
    }
    (-b / a).clamp(-1.0, 1.0)
}

/// The fractional lag of a trough, and its `1 − d'(tau)` confidence at the integer lag.
pub(super) fn refined_lag(cmnd: &[f32], tau: usize) -> (f32, f32) {
    let lag = tau as f32 + parabolic_shift(cmnd, tau);
    let confidence = (1.0 - cmnd[tau]).clamp(0.0, 1.0);
    (lag, confidence)
}

/// YIN f0 for one frame: the first trough below `threshold`, else the global minimum,
/// both refined by parabolic interpolation. `None` when the domain has no searchable lag.
pub(super) fn yin_estimate(
    frame: &[f32],
    sample_rate: f32,
    domain: LagDomain,
    threshold: f32,
) -> Option<(f32, f32)> {
    let cmnd = cmndf(frame, domain.tau_max);
    let found = troughs(&cmnd, domain.tau_min, domain.tau_max);
    let tau = found
        .iter()
        .copied()
        .find(|&tau| cmnd[tau] < threshold)
        .or_else(|| {
            let mut best = domain.tau_min;
            for lag in domain.tau_min..=domain.tau_max.min(cmnd.len() - 1) {
                if cmnd[lag] < cmnd[best] {
                    best = lag;
                }
            }
            Some(best)
        })?;
    let (lag, confidence) = refined_lag(&cmnd, tau);
    (lag > 0.0).then_some((sample_rate / lag, confidence))
}

/// The nearest semitone bin for `frequency` (0 … [`N_BINS`] - 1).
pub(super) fn freq_to_bin(frequency: f32) -> usize {
    if frequency <= 0.0 {
        return 0;
    }
    let bin = (12.0 * (frequency as f64 / BIN_BASE_HZ).log2()).round();
    bin.clamp(0.0, (N_BINS - 1) as f64) as usize
}

/// A bin's centre frequency, in the grid's own precision.
pub(super) fn bin_centre_hz(bin: usize) -> f64 {
    BIN_BASE_HZ * 2.0_f64.powf(bin as f64 / 12.0)
}

/// A bin's centre frequency.
pub(super) fn bin_to_freq(bin: usize) -> f32 {
    bin_centre_hz(bin) as f32
}

/// The pitch-frame value for a decoded f0: `Some(f0)` when voiced.
pub(super) fn frame(
    time_seconds: f64,
    frequency_hz: f32,
    confidence: f32,
    voiced: bool,
) -> PitchFrame {
    PitchFrame {
        time_seconds,
        frequency_hz: if voiced { frequency_hz } else { 0.0 },
        confidence: if voiced { confidence } else { 0.0 },
        is_voiced: voiced,
    }
}

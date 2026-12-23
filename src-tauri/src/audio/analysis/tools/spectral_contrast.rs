//! Spectral contrast (frame × octave band, in dB).
//!
//! The band peak/valley contrast is computed on an **f64** STFT rather than the
//! `f32` library pass: on a deeply amplitude-modulated signal a band's valley
//! magnitudes sit ~1e-5 below a 1 kHz carrier, where f32 FFT rounding moves the
//! valley mean by ~10 % (finding F-5). The frame grid, window and band edges are
//! the same shared definitions the other spectral matrices use.

use oxifft::{Complex, Direction, Flags, Plan};

use super::super::support::{build_matrix, frame_grid, pad_to_fft, window_coefficients};
use super::super::{AnalysisError, MatrixResult, SharedParams, ToolOptions};
use super::features::modelled;

/// Lowest band edge in Hz; each following band edge doubles.
const BASE_HZ: f64 = 200.0;

/// One-sided magnitudes `|X[k]|` for `frames[t][k]`, `k` in `0..=fft/2`.
///
/// The window is the symmetric `n - 1` one the shared [`window_coefficients`]
/// build (no normalization is needed — the contrast is a ratio). A signal shorter
/// than the FFT is zero-padded so it still yields one frame, matching the
/// reference's `_pad_to_fft` / `_stft_rfft` grid.
fn magnitudes_f64(mono: &[f32], fft: usize, hop: usize, params: &SharedParams) -> Vec<Vec<f64>> {
    if fft == 0 || hop == 0 {
        return Vec::new();
    }
    let padded;
    let signal: &[f32] = if mono.len() < fft {
        padded = pad_to_fft(mono, fft);
        &padded
    } else {
        mono
    };
    let window = window_coefficients(params.window_fn, fft);
    let bins = fft / 2 + 1;
    let Some(plan) = Plan::<f64>::dft_1d(fft, Direction::Forward, Flags::ESTIMATE) else {
        return Vec::new();
    };
    let mut input = vec![Complex::zero(); fft];
    let mut output = vec![Complex::zero(); fft];
    let frames = (signal.len() - fft) / hop + 1;
    let mut magnitudes = Vec::with_capacity(frames);
    for index in 0..frames {
        let start = index * hop;
        for (slot, (sample, coefficient)) in input
            .iter_mut()
            .zip(signal[start..start + fft].iter().zip(window.iter()))
        {
            *slot = Complex::new(f64::from(*sample) * coefficient, 0.0);
        }
        plan.execute(&input, &mut output);
        magnitudes.push(
            output[..bins]
                .iter()
                .map(|bin| (bin.re * bin.re + bin.im * bin.im).sqrt())
                .collect(),
        );
    }
    magnitudes
}

/// Round half away from zero (the reference's `_round_half_away`), clamped to a
/// non-negative bin index.
fn round_half_away(value: f64) -> usize {
    if value >= 0.0 {
        (value + 0.5).floor() as usize
    } else {
        (value - 0.5).ceil().max(0.0) as usize
    }
}

/// Band boundaries in bins: `edges[0] = 0`, then `n_bands` doubling edges from
/// 200 Hz, then the bin count. Band `b` is `edges[b]..edges[b + 1]`.
fn band_edges(sample_rate: u32, fft: usize, n_bands: usize) -> Vec<usize> {
    let n_bins = fft / 2 + 1;
    let sr = f64::from(sample_rate.max(1));
    let mut edges = Vec::with_capacity(n_bands + 2);
    edges.push(0);
    let mut f = BASE_HZ;
    for _ in 0..n_bands {
        let bin = round_half_away((f / sr) * fft as f64);
        edges.push(bin.min(n_bins - 1));
        f *= 2.0;
    }
    edges.push(n_bins);
    edges
}

/// One band's contrast in dB: mean of the top 20 % magnitudes over the bottom 20 %,
/// 0 for a band with ≤ 1 bin or a valley below 1e-10.
fn band_contrast(magnitudes: &[f64], lo: usize, hi: usize) -> f32 {
    if hi <= lo + 1 {
        return 0.0;
    }
    let mut band = magnitudes[lo..hi].to_vec();
    band.sort_by(f64::total_cmp);
    let count = (band.len() / 5).max(1);
    let valley = band[..count].iter().sum::<f64>() / count as f64;
    let peak = band[band.len() - count..].iter().sum::<f64>() / count as f64;
    if valley < 1e-10 {
        0.0
    } else {
        (20.0 * (peak / valley).log10()) as f32
    }
}

/// Spectral contrast (frame × octave band, in dB).
pub fn spectral_contrast(
    mono: &[f32],
    sample_rate: u32,
    params: &SharedParams,
    options: &ToolOptions,
) -> Result<MatrixResult, AnalysisError> {
    let (fft, hop) = frame_grid(mono.len(), params);
    let n_bands = options.n_bands();
    let magnitudes = magnitudes_f64(mono, fft, hop, params);
    let edges = band_edges(sample_rate, fft, n_bands);
    let frames: Vec<Vec<f32>> = magnitudes
        .iter()
        .map(|frame| {
            (0..n_bands)
                .map(|b| {
                    let lo = edges[b];
                    let hi = edges[b + 1].min(frame.len());
                    band_contrast(frame, lo, hi)
                })
                .collect()
        })
        .collect();
    Ok(modelled(
        build_matrix(frames, hop, sample_rate),
        "spectralContrast",
        Some(false),
    ))
}

//! Small PCM helpers shared by the preview and analysis paths: channel selection
//! (mixdown) and the shared polyphase resampler.

/// Reduce interleaved PCM to mono: either the average of every channel (`pick`
/// is `None`, the "downmix") or a single 0-based channel (`Some(n)`).
pub fn mixdown(interleaved: &[f32], channels: usize, pick: Option<usize>) -> Vec<f32> {
    let channels = channels.max(1);
    (0..interleaved.len() / channels)
        .map(|frame| mixdown_frame(interleaved, channels, frame, pick))
        .collect()
}

/// One frame of interleaved PCM reduced to mono by `pick` — the per-sample form of
/// [`mixdown`], for a caller that feeds a graph frame by frame.
///
/// A `pick` the buffer does not have falls back to the downmix, so a channel number
/// from a graph that outlives its source (`Ch 3` on a stereo file) still makes sound.
pub fn mixdown_frame(
    interleaved: &[f32],
    channels: usize,
    frame: usize,
    pick: Option<usize>,
) -> f32 {
    let channels = channels.max(1);
    let base = frame * channels;
    match pick {
        Some(channel) if channel < channels => interleaved[base + channel],
        _ => {
            let inv = 1.0 / channels as f32;
            let mut sum = 0.0;
            for c in 0..channels {
                sum += interleaved[base + c];
            }
            sum * inv
        }
    }
}

/// Polyphase FIR resample of mono PCM, numerically equivalent to
/// `scipy.signal.resample_poly(input, to, from)` with its defaults: a Kaiser(β = 5)
/// windowed-sinc low-pass of `2 * 10 * max(up, down) + 1` taps, cutoff at
/// `1 / max(up, down)` of the upsampled Nyquist, and zero padding beyond the input.
/// Returns the input unchanged when the rates match (or are zero) or it is empty.
///
/// The rational factor is reduced by the common divisor (`up = to/g`, `down = from/g`),
/// and the output length is `ceil(input.len() * up / down)` — the ceiling the reference
/// uses, so an unaligned window keeps its final partial sample. Accumulation is in `f64`.
pub fn resample_poly(input: &[f32], from: u32, to: u32) -> Vec<f32> {
    if from == to || from == 0 || to == 0 || input.is_empty() {
        return input.to_vec();
    }
    let divisor = gcd(from, to);
    let up = (to / divisor) as usize;
    let down = (from / divisor) as usize;
    if up == 1 && down == 1 {
        return input.to_vec();
    }

    let n_in = input.len();
    let n_out = (n_in * up).div_ceil(down);
    let max_rate = up.max(down);
    let half_len = 10 * max_rate;
    let filter = resample_filter(max_rate, up);
    let taps = filter.len();

    let mut output = Vec::with_capacity(n_out);
    for m in 0..n_out {
        let base = half_len + m * down;
        let mut acc = 0.0f64;
        // Polyphase: only every `up`-th tap contributes to output `m`, starting at
        // the phase `base % up` that lands on an integer input index. Taps past
        // `base` would read a negative input index (zero padding) and are skipped.
        let mut j = base % up;
        while j < taps && j <= base {
            let k = (base - j) / up;
            if k < n_in {
                acc += filter[j] * f64::from(input[k]);
            }
            j += up;
        }
        output.push(acc as f32);
    }
    output
}

/// The `resample_poly` low-pass: `firwin(2*half_len + 1, 1/max_rate, kaiser(5))` scaled
/// by `up`. Returns the filter for the reduced `up`/`down` factors already applied.
fn resample_filter(max_rate: usize, up: usize) -> Vec<f64> {
    let length = 2 * 10 * max_rate + 1;
    let half_len = (length - 1) as f64 / 2.0;
    let cutoff = 1.0 / max_rate as f64;
    let beta = 5.0;
    let normalizer = bessel_i0(beta);
    let mut filter: Vec<f64> = (0..length)
        .map(|j| {
            let m = j as f64 - half_len;
            let sinc = if m == 0.0 {
                1.0
            } else {
                let x = std::f64::consts::PI * cutoff * m;
                x.sin() / x
            };
            let ratio = m / half_len;
            let window = bessel_i0(beta * (1.0 - ratio * ratio).max(0.0).sqrt()) / normalizer;
            cutoff * sinc * window
        })
        .collect();
    let sum: f64 = filter.iter().sum();
    for coefficient in &mut filter {
        *coefficient = *coefficient / sum * up as f64;
    }
    filter
}

/// Modified Bessel function of the first kind, order 0, as a power series
/// `I0(x) = Σ ((x/2)^(2k) / (k!)^2)` — summed until the next term is below `f64`
/// epsilon times the running total.
fn bessel_i0(x: f64) -> f64 {
    let half = x.abs() / 2.0;
    let mut term = 1.0f64;
    let mut total = 1.0f64;
    let mut k = 1.0f64;
    loop {
        term *= (half / k) * (half / k);
        total += term;
        if term <= f64::EPSILON * total {
            break;
        }
        k += 1.0;
    }
    total
}

/// Greatest common divisor (Euclid).
fn gcd(mut a: u32, mut b: u32) -> u32 {
    while b != 0 {
        let remainder = a % b;
        a = b;
        b = remainder;
    }
    a.max(1)
}

/// Quantise an `f32` sample to the project file's i16 convention.
///
/// Clamped to `[-1, 1]` first: scaling by `32767` keeps `+1.0` inside an `i16`, while
/// the matching [`dequantize_i16`] divides by `32768`, so the error stays below one
/// least-significant bit and silence round-trips exactly.
pub fn quantize_i16(sample: f32) -> i16 {
    (sample.clamp(-1.0, 1.0) * 32767.0).round() as i16
}

/// Restore an `i16` sample to `f32` (see [`quantize_i16`]).
pub fn dequantize_i16(value: i16) -> f32 {
    f32::from(value) / 32768.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quantize_clamps_at_full_scale() {
        assert_eq!(quantize_i16(1.0), 32767);
        assert_eq!(quantize_i16(-1.0), -32767);
        // Out-of-range input cannot wrap: it clamps like full scale.
        assert_eq!(quantize_i16(2.0), 32767);
        assert_eq!(quantize_i16(-3.0), -32767);
    }

    #[test]
    fn silence_round_trips_exactly() {
        assert_eq!(quantize_i16(0.0), 0);
        assert_eq!(dequantize_i16(0), 0.0);
    }

    #[test]
    fn dequantize_uses_the_half_scale_denominator() {
        // The 32767 / 32768 asymmetry keeps ±1 inside an `i16`.
        assert_eq!(dequantize_i16(32767), 32767.0 / 32768.0);
        assert_eq!(dequantize_i16(-32767), -32767.0 / 32768.0);
        assert_eq!(dequantize_i16(i16::MIN), -1.0);
    }

    #[test]
    fn mixdown_averages_channels() {
        let stereo = vec![1.0, 0.0, 0.0, 1.0];
        assert_eq!(mixdown(&stereo, 2, None), vec![0.5, 0.5]);
    }

    #[test]
    fn mixdown_selects_a_channel() {
        let stereo = vec![1.0, 0.0, 0.0, 1.0];
        assert_eq!(mixdown(&stereo, 2, Some(1)), vec![0.0, 1.0]);
    }

    #[test]
    fn resample_preserves_dc() {
        let dc = vec![0.7f32; 4800];
        let out = resample_poly(&dc, 48_000, 44_100);
        assert_eq!(out.len(), 4410);
        // Zero padding outside the signal makes the first/last samples ramp in and out;
        // the steady interior of a DC signal stays at the input level (scipy's own
        // kaiser(5) filter reads 0.6999093 here, so allow for its passband ripple).
        let steady = &out[out.len() / 4..3 * out.len() / 4];
        for value in steady {
            assert!((value - 0.7).abs() < 2e-4, "DC read {value}");
        }
        // The zero-padded edge is below the signal level before the filter settles.
        assert!(out[0] < 0.7, "first sample {}", out[0]);
    }

    fn cosine(hz: f32, seconds: f32, rate: u32) -> Vec<f32> {
        let frames = (seconds * rate as f32) as usize;
        (0..frames)
            .map(|i| (std::f32::consts::TAU * hz * i as f32 / rate as f32).cos())
            .collect()
    }

    fn rms(samples: &[f32]) -> f32 {
        let energy: f32 = samples.iter().map(|value| value * value).sum();
        (energy / samples.len() as f32).sqrt()
    }

    #[test]
    fn resample_rejects_content_above_the_new_nyquist() {
        // 18 kHz at 48 kHz would alias to 6 kHz at 24 kHz with RMS ≈ 0.707 if the
        // decimation were not band-limited.
        let input = cosine(18_000.0, 0.5, 48_000);
        let out = resample_poly(&input, 48_000, 24_000);
        let steady = &out[out.len() / 4..3 * out.len() / 4];
        let level = rms(steady);
        assert!(level < 0.01, "aliased 18 kHz kept RMS {level}");
    }

    #[test]
    fn resample_keeps_the_passband_amplitude() {
        let input = cosine(1_000.0, 0.5, 48_000);
        let out = resample_poly(&input, 48_000, 24_000);
        let steady = &out[out.len() / 4..3 * out.len() / 4];
        let level = rms(steady);
        assert!(
            (level - 1.0 / 2f32.sqrt()).abs() < 0.02,
            "passband RMS {level}, expected 0.707"
        );
    }

    #[test]
    fn resample_matches_the_scipy_impulse_peak_and_ceiling_lengths() {
        // scipy.signal.resample_poly (default kaiser(5)) on a 0.8 impulse in a
        // 96000-sample 48 kHz signal: the band-limited peak scales by `ratio`.
        for (target, expected) in [(24_000, 0.400201), (44_100, 0.735485), (22_050, 0.367742)] {
            let mut input = vec![0.0f32; 96_000];
            input[48_000] = 0.8;
            let out = resample_poly(&input, 48_000, target);
            let peak = out.iter().fold(0.0f32, |max, &v| max.max(v.abs()));
            assert!(
                (peak - expected).abs() < 1e-3,
                "{target} Hz impulse peak {peak}, expected {expected}"
            );
        }
    }

    #[test]
    fn resample_length_is_the_ceiling_of_n_times_up_over_down() {
        // 36000 samples from 48 kHz to an unaligned target: ceil(36000*up/down).
        let input = vec![0.25f32; 36_000];
        assert_eq!(resample_poly(&input, 48_000, 24_000).len(), 18_000);
        assert_eq!(resample_poly(&input, 48_000, 44_100).len(), 33_075);
        assert_eq!(resample_poly(&input, 48_000, 22_050).len(), 16_538);
        // Matching rates return the input unchanged.
        assert_eq!(resample_poly(&input, 48_000, 48_000).len(), 36_000);
    }
}

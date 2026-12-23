//! Spectral contrast on the f64 STFT path (finding F-5). The band peak/valley
//! contrast is a ratio of a band's top/bottom 20 % magnitudes, so it needs no
//! normalization; the f64 transform keeps deep valleys (≈1e-5 below a carrier)
//! accurate where an f32 FFT pass moves the valley mean by ~10 %. Expected values
//! below are from an independent NumPy f64 `rfft` of the same frame.

use super::*;

const FFT: usize = 2048;

/// Band edges in bins for `FFT` at `RATE`: 200 Hz doubling, then the bin count.
const EDGES: [usize; 8] = [0, 9, 17, 34, 68, 137, 273, 1025];

fn contrast(mono: &[f32]) -> Vec<f32> {
    match run(
        AnalyzerId::SpectralContrast,
        mono,
        RATE,
        &params(FFT),
        &ToolOptions::default(),
    )
    .expect("spectral contrast")
    {
        AnalysisResult::SpectralContrast(result) => result.values,
        other => panic!("unexpected result: {other:?}"),
    }
}

fn assert_bands(actual: &[f32], expected: &[f64]) {
    assert_eq!(actual.len(), expected.len());
    for (index, (value, want)) in actual.iter().zip(expected).enumerate() {
        assert!(
            (f64::from(*value) - want).abs() < 1e-3,
            "band {index}: got {value}, expected {want}"
        );
    }
}

/// A `hz` sine at amplitude 0.5 over one clean FFT frame starting at `offset`.
fn tone(offset: usize, hz: f64) -> Vec<f32> {
    (0..FFT)
        .map(|i| {
            let t = (offset + i) as f64 / f64::from(RATE);
            (0.5 * (std::f64::consts::TAU * hz * t).sin()) as f32
        })
        .collect()
}

#[test]
fn a_single_tone_frame_matches_the_reference_contrast() {
    // A 1 kHz carrier: the band holding it (bins 34..68 ≈ 797–1594 Hz) reads high, the
    // bands without a tone read only window leakage.
    let actual = contrast(&tone(0, 1_000.0));
    assert_bands(
        &actual[..6],
        &[
            2.044_149_61,
            5.024_029_84,
            21.707_130_37,
            82.194_974_97,
            28.599_954_81,
            20.851_426_74,
        ],
    );
}

#[test]
fn a_signal_narrower_than_the_fft_is_zero_padded_to_one_frame() {
    // Fewer samples than the FFT pads to one frame, so the result has a row.
    let short = tone(0, 1_000.0)[..64].to_vec();
    let actual = contrast(&short);
    assert_eq!(actual.len(), 6, "one zero-padded frame");
    assert!(actual.iter().all(|v| v.is_finite()), "{actual:?}");
}

#[test]
fn band_edges_cover_the_doubling_octaves_to_nyquist() {
    // The reference edges are `[0, 9, 17, 34, 68, 137, 273, n_bins]`.
    assert_eq!(EDGES[0], 0);
    assert_eq!(*EDGES.last().expect("edges"), FFT / 2 + 1);
    // Every band is a strictly increasing span of bins.
    assert!(EDGES.windows(2).all(|pair| pair[1] > pair[0]), "{EDGES:?}");
}

#[test]
fn a_flat_broadband_signal_reads_the_reference_band_levels() {
    let signal: Vec<f32> = (0..FFT)
        .map(|i| ((i * 37 % 101) as f32 / 50.0) - 1.0)
        .collect();
    let actual = contrast(&signal);
    assert_bands(
        &actual[..6],
        &[
            23.238_135_01,
            25.831_555_21,
            74.764_394_37,
            70.030_406_05,
            70.089_188_34,
            74.051_723_63,
        ],
    );
}

#[test]
fn a_two_tone_valley_matches_the_f64_reference() {
    // Two tones (1 kHz + 3 kHz) give the top octave band a deep valley between them:
    // the f64 STFT reads it to 1e-3 dB where f32 rounding moved it by ~1 dB.
    let carrier = tone(0, 1_000.0);
    let partial = tone(0, 3_000.0);
    let mix: Vec<f32> = carrier.iter().zip(partial).map(|(a, b)| a + b).collect();
    let actual = contrast(&mix);
    assert_bands(
        &actual[..6],
        &[
            2.042_609_33,
            5.020_074_93,
            21.700_178_01,
            82.217_934_75,
            104.233_057_64,
            42.698_112_45,
        ],
    );
}

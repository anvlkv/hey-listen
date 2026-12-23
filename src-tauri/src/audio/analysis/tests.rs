//! Unit tests for the analysis engine (split out of `mod.rs`).

use super::support::effective_hop;
use super::*;

pub(crate) const RATE: u32 = 48_000;

/// A `hz` sine of the given peak amplitude, over `seconds`.
pub(crate) fn tone(amplitude: f32, hz: f32, seconds: f32) -> Vec<f32> {
    let frames = (seconds * RATE as f32) as usize;
    (0..frames)
        .map(|i| amplitude * (std::f32::consts::TAU * hz * i as f32 / RATE as f32).sin())
        .collect()
}

fn sine(hz: f32, seconds: f32) -> Vec<f32> {
    tone(0.5, hz, seconds)
}

pub(crate) fn params(fft_size: usize) -> SharedParams {
    SharedParams {
        fft_size,
        hop: 0.25,
        randomized_overlap: false,
        window_fn: WindowKind::Hann,
        channel: None,
        resample_to: None,
        freq_min_hz: 0.0,
        freq_max_hz: 0.0,
    }
}

mod cancel;
mod convention;
mod frame_rms;
mod gating;
mod loudness;
mod modulation;
mod modulation_notes;
mod note_metrics;
mod pitch;
mod spectral_contrast;
mod spectral_power;
mod window;

/// The loudness-model tools' options with the given dB SPL calibration.
pub(crate) fn calibration(db_spl: f32) -> ToolOptions {
    ToolOptions {
        calibration_db_spl: Some(db_spl),
        ..ToolOptions::default()
    }
}

pub(crate) use convention::peak_amplitude_for_spl;

/// The median of the present values in a gapped series.
pub(crate) fn median(values: &[Option<f32>]) -> f32 {
    let mut present: Vec<f32> = values.iter().flatten().copied().collect();
    present.sort_by(f32::total_cmp);
    present.get(present.len() / 2).copied().unwrap_or(0.0)
}

#[test]
fn waveform_reports_half_scale_sine() {
    let mono = sine(1_000.0, 0.5);
    let result = waveform(&mono, RATE);
    assert_eq!(result.frames, mono.len());
    assert!((result.peak - 0.5).abs() < 0.02, "peak = {}", result.peak);
    // A full-scale sine has RMS = peak / sqrt(2).
    assert!(
        (result.rms - 0.5 / 2f32.sqrt()).abs() < 0.02,
        "rms = {}",
        result.rms
    );
    assert!(!result.min.is_empty() && result.min.len() == result.max.len());
}

#[test]
fn spectrum_peaks_at_the_sine_frequency() {
    let mono = sine(1_000.0, 0.5);
    let result = spectrum(&mono, RATE, &params(4096)).expect("spectrum");
    assert!(!result.freqs.is_empty());
    assert!(
        (result.peak_hz - 1_000.0).abs() < 30.0,
        "peak_hz = {}",
        result.peak_hz
    );
    // A half-scale sine reads about −6 dBFS after normalization.
    assert!(
        (result.peak_db + 6.0).abs() < 3.0,
        "peak_db = {}",
        result.peak_db
    );
    // The per-bin min / max layers bracket the mean, one entry per bin.
    assert_eq!(result.min_db.len(), result.freqs.len());
    assert_eq!(result.max_db.len(), result.freqs.len());
    for k in 0..result.freqs.len() {
        assert!(
            result.min_db[k] <= result.mag_db[k] + 1e-3
                && result.mag_db[k] <= result.max_db[k] + 1e-3,
            "bin {k}: min {} mean {} max {}",
            result.min_db[k],
            result.mag_db[k],
            result.max_db[k]
        );
    }
}

#[test]
fn spectrum_respects_the_band_limit() {
    let mono = sine(1_000.0, 0.5);
    let mut p = params(4096);
    p.freq_min_hz = 2_000.0;
    p.freq_max_hz = 4_000.0;
    let result = spectrum(&mono, RATE, &p).expect("spectrum");
    assert!(result
        .freqs
        .iter()
        .all(|&f| (2_000.0..=4_000.0).contains(&f)));
}

#[test]
fn spectrum_reads_a_dc_signal_at_zero_dbfs() {
    // The DC bin is real-only, so the one-sided factor must be one: a rectangular
    // window DC of 1 reads 0 dBFS, not the +6.02 dBFS a doubled bin would give.
    let mono = vec![1.0f32; 4096];
    let mut p = params(4096);
    p.window_fn = WindowKind::Rectangular;
    let result = spectrum(&mono, RATE, &p).expect("spectrum");
    let dc = result.mag_db.first().copied().unwrap_or_default();
    assert!((dc - 0.0).abs() < 1e-3, "DC bin = {dc} dBFS");
}

#[test]
fn spectrogram_has_matching_dimensions() {
    let mono = sine(1_000.0, 0.5);
    let result = spectrogram(&mono, RATE, &params(1024)).expect("spectrogram");
    assert_eq!(result.bins, result.freqs.len());
    assert_eq!(result.mag_db.len(), result.frames * result.bins);
    assert!(result.max_db >= result.min_db);
}

#[test]
fn condition_mixdowns_then_filters() {
    // Stereo region, downmix of two channels, then identity (no filter).
    let region = vec![1.0, 0.0, 0.0, 1.0, 0.5, 0.5, -0.5, -0.5];
    let (mono, rate) = condition(&region, 2, RATE, None, None, None).expect("condition");
    assert_eq!(rate, RATE);
    assert_eq!(mono, vec![0.5, 0.5, 0.5, -0.5]);
}

#[test]
fn condition_selects_a_channel_and_resamples() {
    // Right channel carries DC 0.9; downsampling with zero padding keeps one output
    // sample and reads the filtered value (scipy.resample_poly: 0.735263 for a 4-sample
    // 48 kHz 0.9 input decimated to 24 kHz) rather than the edge-replicated DC.
    let region = vec![0.0, 0.9, 0.0, 0.9];
    let (mono, rate) = condition(&region, 2, RATE, None, Some(1), Some(24_000)).expect("condition");
    assert_eq!(rate, 24_000);
    assert_eq!(mono.len(), 1);
    assert!((mono[0] - 0.735263).abs() < 1e-5, "mono[0] = {}", mono[0]);
}

#[test]
fn long_window_raises_the_hop() {
    // A large FFT over a long buffer widens the fine requested hop to bound memory.
    let fft = 8192;
    let len = 60 * 48_000;
    let hop = effective_hop(fft, len, 512);
    assert!(hop > 512, "hop = {hop}");
    let bins = fft / 2 + 1;
    let frames = (len - fft) / hop + 1;
    assert!(frames * bins <= MAX_STFT_CELLS + bins, "frames = {frames}");
}

#[test]
fn short_buffer_keeps_the_requested_hop() {
    assert_eq!(effective_hop(2048, 1_000, 512), 512);
}

#[test]
fn short_window_is_zero_padded() {
    // Fewer samples than the FFT still yields one (zero-padded) frame.
    let mono = sine(1_000.0, 0.005);
    let result = spectrum(&mono, RATE, &params(2048)).expect("spectrum");
    assert!(result.frames >= 1, "frames = {}", result.frames);
    assert!(!result.freqs.is_empty());
}

#[test]
fn unknown_tool_id_does_not_parse() {
    assert!("nope"
        .parse::<crate::audio::analyzers::AnalyzerId>()
        .is_err());
}

#[test]
fn every_analyzer_returns_its_own_id() {
    // Pins `AnalysisResult::tool_id` to the engine dispatch and the catalog: every
    // `AnalyzerId` runs, and the result reports the id it was asked for. `spatial` is the
    // exception — it needs the interleaved stereo region that `run_window` reads before the
    // channel mixdown, so a mono buffer must fail rather than fabricate an empty result.
    use strum::IntoEnumIterator;
    let mono = sine(440.0, 0.5);
    let p = params(2048);
    let options = ToolOptions::default();
    for id in crate::audio::analyzers::AnalyzerId::iter() {
        if id == AnalyzerId::Spatial {
            let error =
                run(id, &mono, RATE, &p, &options).expect_err("spatial needs a stereo region");
            assert!(error.to_string().contains("stereo"), "{error}");
            continue;
        }
        let result =
            run(id, &mono, RATE, &p, &options).unwrap_or_else(|err| panic!("{id} failed: {err}"));
        assert_eq!(result.tool_id(), id, "{id}");
        let wire = serde_json::to_value(&result).expect("serialize");
        assert_eq!(wire["tool"], id.as_ref(), "{id}");
    }
}

#[test]
fn level_meters_match_the_waveform_readouts() {
    let mono = sine(1_000.0, 0.5);
    let result = levels(&mono, RATE);
    assert_eq!(result.frames, mono.len());
    assert!((result.peak - 0.5).abs() < 0.02, "peak = {}", result.peak);
    assert!(
        (result.peak_db + 6.0).abs() < 1.0,
        "peak_db = {}",
        result.peak_db
    );
}

#[test]
fn spectral_features_return_one_value_per_frame() {
    let mono = sine(1_000.0, 0.5);
    let p = params(2048);
    let options = ToolOptions::default();
    let centroid = run(AnalyzerId::SpectralCentroid, &mono, RATE, &p, &options).expect("centroid");
    match centroid {
        AnalysisResult::SpectralCentroid(series) => {
            assert!(series.frames > 0);
            assert_eq!(series.values.len(), series.frames);
            assert_eq!(series.times.len(), series.frames);
            // A 1 kHz sine has its energy near 1 kHz.
            let mean: f32 =
                series.values.iter().flatten().copied().sum::<f32>() / series.frames as f32;
            assert!((mean - 1_000.0).abs() < 120.0, "mean centroid = {mean}");
        }
        other => panic!("unexpected result: {other:?}"),
    }
}

#[test]
fn chromagram_has_twelve_bands() {
    let mono = sine(440.0, 0.5);
    let result = chromagram(&mono, RATE, &params(2048)).expect("chromagram");
    assert_eq!(result.bins, 12);
    assert_eq!(result.values.len(), result.frames * 12);
    // The band axis is named, so `peakBand` is readable without a second table: 0 = C.
    let labels = result.band_labels.as_ref().expect("a pitch-class legend");
    assert_eq!(labels.len(), 12);
    assert_eq!(labels[0], "C");
    assert_eq!(labels[1], "C#");
    assert_eq!(labels[11], "B");
}

#[test]
fn pitch_marks_unvoiced_frames_as_gaps() {
    // A pure tone is voiced; the tail (silence) should not be.
    let mut mono = sine(440.0, 0.5);
    mono.extend(std::iter::repeat_n(0.0, RATE as usize / 4));
    let result = match run(
        AnalyzerId::PitchPyin,
        &mono,
        RATE,
        &params(2048),
        &ToolOptions::default(),
    )
    .expect("pitch")
    {
        AnalysisResult::PitchPyin(series) => series,
        other => panic!("unexpected result: {other:?}"),
    };
    assert!(result.frames > 0);
    let voiced = result.values.iter().flatten().count();
    assert!(voiced > 0, "expected some voiced frames");
    assert!(voiced < result.frames, "expected some silent gaps");
    // The voiced summary matches the values, so a near-empty track is visible
    // without scanning the series.
    assert_eq!(result.voiced_frames, voiced);
    let expected = voiced as f32 / result.frames as f32;
    assert!(
        (result.voiced_fraction - expected).abs() < 1e-6,
        "voiced_fraction = {}",
        result.voiced_fraction
    );
}

#[test]
fn loudness_tools_return_finite_values() {
    let mono = sine(1_000.0, 1.0);
    match run(
        AnalyzerId::LoudnessIntegrated,
        &mono,
        RATE,
        &params(2048),
        &ToolOptions::default(),
    )
    .expect("lufs")
    {
        AnalysisResult::LoudnessIntegrated(result) => {
            assert!(result.lufs.is_finite(), "lufs = {}", result.lufs);
            // Full-scale-referenced 1 kHz sine at peak 0.5: K-weighting ~+0.691 dB
            // cancels the BS.1770 offset, so LUFS ~= 10*log10(0.5^2 / 2) = -9.03.
            // A double-applied offset would read ~-9.72 (finding F-1).
            assert!(
                (result.lufs - (-9.03)).abs() < 0.1,
                "lufs = {} (expected ~-9.03 LUFS)",
                result.lufs
            );
        }
        other => panic!("unexpected result: {other:?}"),
    }
}

#[test]
fn tempo_and_onsets_run_without_error() {
    let mono = sine(1_000.0, 1.0);
    let options = ToolOptions::default();
    assert!(run(AnalyzerId::Tempo, &mono, RATE, &params(2048), &options).is_ok());
    assert!(run(AnalyzerId::Onsets, &mono, RATE, &params(2048), &options).is_ok());
    assert!(run(AnalyzerId::Downbeats, &mono, RATE, &params(2048), &options).is_ok());
}

#[test]
fn short_window_pads_library_tools() {
    // A handful of samples: the library's frame-based features (unlike our STFT)
    // do not pad, so without padding these would come back empty.
    let mono: Vec<f32> = vec![0.1, -0.1, 0.05, -0.05, 0.2, -0.2, 0.1, -0.1];
    let p = params(2048);
    let options = ToolOptions::default();
    match run(AnalyzerId::Chromagram, &mono, RATE, &p, &options).expect("chromagram") {
        AnalysisResult::Chromagram(r) => {
            assert!(r.frames >= 1, "frames = {}", r.frames);
            assert_eq!(r.bins, 12);
        }
        other => panic!("unexpected result: {other:?}"),
    }
    match run(AnalyzerId::SpectralCentroid, &mono, RATE, &p, &options).expect("centroid") {
        AnalysisResult::SpectralCentroid(r) => {
            assert!(r.frames >= 1, "frames = {}", r.frames)
        }
        other => panic!("unexpected result: {other:?}"),
    }
}

#[test]
fn pitch_frames_are_capped() {
    // A long window keeps the O(frames × lags) pitch tools bounded.
    let mono = sine(440.0, 30.0);
    let pitch = match run(
        AnalyzerId::PitchYin,
        &mono,
        RATE,
        &params(2048),
        &ToolOptions::default(),
    )
    .expect("pitch")
    {
        AnalysisResult::PitchYin(r) => r,
        other => panic!("unexpected result: {other:?}"),
    };
    assert!(pitch.frames > 0);
    assert!(
        pitch.frames <= MAX_PITCH_FRAMES,
        "frames = {}",
        pitch.frames
    );
}

#[test]
fn rhythm_result_carries_the_envelope() {
    let mono = sine(1_000.0, 1.0);
    let r = match run(
        AnalyzerId::Onsets,
        &mono,
        RATE,
        &params(2048),
        &ToolOptions::default(),
    )
    .expect("onsets")
    {
        AnalysisResult::Onsets(r) => r,
        other => panic!("unexpected result: {other:?}"),
    };
    assert!(!r.onset_strength.is_empty());
    assert_eq!(r.times.len(), r.onset_strength.len());
}

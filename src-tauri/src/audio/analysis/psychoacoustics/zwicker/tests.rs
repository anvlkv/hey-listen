//! Unit tests for the ISO 532-1 stationary Zwicker loudness model (M50.H.A).
//!
//! The expected values were produced with phonometry 4.1.0 from the reference
//! fixtures: each fixture is a deterministic formula (a pure sine or a harmonic mixture)
//! written as PCM16, scaled by `20e-6 * 10^(calibrationDbSpl/20)` (standard-RMS
//! calibration), and passed to
//! `phonometry.psychoacoustics.loudness.loudness_zwicker(pa, 48000, stationary=True)`.
//! The test synthesises the same formula at 48 kHz instead of reading the generated WAV
//! (which is gitignored), so `REL = 1e-4` covers the ±1 LSB PCM16 rounding difference
//! while still catching any model divergence (percent-level).

use super::*;

const FIXTURE_CALIBRATION_DB_SPL: f32 = 69.0309;
const SPEC_INDICES: [usize; 6] = [0, 50, 100, 150, 200, 239];
const REL: f64 = 1e-4;

/// The waveform formula of one perception fixture.
enum Content {
    Sine {
        hz: f64,
        amplitude: f64,
        seconds: f64,
    },
    Harmonic {
        fundamental: f64,
        amplitude: f64,
        seconds: f64,
    },
}

struct Expected {
    name: &'static str,
    content: Content,
    sone: f64,
    phon: f64,
    spec: [f64; 6],
}

const FIXTURES: [Expected; 6] = [
    Expected {
        name: "perception_tone_250",
        content: Content::Sine {
            hz: 250.0,
            amplitude: 0.5,
            seconds: 2.0,
        },
        sone: 3.4294255146560304,
        phon: 57.77966921420721,
        spec: [0.0, 0.283133675457253, 0.0, 0.0, 0.0, 0.0],
    },
    Expected {
        name: "perception_tone_500",
        content: Content::Sine {
            hz: 500.0,
            amplitude: 0.5,
            seconds: 2.0,
        },
        sone: 3.839752663582361,
        phon: 59.41013383208023,
        spec: [0.0, 1.3290282860786062, 0.0675450367068093, 0.0, 0.0, 0.0],
    },
    Expected {
        name: "perception_tone_4k",
        content: Content::Sine {
            hz: 4_000.0,
            amplitude: 0.5,
            seconds: 2.0,
        },
        sone: 6.112901602534473,
        phon: 66.11857344678734,
        spec: [
            0.0,
            0.0,
            0.0,
            0.08680602968760937,
            0.5366826500776039,
            0.03410444501260699,
        ],
    },
    Expected {
        name: "perception_tone_8k",
        content: Content::Sine {
            hz: 8_000.0,
            amplitude: 0.5,
            seconds: 2.0,
        },
        sone: 3.3712442005556373,
        phon: 57.532811346405396,
        spec: [0.0, 0.0, 0.0, 0.0, 0.369095294980764, 0.27223900634867243],
    },
    Expected {
        name: "perception_cal_rms",
        content: Content::Sine {
            hz: 1_000.0,
            amplitude: 0.5,
            seconds: 2.0,
        },
        sone: 4.038698710545063,
        phon: 60.13890524101066,
        spec: [
            0.0,
            0.01657988553765553,
            0.7173483529940173,
            0.020707573722913826,
            0.0,
            0.0,
        ],
    },
    Expected {
        name: "perception_harmonic",
        content: Content::Harmonic {
            fundamental: 220.0,
            amplitude: 0.4,
            seconds: 1.0,
        },
        sone: 4.951461995208049,
        phon: 63.07854565963359,
        spec: [0.0, 0.5609625538723759, 0.15319564148910328, 0.0, 0.0, 0.0],
    },
];

/// The harmonic partial amplitudes of the reference `harmonic_mixture` generator.
const HARMONIC_RATIOS: [f64; 5] = [1.0, 0.5, 0.25, 0.125, 0.0625];

/// Synthesise the fixture formula as 48 kHz digital samples.
fn fixture_samples(expected: &Expected) -> Vec<f32> {
    let sr = 48_000.0;
    let n = |seconds: f64| (sr * seconds).round() as usize;
    match expected.content {
        Content::Sine {
            hz,
            amplitude,
            seconds,
        } => (0..n(seconds))
            .map(|i| (amplitude * (2.0 * std::f64::consts::PI * hz * i as f64 / sr).sin()) as f32)
            .collect(),
        Content::Harmonic {
            fundamental,
            amplitude,
            seconds,
        } => (0..n(seconds))
            .map(|i| {
                let t = i as f64 / sr;
                let sum: f64 = HARMONIC_RATIOS
                    .iter()
                    .enumerate()
                    .map(|(index, ratio)| {
                        ratio
                            * (2.0 * std::f64::consts::PI * fundamental * (index + 1) as f64 * t)
                                .sin()
                    })
                    .sum();
                (amplitude * sum) as f32
            })
            .collect(),
    }
}

fn assert_close(actual: f64, expected: f64, context: &str) {
    if expected == 0.0 {
        assert!(actual.abs() < 1e-6, "{context}: got {actual}, expected ~0");
    } else {
        let relative = (actual - expected).abs() / expected.abs();
        assert!(
            relative <= REL,
            "{context}: got {actual}, expected {expected} (rel {relative:e})"
        );
    }
}

#[test]
fn matches_phonometry_digit_for_digit_on_perception_fixtures() {
    for expected in &FIXTURES {
        let samples = fixture_samples(expected);
        let result = loudness_from_signal(&samples, 48_000, FIXTURE_CALIBRATION_DB_SPL);
        assert_close(
            result.sone,
            expected.sone,
            &format!("{}.sone", expected.name),
        );
        assert_close(
            result.phon,
            expected.phon,
            &format!("{}.phon", expected.name),
        );
        assert_eq!(result.specific.len(), 240);
        for (index, &value) in SPEC_INDICES.iter().zip(&expected.spec) {
            assert_close(
                result.specific[*index],
                value,
                &format!("{}.specific[{index}]", expected.name),
            );
        }
    }
}

#[test]
fn from_band_levels_matches_phonometry_for_hand_built_spectra() {
    // A single 1 kHz band (band 16) at 40 dB SPL, all others at -200 dB.
    let mut levels = [-200.0f64; 28];
    levels[16] = 40.0;
    let quiet = from_band_levels(&levels);
    assert_close(quiet.sone, 0.9267905546375187, "1 kHz 40 dB sone");
    assert_close(quiet.phon, 38.9570025661594, "1 kHz 40 dB phon");
    assert_close(
        quiet.specific[100],
        0.19101859733646576,
        "1 kHz 40 dB specific[100]",
    );

    // A flat 60 dB SPL spectrum.
    let flat = from_band_levels(&[60.0; 28]);
    assert_close(flat.sone, 31.938844117397167, "flat 60 dB sone");
    assert_close(flat.phon, 89.97240196732501, "flat 60 dB phon");
    for (index, expected) in SPEC_INDICES.iter().zip([
        0.9143764234660374,
        1.3302112711620726,
        1.2120670210896634,
        1.4724881604132278,
        1.402818888317505,
        0.48900511494552645,
    ]) {
        assert_close(
            flat.specific[*index],
            expected,
            &format!("flat 60 dB specific[{index}]"),
        );
    }
}

#[test]
fn silence_floors_at_zero() {
    for levels in [[-200.0f64; 28], [f64::NEG_INFINITY; 28]] {
        let result = from_band_levels(&levels);
        assert!(
            result.sone.abs() < 1e-9,
            "silence reads {} sone",
            result.sone
        );
        assert!(
            result.phon.abs() < 1e-9,
            "silence reads {} phon",
            result.phon
        );
        assert!(result.specific.iter().all(|&value| value.abs() < 1e-9));
    }
    // A digital zero signal maps to the filterbank's level floor, still silent.
    let silent = loudness_from_signal(&vec![0.0f32; 4_800], 48_000, 69.0);
    assert!(silent.sone.abs() < 1e-9);
    assert!(silent.phon.abs() < 1e-9);
    assert!(silent.specific.iter().all(|&value| value.abs() < 1e-9));
}

#[test]
fn a_calibrated_one_khz_tone_at_40_db_spl_is_about_one_sone() {
    let mut levels = [-200.0f64; 28];
    levels[16] = 40.0;
    let result = from_band_levels(&levels);
    assert!(
        (result.sone - 1.0).abs() <= 0.25,
        "N = {} sone, expected 1 ± 25%",
        result.sone
    );
    assert!(
        (result.phon - 40.0).abs() <= 3.0,
        "LN = {} phon, expected ~40",
        result.phon
    );
}

#[test]
fn a_louder_tone_has_a_higher_loudness() {
    let mut quiet_levels = [-200.0f64; 28];
    quiet_levels[16] = 40.0;
    let mut loud_levels = [-200.0f64; 28];
    loud_levels[16] = 60.0;
    let quiet = from_band_levels(&quiet_levels);
    let loud = from_band_levels(&loud_levels);
    assert!(loud.sone > quiet.sone);
    assert!(loud.phon > quiet.phon);
}

#[test]
fn sone_to_phon_follows_the_conventional_curve() {
    assert_close(sone_to_phon(1.0), 40.0, "1 sone");
    assert_close(sone_to_phon(4.0), 60.0, "4 sone");
    assert_close(sone_to_phon(10.0), 73.21928094887363, "10 sone");
    // Below 1 sone the power law with the 0.0005 offset applies (not the log branch).
    assert_close(sone_to_phon(0.5), 31.39434452534506, "0.5 sone");
    assert!(sone_to_phon(0.5) < sone_to_phon(1.0));
    assert_eq!(sone_to_phon(0.0), 0.0);
    assert_eq!(sone_to_phon(-1.0), 0.0);
    assert_eq!(sone_to_phon(f64::NAN), 0.0);
}

/// Steady 1 kHz sine at 48 kHz, digital amplitude `amplitude`.
fn steady_tone(amplitude: f32, seconds: usize) -> Vec<f32> {
    let n = 48_000 * seconds;
    (0..n)
        .map(|i| {
            let phase = 2.0 * std::f64::consts::PI * 1_000.0 * i as f64 / 48_000.0;
            (f64::from(amplitude) * phase.sin()) as f32
        })
        .collect()
}

#[test]
fn full_frame_equals_stationary_and_a_steady_segment_agrees() {
    let samples = steady_tone(0.5, 2);
    let bank = BandFilterbank::new(&samples);
    let stationary = bank.band_levels(FIXTURE_CALIBRATION_DB_SPL);
    let full = bank.frame_levels(0, samples.len(), FIXTURE_CALIBRATION_DB_SPL);
    for band in 0..28 {
        assert!(
            (full[band] - stationary[band]).abs() < 1e-9,
            "band {band}: frame {full:?} vs stationary {stationary:?}"
        );
    }

    // A mid-signal segment of a steady tone after the filterbank transient.
    let segment = bank.frame_levels(24_000, 24_000, FIXTURE_CALIBRATION_DB_SPL);
    assert!(
        (segment[16] - stationary[16]).abs() < 0.05,
        "tone band: segment {} dB vs stationary {} dB",
        segment[16],
        stationary[16]
    );
    let segment_loudness = from_band_levels(&segment);
    let stationary_loudness = from_band_levels(&stationary);
    let relative =
        (segment_loudness.sone - stationary_loudness.sone).abs() / stationary_loudness.sone;
    assert!(
        relative < 0.01,
        "segment {:.5} sone vs stationary {:.5} sone",
        segment_loudness.sone,
        stationary_loudness.sone
    );
}

#[test]
fn a_synthetic_1khz_signal_at_40_db_spl_reads_about_one_sone() {
    // amplitude 0.05 => digital RMS 0.03536 = -29.03 dB re full scale, so
    // calibration 69.0309 dB SPL places the tone at 40 dB SPL.
    let samples = steady_tone(0.05, 1);
    let result = loudness_from_signal(&samples, 48_000, FIXTURE_CALIBRATION_DB_SPL);
    assert!(
        (result.sone - 1.0).abs() <= 0.25,
        "N = {} sone, expected 1 ± 25%",
        result.sone
    );
    assert!(
        (result.phon - 40.0).abs() <= 3.0,
        "LN = {} phon, expected ~40",
        result.phon
    );
}

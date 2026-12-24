//! Tests for the roughness / fluctuation-strength pipeline, split out of
//! `modulation.rs` for the source-size budget.

use super::*;
use crate::audio::analysis::tests::{
    calibration, median, params, peak_amplitude_for_spl, tone, RATE,
};

mod rates;

/// A 1 kHz tone modulated at `rate` Hz with `depth` (1 = 100 %), with the carrier's
/// peak amplitude for 60 dB SPL under a 94 dB SPL calibration (standard RMS
/// convention: digital RMS 1.0 = `calibrationDbSpl`).
fn modulated(rate: f32, depth: f32, seconds: f32) -> Vec<f32> {
    let amplitude = peak_amplitude_for_spl(60.0, 94.0);
    let frames = (seconds * RATE as f32) as usize;
    (0..frames)
        .map(|index| {
            let time = index as f32 / RATE as f32;
            let carrier = (std::f32::consts::TAU * 1_000.0 * time).cos();
            amplitude * (1.0 + depth * (std::f32::consts::TAU * rate * time).cos()) * carrier
        })
        .collect()
}

fn value(weighting: &Weighting, signal: &[f32]) -> f32 {
    let modulation = modulate(
        signal,
        RATE,
        &params(2_048),
        weighting,
        calibration(94.0).calibration_db_spl(),
    );
    median(&modulation.values)
}

#[test]
fn a_seventy_hertz_modulation_reads_about_one_asper() {
    let asper = value(&roughness_weighting(), &modulated(70.0, 1.0, 0.5));
    assert!(
        (asper - 1.0).abs() <= 0.3,
        "70 Hz / 100 % AM reads {asper} asper, expected 1 ± 30%"
    );
}

#[test]
fn a_four_hertz_modulation_reads_about_one_vacil() {
    let vacil = value(&fluctuation_weighting(), &modulated(4.0, 1.0, 0.5));
    assert!(
        (vacil - 1.0).abs() <= 0.3,
        "4 Hz / 100 % AM reads {vacil} vacil, expected 1 ± 30%"
    );
}

#[test]
fn the_two_rates_separate() {
    // A 5× separation is the model's floor once the modulation filter is broad enough
    // to follow the reference models' rate response (ECMA-418-2's ≈0.45 at 30 Hz / ≈0.80
    // at 8 Hz; M50.G.H): the single-stage filter keeps a 4 Hz modulation ≈5× below a
    // 70 Hz one for roughness and ≈5× above for fluctuation strength, where the old
    // two-stage cascade read ≈15–100× but failed the 8 Hz/30 Hz goldens.
    let rapid = modulated(70.0, 1.0, 0.5);
    let slow = modulated(4.0, 1.0, 0.5);
    let rough_rapid = value(&roughness_weighting(), &rapid);
    let rough_slow = value(&roughness_weighting(), &slow);
    let fluct_rapid = value(&fluctuation_weighting(), &rapid);
    let fluct_slow = value(&fluctuation_weighting(), &slow);
    assert!(
        rough_rapid > 5.0 * rough_slow,
        "roughness: 70 Hz {rough_rapid} vs 4 Hz {rough_slow}"
    );
    assert!(
        fluct_slow > 5.0 * fluct_rapid,
        "fluctuation: 4 Hz {fluct_slow} vs 70 Hz {fluct_rapid}"
    );
}

#[test]
fn a_steady_carrier_reads_near_zero() {
    // The 0.5 s tone is mostly the band-envelope onset: a steady carrier steps on
    // inside the 0.5 s integration window, and the broad fluctuation filter rings on
    // that step (the reference Osses model reads 0.58 vacil on the same 0.5 s tone,
    // and settles to ≈0.08 on 2 s). The steady state itself is zero — see the 3 s
    // steady-carrier checks in `a_steady_low_carrier_does_not_read_as_roughness`.
    let steady = tone(peak_amplitude_for_spl(60.0, 94.0), 1_000.0, 0.5);
    let rough = value(&roughness_weighting(), &steady);
    let fluct = value(&fluctuation_weighting(), &steady);
    assert!(rough < 0.1, "steady carrier reads {rough} asper");
    assert!(fluct < 0.25, "steady carrier reads {fluct} vacil");
}

#[test]
fn a_steady_low_carrier_does_not_read_as_roughness() {
    // Full-wave rectification doubles a 35 Hz carrier to 70 Hz — the roughness
    // filter's own rate. A steady carrier must still read about 0, both in the band
    // that holds it and over the full range (whose skirts carry only leakage).
    let signal = tone(0.1, 35.0, 3.0);
    for ((min_hz, max_hz), tolerance) in [((20.0, 60.0), 0.1), ((0.0, 0.0), 0.15)] {
        let mut p = params(2_048);
        p.freq_min_hz = min_hz;
        p.freq_max_hz = max_hz;
        let modulation = modulate(&signal, RATE, &p, &roughness_weighting(), 0.0);
        let measured = median(&modulation.values);
        assert!(
            measured < tolerance,
            "steady 35 Hz carrier over [{min_hz}, {max_hz}] Hz reads {measured} asper"
        );
    }
}

#[test]
fn a_carrier_outside_the_selected_range_is_not_modulation() {
    // A steady carrier far below the selection reaches those bands only through their
    // finite-rejection skirts. That leakage is gated out rather than normalized by the
    // band's own mean into apparent roughness.
    let signal = tone(0.1, 35.0, 3.0);
    let mut p = params(2_048);
    p.freq_min_hz = 2_000.0;
    p.freq_max_hz = 2_100.0;
    let modulation = modulate(&signal, RATE, &p, &roughness_weighting(), 0.0);
    assert!(
        modulation
            .values
            .iter()
            .flatten()
            .all(|&value| value < 0.05),
        "out-of-band carrier leaks {} asper",
        median(&modulation.values)
    );
}

#[test]
fn the_envelope_rate_does_not_depend_on_the_selection_length() {
    // Decimation is a function of the sample rate alone: an hour-long selection keeps
    // the same envelope rate — and so the same measurable modulation bandwidth — as a
    // short one, instead of being widened until 70 Hz aliases down to a few hertz.
    for rate in [8_000.0, 44_100.0, 48_000.0, 96_000.0] {
        let decim = decimation(rate) as f64;
        let envelope_rate = rate / decim;
        assert!(
            (envelope_rate - ENVELOPE_RATE_HZ).abs() <= ENVELOPE_RATE_HZ / 12.0,
            "{rate} Hz decimates ×{decim} to {envelope_rate} Hz"
        );
    }
}

#[test]
fn a_long_selection_measures_the_same_modulation() {
    // The same stimulus over very different durations must give the same rate's worth
    // of roughness; the frame value may not drift with the selection length.
    let short = value(&roughness_weighting(), &modulated(70.0, 1.0, 0.5));
    let long = value(&roughness_weighting(), &modulated(70.0, 1.0, 10.0));
    assert!(
        (long - short).abs() <= 0.3 * short.max(1.0),
        "0.5 s reads {short} asper, 10 s reads {long}"
    );
}

#[test]
fn a_deeper_modulation_reads_higher() {
    let shallow = value(&roughness_weighting(), &modulated(70.0, 0.25, 0.5));
    let deep = value(&roughness_weighting(), &modulated(70.0, 1.0, 0.5));
    assert!(deep > shallow, "deep {deep} is not above shallow {shallow}");
}

#[test]
fn the_level_weight_follows_the_calibration() {
    // Uncalibrated runs are relative; a calibrated run 20 dB down is quieter.
    let signal = modulated(70.0, 1.0, 0.5);
    let relative = modulate(&signal, RATE, &params(2_048), &roughness_weighting(), 0.0);
    let weighted = modulate(&signal, RATE, &params(2_048), &roughness_weighting(), 74.0);
    assert!(median(&relative.values) > 3.0 * median(&weighted.values));
}

#[test]
fn the_band_columns_sum_to_the_frame_value() {
    // The contribution grid is post-`scale`/`gain`, so a frame's columns reproduce the
    // scalar exactly; that also pins the scalar's arithmetic.
    let modulation = modulate(
        &modulated(70.0, 1.0, 0.5),
        RATE,
        &params(2_048),
        &roughness_weighting(),
        calibration(94.0).calibration_db_spl(),
    );
    let bins = modulation.bands.len();
    assert!(bins > 0, "no critical bands");
    assert_eq!(
        modulation.contributions.len(),
        modulation.values.len() * bins
    );
    let mut measured = 0;
    for (frame, value) in modulation.values.iter().enumerate() {
        let Some(value) = value else { continue };
        let sum: f32 = modulation.contributions[frame * bins..(frame + 1) * bins]
            .iter()
            .sum();
        assert!(
            (sum - value).abs() <= 1e-3 * value.abs().max(1.0),
            "frame {frame}: columns sum to {sum}, scalar is {value}"
        );
        measured += 1;
    }
    assert!(measured > 0, "no frame was measured");
    assert!(
        modulation.bands.iter().all(|band| band.is_finite()),
        "a band centre is not finite"
    );

    // A gap frame is an all-zero row, not a missing one: silence must not invent
    // contribution anywhere.
    let silent = modulate(
        &vec![0.0; RATE as usize / 2],
        RATE,
        &params(2_048),
        &roughness_weighting(),
        calibration(94.0).calibration_db_spl(),
    );
    assert!(
        silent.values.iter().all(Option::is_none),
        "silence measured a frame"
    );
    assert_eq!(
        silent.contributions.len(),
        silent.values.len() * silent.bands.len(),
        "a gap row is missing from the grid"
    );
    assert!(
        silent.contributions.iter().all(|&value| value == 0.0),
        "a gap frame carries a contribution"
    );
}

#[test]
fn the_level_weight_only_falls_below_the_reference() {
    // Documented one-sided behaviour: at or above the reference level the factor is a
    // flat 1, so an amplitude sweep above it is not a roughness-versus-level curve.
    assert_eq!(level_weight(0.0, 57.0), 1.0);
    assert_eq!(level_weight(20.0, 57.0), 1.0);
    assert_eq!(level_weight(0.0, 0.0), 1.0);
    assert!((level_weight(-20.0, 57.0) - 0.1).abs() < 1e-9);
}

/// A 2 s signal with a 100 % AM burst of a 1 kHz carrier over `start..end` seconds and
/// digital silence outside — the `pulse_am_*` reference burst in Rust.
fn burst(rate: f32, start: f32, end: f32) -> Vec<f32> {
    modulated(rate, 1.0, 2.0)
        .into_iter()
        .enumerate()
        .map(|(index, sample)| {
            let time = index as f32 / RATE as f32;
            if time >= start && time < end {
                sample
            } else {
                0.0
            }
        })
        .collect()
}

/// The value of the frame whose reported time is nearest `abs_time`, when `offset` is
/// the window's source-time start.
fn value_near(modulation: &Modulation, abs_time: f32, offset: f32) -> Option<f32> {
    let mut best: Option<(f32, Option<f32>)> = None;
    for (frame, &value) in modulation.values.iter().enumerate() {
        let time = frame as f32 * modulation.hop as f32 / RATE as f32 + offset;
        let distance = (time - abs_time).abs();
        if best.is_none_or(|(nearest, _)| distance < nearest) {
            best = Some((distance, value));
        }
    }
    best.expect("a frame").1
}

#[test]
fn burst_values_are_concentrated_inside_the_burst() {
    // A burst after silence must raise values inside its support and leave frames
    // labelled outside it without a value — a window straddling the burst edge must
    // not carry the burst's stale ring for half a window outside it.
    let (start, end) = (0.5f32, 1.5f32);
    for (rate, weighting) in [
        (70.0, roughness_weighting()),
        (4.0, fluctuation_weighting()),
        (70.0, fluctuation_weighting()),
        (4.0, roughness_weighting()),
    ] {
        let modulation = modulate(
            &burst(rate, start, end),
            RATE,
            &params(2_048),
            &weighting,
            calibration(94.0).calibration_db_spl(),
        );
        let time_of = |frame: usize| frame as f32 * modulation.hop as f32 / RATE as f32;
        let inside = modulation
            .values
            .iter()
            .enumerate()
            .filter(|&(frame, _)| (start..=end).contains(&time_of(frame)))
            .filter_map(|(_, &value)| value)
            .fold(0.0f32, f32::max);
        assert!(inside > 0.05, "burst at {rate} Hz carries {inside}");
        for (frame, value) in modulation.values.iter().enumerate() {
            let time = time_of(frame);
            if !(start..=end).contains(&time) {
                assert!(
                    value.is_none_or(|v| v <= 0.25 * inside),
                    "frame at {time:.4} s outside the burst carries {value:?} "
                );
            }
        }
    }
}

#[test]
fn a_shifted_window_reads_the_same_values_as_a_zero_start() {
    // The pre-roll of silence makes the warm-up window-position independent: a window
    // starting inside the burst settles the same way as the full window does at the
    // same absolute time.
    let shift = (0.5 * RATE as f32) as usize;
    for (rate, weighting) in [
        (70.0, roughness_weighting()),
        (4.0, fluctuation_weighting()),
    ] {
        let signal = burst(rate, 0.5, 1.5);
        let full = modulate(&signal, RATE, &params(2_048), &weighting, 94.0);
        let shifted = modulate(
            &signal[shift..shift + RATE as usize],
            RATE,
            &params(2_048),
            &weighting,
            94.0,
        );
        let offset = shift as f32 / RATE as f32;
        for time in [0.55f32, 0.60, 0.65, 0.70] {
            let zero_start = value_near(&full, time, 0.0);
            let windowed = value_near(&shifted, time, offset);
            match (zero_start, windowed) {
                (Some(a), Some(b)) => {
                    let allowed = 0.25 * a.abs().max(b.abs()) + 0.05;
                    assert!(
                        (a - b).abs() <= allowed,
                        "{rate} Hz at {time} s: zero-start {a} vs shifted {b}"
                    );
                }
                (None, None) => {}
                (a, b) => {
                    panic!("{rate} Hz at {time} s: zero-start {a:?} vs shifted {b:?}")
                }
            }
        }
    }
}

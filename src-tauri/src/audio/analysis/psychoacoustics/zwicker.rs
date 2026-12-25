//! ISO 532-1:2017 Zwicker stationary loudness (M50.H.A).
//!
//! This is the stationary method (clause 5) of the normative Annex A reference
//! algorithm: the 28 one-third-octave levels (25 Hz..12.5 kHz) are corrected for
//! the equal-loudness contours (Table A.3) and grouped into the lowest three
//! critical bands, transmitted through the outer/middle ear (Table A.4), adapted
//! to critical-band width (Table A.7) and compressed with the threshold in quiet
//! (Table A.6) into a 20-band core loudness. The core is then integrated with the
//! upper masking slopes of Table A.9 up to the critical-band limits of Table A.8
//! to give the total loudness `N` (sones), the loudness level `LN` (phons), and
//! the specific loudness `N'(z)` sampled every 0.1 Bark to 24 Bark.
//!
//! [`BandFilterbank`] is the Annex A 48 kHz one-third-octave filterbank (Tables
//! A.1/A.2: 28 bands, three cascaded biquads each). It stores the per-band prefix
//! sums of the squared filtered output, so any frame or segment of a signal can
//! be given its 28 stationary band levels in O(1) per band. The numbers follow the
//! [Phonometry](https://github.com/jmrplens/phonometry) 4.1.0 reference
//! (`loudness_zwicker` / `loudness_zwicker_from_spectrum`, free field).

use super::zwicker_data::{
    A0_TRANSMISSION, DCB_ADAPTATION, DLL_WEIGHTS, FILTER_DELTA_COEFFS, FILTER_GAINS,
    FILTER_REFERENCE_COEFFS, LTQ_THRESHOLD, RAP_RANGES, RNS_RANGES, USL_SLOPES, ZUP_BARK_LIMITS,
};
#[cfg(test)]
mod tests;

/// Reference squared pressure `I_REF = (20 uPa)^2` (Pa^2), as Annex A prints it.
const I_REF: f64 = 4e-10;
/// Additive floor preventing `log10(0)` in the level calculation (Annex A).
const TINY_VALUE: f64 = 1e-12;
/// Reference sound pressure (Pa) for the standard-RMS calibration.
const P_REF: f64 = 20e-6;
/// Nominal full-scale level for an uncalibrated run: 0 dBFS = 1 Pa = 94 dB SPL. The ISO
/// 532-1 threshold would otherwise mute the whole signal (all-null sharpness).
const NOMINAL_FULL_SCALE_DB_SPL: f32 = 94.0;
/// Internal sampling rate of the reference algorithm (Annex A.2).
const FS_REF: u32 = 48_000;
/// One-third-octave bands, 25 Hz..12.5 kHz.
const N_BANDS: usize = 28;
/// Bands 25 Hz..250 Hz grouped into the lowest critical bands.
const N_LCB_BANDS: usize = 11;
/// Core loudness values: 20 critical bands plus a trailing zero.
const N_CORE: usize = 21;
/// Specific loudness samples, 0.1-Bark steps to 24 Bark.
const N_BARK: usize = 240;
/// Specific-loudness ranges of Table A.9.
const N_RNS: usize = 18;
/// Critical-band ranges of Table A.9.
const N_CBR: usize = 8;

/// Per-signal Zwicker loudness (ISO 532-1 stationary).
pub struct ZwickerLoudness {
    /// Specific loudness N'(z) in sone/Bark at 0.1-Bark steps, z = 0.1..=24.0 (240 values).
    pub specific: Vec<f64>,
    /// Total loudness N in sones.
    pub sone: f64,
    /// Loudness level LN in phons.
    pub phon: f64,
}

/// The Zwicker sone-to-phon conversion (clause 5.6), matching phonometry `_sone_to_phon`.
///
/// Below 1 sone: `max(40 * (N + 0.0005)^0.35, 3.0)`; at and above it:
/// `10 * ln(N) / ln(2) + 40`. A non-positive or non-finite loudness reads 0.
pub fn sone_to_phon(sone: f64) -> f64 {
    if !sone.is_finite() || sone <= 0.0 {
        return 0.0;
    }
    if sone < 1.0 {
        (40.0 * (sone + 0.0005).powf(0.35)).max(3.0)
    } else {
        10.0 * sone.ln() / std::f64::consts::LN_2 + 40.0
    }
}

/// 28 one-third-octave band levels (25 Hz..12.5 kHz, dB SPL re 20 uPa) -> stationary loudness.
pub fn from_band_levels(levels: &[f64; 28]) -> ZwickerLoudness {
    let core = core_loudness_from_levels(levels);
    let (sone, specific) = calc_slopes(&core);
    ZwickerLoudness {
        specific,
        sone,
        phon: sone_to_phon(sone),
    }
}

/// A silent frame: zero specific loudness, total loudness and level.
pub fn silence() -> ZwickerLoudness {
    ZwickerLoudness {
        specific: vec![0.0; N_BARK],
        sone: 0.0,
        phon: 0.0,
    }
}

/// The Annex A filterbank over a 48 kHz signal, exposed as per-band prefix sums of the
/// squared filtered output so any frame/segment can be measured in O(1) per band.
pub struct BandFilterbank {
    prefix: Vec<Vec<f64>>,
    len: usize,
}

impl BandFilterbank {
    /// Filter a 48 kHz mono digital signal (no resampling here).
    pub fn new(samples_48k: &[f32]) -> Self {
        let sos = filter_sos();
        let len = samples_48k.len();
        let mut prefix = Vec::with_capacity(N_BANDS);
        for band_sos in &sos {
            let mut sums = Vec::with_capacity(len + 1);
            sums.push(0.0);
            // Direct-form-II transposed state of each of the three sections.
            let mut states = [[0.0f64; 2]; 3];
            let mut acc = 0.0f64;
            for &sample in samples_48k {
                let mut x = f64::from(sample);
                for (stage, state) in states.iter_mut().enumerate() {
                    let c = &band_sos[stage];
                    let y = c[0] * x + state[0];
                    state[0] = c[1] * x - c[4] * y + state[1];
                    state[1] = c[2] * x - c[5] * y;
                    x = y;
                }
                acc += x * x;
                sums.push(acc);
            }
            prefix.push(sums);
        }
        Self { prefix, len }
    }

    /// Band levels (dB SPL) of the segment `[start, start + len)`, zero-padded past the
    /// signal end (divide the included squared sum by `len`, same convention as the
    /// engine's `frame_rms_db`). `calibration_db_spl` is the RMS dB SPL of digital full
    /// scale (standard-RMS convention; digital RMS 1.0 = calibration; a full-scale sine
    /// reads calibration - 3.01). At 0 the levels use the nominal full-scale reference.
    pub fn frame_levels(&self, start: usize, len: usize, calibration_db_spl: f32) -> [f64; 28] {
        let scale = pressure_scale(calibration_db_spl);
        let scale_sq = scale * scale;
        let denom = len.max(1) as f64;
        let lo = start.min(self.len);
        let hi = start.saturating_add(len).min(self.len);
        let mut levels = [0.0; N_BANDS];
        for (band, sums) in self.prefix.iter().enumerate() {
            let sum = if hi > lo { sums[hi] - sums[lo] } else { 0.0 };
            let mean_square_pa = sum / denom * scale_sq;
            levels[band] = level_from_mean_square(mean_square_pa);
        }
        levels
    }

    /// Stationary band levels over the whole filtered signal.
    pub fn band_levels(&self, calibration_db_spl: f32) -> [f64; 28] {
        self.frame_levels(0, self.len, calibration_db_spl)
    }
}

/// Convenience: stationary Zwicker loudness of a mono digital signal at `sample_rate`
/// (resample to 48 kHz with `crate::audio::pcm::resample_poly` when needed).
pub fn loudness_from_signal(
    samples: &[f32],
    sample_rate: u32,
    calibration_db_spl: f32,
) -> ZwickerLoudness {
    let resampled = if sample_rate == FS_REF {
        None
    } else {
        Some(crate::audio::pcm::resample_poly(
            samples,
            sample_rate,
            FS_REF,
        ))
    };
    let at_48k = resampled.as_deref().unwrap_or(samples);
    let bank = BandFilterbank::new(at_48k);
    from_band_levels(&bank.band_levels(calibration_db_spl))
}

/// Working second-order sections of the 28-band filterbank: `ref - delta`, with the
/// stage gains folded into the numerator (`a0 = 1`).
fn filter_sos() -> [[[f64; 6]; 3]; N_BANDS] {
    let mut sos = [[[0.0; 6]; 3]; N_BANDS];
    for band in 0..N_BANDS {
        for stage in 0..3 {
            let coefficient = &mut sos[band][stage];
            for (k, value) in coefficient.iter_mut().enumerate() {
                *value = FILTER_REFERENCE_COEFFS[stage][k] - FILTER_DELTA_COEFFS[band][stage][k];
            }
            let gain = FILTER_GAINS[band][stage];
            for value in &mut coefficient[..3] {
                *value *= gain;
            }
        }
    }
    sos
}

/// Digital-to-pascal scale for the standard-RMS calibration (digital RMS 1.0 = cal).
/// An uncalibrated run (`<= 0`) uses [`NOMINAL_FULL_SCALE_DB_SPL`] so it stays relative.
fn pressure_scale(calibration_db_spl: f32) -> f64 {
    let db = f64::from(if calibration_db_spl > 0.0 {
        calibration_db_spl
    } else {
        NOMINAL_FULL_SCALE_DB_SPL
    });
    P_REF * 10f64.powf(db / 20.0)
}

/// Band level in dB SPL from a mean squared pressure in Pa^2.
fn level_from_mean_square(mean_square_pa: f64) -> f64 {
    10.0 * ((mean_square_pa + TINY_VALUE) / I_REF).log10()
}

/// Band levels -> corrected core loudness (21 values).
fn core_loudness_from_levels(levels: &[f64; 28]) -> [f64; N_CORE] {
    let intensities = corrected_intensities(levels);
    let lcb = lcb_levels(&intensities);
    let mut core = core_loudness(levels, &lcb);
    correct_lowest_band(&mut core);
    core
}

/// Equal-loudness-contour correction of the lowest 11 bands (Table A.3).
fn corrected_intensities(levels: &[f64; 28]) -> [f64; N_LCB_BANDS] {
    let mut idx = [0usize; N_LCB_BANDS];
    for rng in 0..RAP_RANGES.len() - 1 {
        for band in 0..N_LCB_BANDS {
            let limit = RAP_RANGES[rng] - DLL_WEIGHTS[rng][band];
            if idx[band] == rng && levels[band] > limit {
                idx[band] = rng + 1;
            }
        }
    }
    let mut intensities = [0.0; N_LCB_BANDS];
    for band in 0..N_LCB_BANDS {
        let reduction = DLL_WEIGHTS[idx[band]][band];
        intensities[band] = 10f64.powf((levels[band] + reduction) / 10.0);
    }
    intensities
}

/// Critical-band levels of the first three critical bands (clause 5.4).
fn lcb_levels(intensities: &[f64; N_LCB_BANDS]) -> [f64; 3] {
    let sums = [
        intensities[0..6].iter().sum::<f64>(),
        intensities[6..9].iter().sum::<f64>(),
        intensities[9..11].iter().sum::<f64>(),
    ];
    sums.map(|sum| if sum > 0.0 { 10.0 * sum.log10() } else { sum })
}

/// Core loudness of the 20 critical bands (clause 5.4, free field).
fn core_loudness(levels: &[f64; 28], lcb: &[f64; 3]) -> [f64; N_CORE] {
    let mut le = [0.0f64; 20];
    le[..3].copy_from_slice(lcb);
    le[3..].copy_from_slice(&levels[N_LCB_BANDS..]);
    let s = 0.25;
    let mut core = [0.0f64; N_CORE];
    for band in 0..20 {
        let level = le[band] - A0_TRANSMISSION[band];
        let ltq = LTQ_THRESHOLD[band];
        let audible = level > ltq;
        let level = level - DCB_ADAPTATION[band];
        let mp1 = 0.0635 * 10f64.powf(0.025 * ltq);
        let mp2 = (1.0 - s + s * 10f64.powf(0.1 * (level - ltq))).powf(0.25) - 1.0;
        core[band] = if audible { (mp1 * mp2).max(0.0) } else { 0.0 };
    }
    core
}

/// Threshold-in-quiet correction within the lowest critical band (clause 5.4).
fn correct_lowest_band(core: &mut [f64; N_CORE]) {
    let factor = 0.4 + 0.32 * core[0].powf(0.2);
    if factor < 1.0 {
        core[0] *= factor;
    }
}

/// Specific-loudness range index of a core loudness value (Table A.9).
fn rns_index_of(core_l: f64) -> usize {
    let mut idx_rns = 0usize;
    while idx_rns < N_RNS && RNS_RANGES[idx_rns] >= core_l {
        idx_rns += 1;
    }
    idx_rns
}

/// Advance to the specific-loudness range of the segment end `n2`.
fn next_rns_index(mut idx_rns: usize, n2: f64) -> usize {
    while idx_rns < N_RNS - 1 && n2 <= RNS_RANGES[idx_rns] {
        idx_rns += 1;
    }
    idx_rns.min(N_RNS - 1)
}

/// The sampling state carried across segments of one critical band.
struct SampleState {
    z: f64,
    idx_ns: usize,
}

/// Extend the masking slope of the previous band by one segment up to `core_l`, a range
/// limit RNS or the band edge `zup`. Returns `(n2, z2, area, next_band)`.
#[allow(clippy::too_many_arguments)]
fn masked_segment(
    ns: &mut [f64],
    state: &mut SampleState,
    n1: f64,
    z1: f64,
    core_l: f64,
    zup: f64,
    usl: f64,
    idx_rns: usize,
) -> (f64, f64, f64, bool) {
    let mut n2 = RNS_RANGES[idx_rns.min(N_RNS - 1)].max(core_l);
    let mut dz = (n1 - n2) / usl;
    let mut z2 = z1 + dz;
    let mut next_band = false;
    if z2 > zup {
        next_band = true;
        z2 = zup;
        dz = z2 - z1;
        n2 = n1 - dz * usl;
    }
    let area = dz * (n1 + n2) / 2.0;
    let mut zk = state.z;
    while zk <= z2 {
        if state.idx_ns < ns.len() {
            ns[state.idx_ns] = n1 - (zk - z1) * usl;
        }
        state.idx_ns += 1;
        zk += 0.1;
    }
    state.z = zk;
    (n2, z2, area, next_band)
}

/// Take the unmasked core loudness flat up to the band edge `zup`. Returns `(n2, z2, area)`.
fn flat_segment(
    ns: &mut [f64],
    state: &mut SampleState,
    z1: f64,
    core_l: f64,
    zup: f64,
) -> (f64, f64, f64) {
    let z2 = zup;
    let n2 = core_l;
    let area = n2 * (z2 - z1);
    let mut zk = state.z;
    while zk <= z2 {
        if state.idx_ns < ns.len() {
            ns[state.idx_ns] = n2;
        }
        state.idx_ns += 1;
        zk += 0.1;
    }
    state.z = zk;
    (n2, z2, area)
}

/// Specific loudness pattern with upper slopes and total loudness for one time step.
fn calc_slopes(core: &[f64; N_CORE]) -> (f64, Vec<f64>) {
    let mut ns = vec![0.0f64; N_BARK];
    let mut state = SampleState { z: 0.1, idx_ns: 0 };
    let mut total = 0.0f64;
    let mut n1 = 0.0f64;
    let mut z1 = 0.0f64;
    let mut idx_rns = 0usize;

    for idx_cl in 0..N_CORE {
        let core_l = core[idx_cl];
        let zup = ZUP_BARK_LIMITS[idx_cl] + 0.0001;
        let idx_cbn = idx_cl.saturating_sub(1).min(N_CBR - 1);
        loop {
            let (n2, z2, area, next_band) = if n1 > core_l {
                let usl = USL_SLOPES[idx_rns.min(N_RNS - 1)][idx_cbn];
                masked_segment(&mut ns, &mut state, n1, z1, core_l, zup, usl, idx_rns)
            } else {
                if n1 < core_l {
                    idx_rns = rns_index_of(core_l);
                }
                let (n2, z2, area) = flat_segment(&mut ns, &mut state, z1, core_l, zup);
                (n2, z2, area, true)
            };
            total += area;
            idx_rns = next_rns_index(idx_rns, n2);
            z1 = z2;
            n1 = n2;
            if next_band {
                break;
            }
        }
        total = total.max(0.0);
    }
    (total, ns)
}

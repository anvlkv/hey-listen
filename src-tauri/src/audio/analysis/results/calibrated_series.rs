//! A scalar-per-frame series whose values depend on the loudness calibration (M28).
//!
//! `times` / `values` deliberately mirror [`super::SeriesResult`], so the existing
//! `SeriesView` renders it unchanged; the extra fields record the calibration the
//! values were computed under. The first user is `sharpness`; the perceptual tools that
//! follow (M29–M31) reuse it.

use serde::{Deserialize, Serialize};

use super::{Contribution, RateContribution, SeriesGate};

/// One calibrated value per analysis frame, plotted against time. A frame with no
/// measurable value is a gap (`None`).
#[derive(Debug, Clone, Serialize, Deserialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct CalibratedSeriesResult {
    pub sample_rate: u32,
    pub hop_size: usize,
    /// Source seconds where the window starts (`times[0]` is at or after this).
    pub window_start: f64,
    /// Frame times in **source seconds**.
    pub times: Vec<f32>,
    /// The measured value per frame (acum for `sharpness`); gaps are `None`.
    pub values: Vec<Option<f32>>,
    pub min_value: f32,
    pub max_value: f32,
    /// Whether a positive calibration was supplied, so the values are absolute.
    pub calibrated: bool,
    /// The RMS dB SPL of digital full scale the run assumed (a full-scale sine reads
    /// 3.01 dB below it; `0` = uncalibrated).
    pub calibration_db_spl: f32,
    /// The window gate this track ran with (M21.B); absent when gating is off.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub gate: Option<SeriesGate>,
    /// The per-band decomposition behind `values` (M36 drill-down), when the tool has
    /// one. Absent for a stored result written before the field existed.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub contribution: Option<Contribution>,
    /// The per-frame band × modulation-rate matrix (M36), when the tool measures a rate
    /// spectrum — currently `roughness` and `fluctuationStrength`. Absent for a stored
    /// result written before the field existed, and for every other tool.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub rate_contribution: Option<RateContribution>,
}

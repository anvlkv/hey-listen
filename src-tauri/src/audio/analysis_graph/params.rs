//! Per-node parameter metadata for analysis graphs (M48.B).
//!
//! A node's params are its keyed, mixed-type knobs: the optional analysis window,
//! the shared analysis params, the per-tool engine options (reused from the analyzer
//! catalog's option metadata) and the result shaping that bounds what a downstream
//! node sees. Nothing here restates an option key or range — those stay owned by
//! [`crate::audio::analyzers::options_for`].

use serde::Serialize;
use serde_json::{json, Value};
use strum::VariantNames;

use crate::audio::analysis::PointSelection;

use crate::audio::analysis::WindowKind;
use crate::audio::analyzers::{option_step, option_unit, options_for, AnalyzerId};

/// The two `run_analysis` axis spellings (see `audio::analysis::Axis`).
const AXIS_CHOICES: &[&str] = &["array", "compact"];

/// The JSON value kind of a param. Explicit for a `null` default, which alone cannot
/// tell a nullable number (a window bound) from a nullable string (a field name).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export, rename_all = "camelCase")]
pub enum ParamKind {
    Number,
    Boolean,
    String,
    NullableNumber,
    NullableString,
}

/// One keyed parameter of an analyzer node kind.
///
/// Unlike the audio graph's [`NodeParam`](crate::audio::graph::NodeParam) (a single
/// `f32` default), `default` is a JSON value: numbers, booleans, the `windowFn` /
/// `axis` enum strings, and an int-or-null `channel` / window bound all occur — which
/// is why this is a sibling type rather than a widening of `NodeParam`.
#[derive(Debug, Clone, Serialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AnalysisParamDef {
    pub key: &'static str,
    pub label: &'static str,
    pub default: Value,
    /// The value shape (derived from `default`; overridden for a nullable string).
    pub kind: ParamKind,
    pub min: Option<f64>,
    pub max: Option<f64>,
    pub step: Option<f64>,
    pub unit: Option<&'static str>,
    /// The allowed string values when the param is an enum (`windowFn`, `axis`).
    pub choices: Option<&'static [&'static str]>,
    pub help: &'static str,
}

impl AnalysisParamDef {
    fn range(self, min: f64, max: Option<f64>, step: f64, unit: Option<&'static str>) -> Self {
        Self {
            min: Some(min),
            max,
            step: Some(step),
            unit,
            ..self
        }
    }

    fn with_choices(self, choices: &'static [&'static str]) -> Self {
        Self {
            choices: Some(choices),
            ..self
        }
    }

    fn nullable_string(self) -> Self {
        Self {
            kind: ParamKind::NullableString,
            ..self
        }
    }
}

fn param(
    key: &'static str,
    label: &'static str,
    default: Value,
    help: &'static str,
) -> AnalysisParamDef {
    let kind = match &default {
        Value::Null => ParamKind::NullableNumber,
        Value::Bool(_) => ParamKind::Boolean,
        Value::String(_) => ParamKind::String,
        _ => ParamKind::Number,
    };
    AnalysisParamDef {
        key,
        label,
        default,
        kind,
        min: None,
        max: None,
        step: None,
        unit: None,
        choices: None,
        help,
    }
}

fn optional_seconds(
    key: &'static str,
    label: &'static str,
    help: &'static str,
) -> AnalysisParamDef {
    param(key, label, Value::Null, help).range(0.0, None, 0.01, Some("s"))
}

fn window_params() -> Vec<AnalysisParamDef> {
    vec![
        optional_seconds(
            "start",
            "Start",
            "Optional analysis window start in source seconds; null uses the current window.",
        ),
        optional_seconds(
            "end",
            "End",
            "Optional analysis window end in source seconds; null uses the current window.",
        ),
    ]
}

/// The shared analysis params (mirrors `SharedParams` / `resetAnalysisParams` in the
/// frontend). An analyzer node carries the same knobs `run_analysis` accepts; the MCP
/// catalog's `set_shared_params` schema is generated from this same table.
pub(crate) fn shared_params() -> Vec<AnalysisParamDef> {
    let window_default: &'static str = WindowKind::default().into();
    vec![
        param(
            "fftSize",
            "FFT size",
            json!(2048),
            "FFT window size in samples.",
        )
        .range(64.0, Some(32_768.0), 1.0, Some("samples")),
        param(
            "hop",
            "Hop",
            json!(0.25),
            "Hop as a fraction of `fftSize` (0.25 = 75% overlap).",
        )
        .range(0.01, Some(1.0), 0.01, None),
        param(
            "randomizedOverlap",
            "Randomize overlap",
            json!(false),
            "Randomize the STFT frame overlap.",
        ),
        param(
            "windowFn",
            "Window",
            json!(window_default),
            "STFT window function.",
        )
        .with_choices(WindowKind::VARIANTS),
        param(
            "channel",
            "Channel",
            Value::Null,
            "0-based channel index, or null to downmix all channels.",
        )
        .range(0.0, None, 1.0, None),
        param(
            "resampleTo",
            "Resample to",
            Value::Null,
            "Optional analysis sample rate; null keeps the source rate.",
        )
        .range(1.0, Some(384_000.0), 1.0, Some("Hz")),
        param(
            "freqMinHz",
            "Min frequency",
            json!(0.0),
            "Low band limit for spectral tools in Hz; 0 is open.",
        )
        .range(0.0, None, 1.0, Some("Hz")),
        param(
            "freqMaxHz",
            "Max frequency",
            json!(0.0),
            "High band limit for spectral tools in Hz; 0 is Nyquist.",
        )
        .range(0.0, None, 1.0, Some("Hz")),
    ]
}

/// How much the node returns to its consumers (the same shaping `run_analysis` takes).
/// `display` / `transient` do not exist on a node.
fn shaping_params() -> Vec<AnalysisParamDef> {
    vec![
        param(
            "summaryOnly",
            "Summary only",
            json!(false),
            "Return only the summary, with no result data (mutually exclusive with `includeData`).",
        ),
        param(
            "includeData",
            "Include data",
            json!(false),
            "Return the raw result arrays instead of the compact preview (mutually exclusive with `summaryOnly`).",
        ),
        param(
            "maxPoints",
            "Max points",
            Value::Null,
            "With `includeData`, thin series/matrix arrays to at most this many points; null keeps them all.",
        )
        .range(2.0, None, 1.0, None),
        param(
            "maxPointsMode",
            "Max points mode",
            json!("poi"),
            "How `maxPoints` picks kept points: `poi` (default) keeps peaks, valleys and the richest frames plus coverage; `uniform` keeps evenly spaced points.",
        )
        .with_choices(PointSelection::VARIANTS),
        param(
            "axis",
            "Axis",
            json!("array"),
            "How a full result spells a uniform time axis: `array` (every time) or `compact` (`{ start, hop, length, end }`).",
        )
        .with_choices(AXIS_CHOICES),
    ]
}

fn option_params(id: AnalyzerId) -> Vec<AnalysisParamDef> {
    options_for(id)
        .iter()
        .map(|option| {
            param(option.key, option.label, json!(option.default), option.help).range(
                option.min,
                Some(option.max),
                option_step(option.key),
                option_unit(option.key),
            )
        })
        .collect()
}

/// Every param of an analyzer node, in catalog order: the optional window, the
/// shared params, the tool's own options (from [`options_for`]) and the result shaping.
pub(super) fn params_for(id: AnalyzerId) -> Vec<AnalysisParamDef> {
    let mut params = window_params();
    params.extend(shared_params());
    params.extend(option_params(id));
    params.extend(shaping_params());
    params
}

/// The axis-mapping params of a visualizer sink: optional field names binding the
/// incoming result to `x` / `y` / color; `null` keeps the renderer's convention.
pub(super) fn visualizer_params() -> Vec<AnalysisParamDef> {
    vec![
        param(
            "xField",
            "X field",
            Value::Null,
            "Result field bound to the x axis; null uses the renderer's convention.",
        )
        .nullable_string(),
        param(
            "yField",
            "Y field",
            Value::Null,
            "Result field bound to the y axis; null uses the renderer's convention.",
        )
        .nullable_string(),
        param(
            "colorField",
            "Color field",
            Value::Null,
            "Result field bound to color/level; null uses the renderer's convention.",
        )
        .nullable_string(),
        param(
            "label",
            "Name",
            Value::Null,
            "Optional display name for this result in the results list and its chart tab.",
        )
        .nullable_string(),
    ]
}

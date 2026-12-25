//! Shared analysis setup resolution: shared params, per-tool options, analysis
//! windows, and result shaping.
//!
//! One implementation serves both the headless MCP dispatcher and the analysis-graph
//! runner, so a `run_analysis` request and an analyzer node resolve the same
//! `SharedParams` / `ToolOptions` / window / shaping from the same definitions.

use std::collections::HashMap;

use serde_json::{Map, Value};

use crate::audio::analyzers::{nearest, AnalyzerId};

use super::{
    canonical_option_key, Axis, PointSelection, Shape, SharedParams, ToolOptions, WindowKind,
    DEFAULT_PREVIEW_RECORDS, MAX_PREVIEW_RECORDS,
};

/// The default shared params, matching the frontend's initial store values
/// (`src/state/analysis.ts`): 2048-point Hann, 75% overlap, no resample, full band.
pub(crate) fn default_params() -> SharedParams {
    SharedParams {
        fft_size: 2048,
        hop: 0.25,
        randomized_overlap: false,
        window_fn: WindowKind::Hann,
        channel: None,
        resample_to: None,
        freq_min_hz: 0.0,
        freq_max_hz: 0.0,
    }
}

/// Merge a partial shared-params patch (camelCase keys), matching the frontend.
///
/// Every known key is **type-checked** and range-checked against the engine's own clamps
/// before it is stored: a wrong-typed or out-of-range value is an error, never silently
/// ignored while the call reports success (audit P2 #10).
pub(crate) fn merge_params(params: &mut SharedParams, value: &Value) -> Result<(), String> {
    let Some(map) = value.as_object() else {
        return Err("`params` must be an object".to_string());
    };
    for (key, value) in map {
        if !apply_shared_param(params, key, value)? {
            return Err(format!("unknown shared param: {key}"));
        }
    }
    Ok(())
}

/// Apply the shared-analysis keys present in `map`; keys belonging to another group
/// (window bounds, tool options, shaping) are ignored for that group's own resolver.
pub(crate) fn apply_shared_params(
    params: &mut SharedParams,
    map: &Map<String, Value>,
) -> Result<(), String> {
    for (key, value) in map {
        apply_shared_param(params, key, value)?;
    }
    Ok(())
}

/// Apply one shared-analysis key; `Ok(false)` when `key` is not a shared param.
fn apply_shared_param(params: &mut SharedParams, key: &str, value: &Value) -> Result<bool, String> {
    match key {
        "fftSize" => {
            let size = number_in(value, key, 64.0, 32_768.0)?;
            params.fft_size = size as usize;
        }
        "hop" => params.hop = number_in(value, key, 0.01, 1.0)?,
        "randomizedOverlap" => {
            params.randomized_overlap = value
                .as_bool()
                .ok_or_else(|| "`randomizedOverlap` must be a boolean".to_string())?;
        }
        "windowFn" => {
            params.window_fn = serde_json::from_value(value.clone())
                .map_err(|err| format!("invalid `windowFn`: {err}"))?;
        }
        "channel" => {
            params.channel = match value {
                Value::Null => None,
                other => Some(number_in(other, key, 0.0, 65_535.0)? as usize),
            };
        }
        "resampleTo" => {
            params.resample_to = match value {
                Value::Null => None,
                other => Some(number_in(other, key, 1.0, 768_000.0)? as u32),
            };
        }
        "freqMinHz" => params.freq_min_hz = number_in(value, key, 0.0, 768_000.0)?,
        "freqMaxHz" => params.freq_max_hz = number_in(value, key, 0.0, 768_000.0)?,
        _ => return Ok(false),
    }
    Ok(true)
}

/// Read a required finite number for `key`, inside `[min, max]`.
pub(crate) fn number_in(value: &Value, key: &str, min: f64, max: f64) -> Result<f64, String> {
    let number = value
        .as_f64()
        .filter(|number| number.is_finite())
        .ok_or_else(|| format!("`{key}` must be a finite number"))?;
    if number < min || number > max {
        return Err(format!(
            "`{key}` must be between {min} and {max} (got {number})"
        ));
    }
    Ok(number)
}

/// Merge per-tool option overrides into `entry`, **validating** them against the tool's
/// catalog first (key applicability + declared range).
///
/// Keys are canonical camelCase with snake_case aliases accepted; a value must be a
/// number. Used by every override surface (`set_tool_options`, `run_analysis`'s
/// `options`, the CLI's `-o`), so none of them can accept an option that does not belong
/// to the tool or a value outside its range (audit P2 #10).
pub(crate) fn merge_options(
    entry: &mut ToolOptions,
    tool: AnalyzerId,
    options: &Map<String, Value>,
) -> Result<(), String> {
    apply_options(entry, tool, options, true)
}

/// Apply options from a **saved project** without the catalog check: they were clamped
/// by the stores that wrote them, and an old file must still open.
pub(crate) fn restore_options(
    entry: &mut ToolOptions,
    tool: AnalyzerId,
    options: &Map<String, Value>,
) -> Result<(), String> {
    apply_options(entry, tool, options, false)
}

fn apply_options(
    entry: &mut ToolOptions,
    tool: AnalyzerId,
    options: &Map<String, Value>,
    validate: bool,
) -> Result<(), String> {
    for (key, value) in options {
        let canonical = canonical_option_key(key).ok_or_else(|| unknown_option(tool, key))?;
        let number = value
            .as_f64()
            .ok_or_else(|| format!("option {canonical} for {tool} must be a number"))?;
        if validate {
            crate::audio::analyzers::check_option(tool, canonical, number)?;
        }
        match canonical {
            "nMels" => entry.n_mels = Some(number as usize),
            "nMfcc" => entry.n_mfcc = Some(number as usize),
            "nBands" => entry.n_bands = Some(number as usize),
            "rolloffPercent" => entry.rolloff_percent = Some(number as f32),
            "yinThreshold" => entry.yin_threshold = Some(number as f32),
            "minF0Hz" => entry.min_f0_hz = Some(number as f32),
            "maxF0Hz" => entry.max_f0_hz = Some(number as f32),
            "barLength" => entry.bar_length = Some(number as usize),
            "windowMs" => entry.window_ms = Some(number as u32),
            "fMinHz" => entry.f_min_hz = Some(number as f32),
            "fMaxHz" => entry.f_max_hz = Some(number as f32),
            "frameMs" => entry.frame_ms = Some(number as f32),
            "hopMs" => entry.hop_ms = Some(number as f32),
            "gateDb" => entry.gate_db = Some(number as f32),
            "gateFloorDb" => entry.gate_floor_db = Some(number as f32),
            "hysteresisDb" => entry.hysteresis_db = Some(number as f32),
            "minNoteMs" => entry.min_note_ms = Some(number as f32),
            "minGapMs" => entry.min_gap_ms = Some(number as f32),
            "syllableGapMs" => entry.syllable_gap_ms = Some(number as f32),
            "envelopePoints" => entry.envelope_points = Some(number as usize),
            "pitchFrameMs" => entry.pitch_frame_ms = Some(number as f32),
            "pitchHopMs" => entry.pitch_hop_ms = Some(number as f32),
            "modMinHz" => entry.mod_min_hz = Some(number as f32),
            "modMaxHz" => entry.mod_max_hz = Some(number as f32),
            "detrend" => entry.detrend = Some(number.max(0.0) as usize),
            "minVoicedSecs" => entry.min_voiced_secs = Some(number as f32),
            "topPeaks" => entry.top_peaks = Some(number.max(0.0) as usize),
            "scale" => entry.scale = Some(number.max(0.0) as usize),
            "loudnessModel" => entry.loudness_model = Some(number.max(0.0) as usize),
            "calibrationDbSpl" => entry.calibration_db_spl = Some(number as f32),
            "perNote" => entry.per_note = Some(number as f32),
            other => return Err(unknown_option(tool, other)),
        }
    }
    Ok(())
}

/// The error for an option key the tool does not declare, naming the nearest declared
/// key when the input is a near miss of one.
fn unknown_option(tool: AnalyzerId, key: &str) -> String {
    let declared = crate::audio::analyzers::option_defaults(tool);
    crate::audio::analyzers::hint(
        format!("unknown option for {tool}: {key}"),
        nearest(key, declared.keys().map(String::as_str)),
    )
}

/// A tool's catalog defaults as a concrete [`ToolOptions`], with any stored overrides
/// applied on top. This is the struct the engine reads, so the reported and computed
/// values cannot drift apart.
pub(crate) fn resolved_options(
    tool: AnalyzerId,
    stored: Option<&ToolOptions>,
) -> Result<ToolOptions, String> {
    let defaults = crate::audio::analyzers::effective_options(tool, stored);
    let mut options = ToolOptions::default();
    apply_options(&mut options, tool, &defaults, false)?;
    Ok(options)
}

/// Clamp a span to the source and order it (matching the GUI's `clampSet`).
pub(crate) fn clamp_span(start: f64, end: f64, duration: f64) -> (f64, f64) {
    let mut a = start;
    let mut b = end;
    if duration > 0.0 {
        a = a.clamp(0.0, duration);
        b = b.clamp(0.0, duration);
    }
    if a > b {
        std::mem::swap(&mut a, &mut b);
    }
    (a, b)
}

/// The effective analysis window (clamped to the source), plus whether the call named
/// an explicit `start`/`end` (which persists unless the call is transient).
pub(crate) fn effective_window(
    stored: (f64, f64),
    args: &Value,
    duration: f64,
) -> ((f64, f64), bool) {
    let explicit = args.get("start").is_some() || args.get("end").is_some();
    let start = args
        .get("start")
        .and_then(Value::as_f64)
        .unwrap_or(stored.0);
    let end = args.get("end").and_then(Value::as_f64).unwrap_or(stored.1);
    (clamp_span(start, end, duration), explicit)
}

/// How a call wants its result shaped: the shape itself, the point cap, the time-axis
/// spelling, and — for a compact result — how many records each event/note/object list
/// preview keeps.
#[derive(Debug)]
pub(crate) struct OutputMode {
    pub shape: Shape,
    pub max_points: Option<usize>,
    pub point_selection: PointSelection,
    pub axis: Axis,
    pub preview_records: usize,
}

/// The requested result shape, its point cap, the axis spelling, and the preview length.
pub(crate) fn output_mode(args: &Value) -> Result<OutputMode, String> {
    let summary_only = args
        .get("summaryOnly")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    let include_data = args
        .get("includeData")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    if summary_only && include_data {
        return Err("`summaryOnly` and `includeData` are mutually exclusive".to_string());
    }
    let shape = if summary_only {
        Shape::Summary
    } else if include_data {
        Shape::Full
    } else {
        Shape::Compact
    };
    // A point cap only shapes returned arrays, so it is meaningless — and was silently
    // dropped — unless the caller asked for them. A rejected value is never a no-op.
    let max_points = match args.get("maxPoints").filter(|value| !value.is_null()) {
        Some(value) if include_data => {
            let points = value
                .as_u64()
                .filter(|points| *points > 0)
                .ok_or("`maxPoints` must be a positive integer")?;
            Some(points as usize)
        }
        Some(_) => return Err("`maxPoints` requires `includeData: true`".to_string()),
        None => None,
    };
    // The selection strategy only matters when a point cap is actually thinning. A node
    // carries its catalog defaults, so the default mode beside a null `maxPoints` is a
    // harmless no-op; only a non-default mode asks for a cap that is not set.
    let point_selection = match args.get("maxPointsMode").filter(|value| !value.is_null()) {
        Some(value) => {
            let text = value.as_str().ok_or("`maxPointsMode` must be a string")?;
            let selection = text.parse::<PointSelection>().map_err(|_| {
                format!(
                    "unknown `maxPointsMode`: {text} (expected one of {})",
                    <PointSelection as strum::VariantNames>::VARIANTS.join(", ")
                )
            })?;
            if max_points.is_none() && selection != PointSelection::default() {
                return Err("`maxPointsMode` requires `maxPoints`".to_string());
            }
            selection
        }
        None => PointSelection::default(),
    };
    // The preview length bounds the compact object lists only, so it is meaningless in
    // the two modes that carry no compact result — rejected rather than silently dropped.
    let preview_records = match args.get("previewRecords").filter(|value| !value.is_null()) {
        Some(_) if shape != Shape::Compact => {
            return Err(
                "`previewRecords` requires the compact result — omit `includeData` and \
                 `summaryOnly`"
                    .to_string(),
            )
        }
        Some(value) => value
            .as_u64()
            .filter(|records| (1..=MAX_PREVIEW_RECORDS as u64).contains(records))
            .ok_or_else(|| {
                format!("`previewRecords` must be an integer between 1 and {MAX_PREVIEW_RECORDS}")
            })? as usize,
        None => DEFAULT_PREVIEW_RECORDS,
    };
    // Full results can spell uniform time axes compactly; the default keeps arrays.
    let axis = match args.get("axis").and_then(Value::as_str) {
        Some("compact") => Axis::Compact,
        _ => Axis::Array,
    };
    Ok(OutputMode {
        shape,
        max_points,
        point_selection,
        axis,
        preview_records,
    })
}

/// The project's timeline window from its shared UI state, falling back to the whole
/// source (`duration`) when no window has been pushed.
pub(crate) fn ui_window(ui: &HashMap<String, Value>, duration: f64) -> (f64, f64) {
    let timeline = ui.get("timeline");
    let start = timeline
        .and_then(|value| value.get("windowStart"))
        .and_then(Value::as_f64)
        .unwrap_or(0.0)
        .max(0.0);
    let end = timeline
        .and_then(|value| value.get("windowEnd"))
        .and_then(Value::as_f64)
        .filter(|end| *end > start)
        .unwrap_or(duration)
        .max(start);
    (start, end)
}

//! The `run_analysis` response envelope.
//!
//! One shape for a computed result — the summary, the shaped payload, and the effective
//! window / params / options the call ran with — shared by the single-run path
//! (`session.rs`) and the parallel `channels` sweep (`channels.rs`), so the two cannot
//! drift.

use serde_json::{json, Value};

use crate::audio::analysis::{self, AnalysisResult, SharedParams, ToolOptions};
use crate::audio::analyzers::{self, AnalyzerId};

use super::args::OutputMode;

/// Assemble the envelope for a computed `result`.
///
/// `start`/`end` are the window the run covered (source seconds); `params` and `options`
/// are the effective values it ran with. The result already carries its own `tool` tag,
/// so it is not repeated here.
pub(super) fn analysis_envelope(
    tool: AnalyzerId,
    start: f64,
    end: f64,
    params: &SharedParams,
    options: &ToolOptions,
    result: &AnalysisResult,
    output: &OutputMode,
) -> Value {
    // The summary is computed from the full result, before any shaping, so it is the
    // same in all three modes.
    let summary = analysis::summarize(result);
    let shaped = analysis::shape_result_with_selection(
        result,
        output.shape,
        output.max_points,
        output.axis,
        output.point_selection,
        output.preview_records,
    );

    // Echo the effective settings the call ran with. `display` is a UI-only concern (a
    // no-op headless).
    let mut envelope = json!({
        "window": { "start": start, "end": end },
        "params": serde_json::to_value(params).unwrap_or(Value::Null),
        "options": Value::Object(analyzers::effective_options(tool, Some(options))),
        "summary": summary,
    });
    // Response-only: `result.hopSize` stays the effective hop, so say which hop was
    // asked for when the engine widened it (see `analysis::widened_hop_from`).
    if let Some(requested) = analysis::widened_hop_from(result, options) {
        envelope["hopWidenedFromSamples"] = json!(requested);
    }
    if let Some(value) = shaped {
        envelope["result"] = value;
    }
    envelope
}

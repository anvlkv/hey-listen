//! Argument and shared-params helpers for the headless dispatch table.
//!
//! The shared-param / option / shaping / window resolution lives in
//! [`crate::audio::analysis::setup`] so the analysis-graph runner and this surface
//! resolve a node's setup identically; this module keeps the request-specific readers
//! (stored session patches, windows, ids) and re-exports the shared helpers the rest of
//! the dispatcher uses.

use std::collections::HashMap;

use serde_json::Value;

use crate::audio::analysis::setup::{number_in, resolved_options};
use crate::audio::analysis::{SharedParams, ToolOptions};
use crate::audio::analyzers::{unknown_analyzer, unknown_tool, AnalyzerId, ToolId};

pub(super) use crate::audio::analysis::setup::{
    clamp_span, default_params, effective_window, merge_options, merge_params, output_mode,
    restore_options, OutputMode,
};

/// Read a required analyzer id from a tool's arguments (parsed once, here).
///
/// An unknown id names the nearest declared one, so a typo is a one-token fix.
pub(super) fn analyzer(args: &Value, key: &str) -> Result<AnalyzerId, String> {
    let value = args
        .get(key)
        .and_then(Value::as_str)
        .ok_or_else(|| format!("`{key}` is required"))?;
    value.parse().map_err(|_| unknown_analyzer(value))
}

/// Read an optional `channels` sweep: two or more output channels to run the tool over.
///
/// A sweep exists because the analysis `channel` is a single shared setting: comparing a
/// filter graph's bands would otherwise be one call per band. It is always **transient**
/// (each entry would leave its own channel behind as the project's setting).
pub(super) fn channels(args: &Value) -> Result<Option<Vec<usize>>, String> {
    let Some(value) = args.get("channels") else {
        return Ok(None);
    };
    let list = value
        .as_array()
        .ok_or_else(|| "`channels` must be an array".to_string())?;
    if list.len() < 2 {
        return Err("`channels` needs at least two output channels".to_string());
    }
    let mut out = Vec::with_capacity(list.len());
    for entry in list {
        let channel = number_in(entry, "channels", 0.0, 15.0)?;
        if channel.fract() != 0.0 {
            return Err(format!(
                "`channels` entries must be whole output channels (got {channel})"
            ));
        }
        out.push(channel as usize);
    }
    Ok(Some(out))
}

/// Read a required Workbench tool id: an analyzer id, `filter`, or `synth`.
pub(super) fn tool_id(args: &Value) -> Result<ToolId, String> {
    let value = args
        .get("tool")
        .and_then(Value::as_str)
        .ok_or("`tool` is required")?;
    value.parse().map_err(|_| unknown_tool(value))
}

/// Read a required finite number from a tool's arguments.
pub(super) fn number(args: &Value, key: &str) -> Result<f64, String> {
    args.get(key)
        .and_then(Value::as_f64)
        .ok_or_else(|| format!("`{key}` must be a finite number"))
}

/// Whether a call's overrides apply to this call only (`transient`).
pub(super) fn transient(args: &Value) -> bool {
    args.get("transient")
        .and_then(Value::as_bool)
        .unwrap_or(false)
}

/// The effective shared params for a call: a `params` patch merges into a local copy
/// when the call is transient, otherwise it persists in `stored`.
pub(super) fn effective_params(
    stored: &mut SharedParams,
    args: &Value,
    transient: bool,
) -> Result<SharedParams, String> {
    let mut params = stored.clone();
    if let Some(patch) = args.get("params").filter(|value| !value.is_null()) {
        if transient {
            merge_params(&mut params, patch)?;
        } else {
            merge_params(stored, patch)?;
            params = stored.clone();
        }
    }
    Ok(params)
}

/// The effective per-tool options for a call, under the same persistence rule.
///
/// The result is **resolved** against the catalog defaults, so an option the caller
/// left unset carries the value the engine will actually use (a bare [`ToolOptions`]
/// would leave every field `None` and let the engine's own fallback decide silently).
pub(super) fn effective_options(
    stored: &mut HashMap<AnalyzerId, ToolOptions>,
    tool: AnalyzerId,
    args: &Value,
    transient: bool,
) -> Result<ToolOptions, String> {
    let mut options = resolved_options(tool, stored.get(&tool))?;
    if let Some(patch) = args.get("options").and_then(Value::as_object) {
        if transient {
            merge_options(&mut options, tool, patch)?;
        } else {
            let entry = stored.entry(tool).or_default();
            merge_options(entry, tool, patch)?;
            options = resolved_options(tool, Some(&*entry))?;
        }
    }
    Ok(options)
}

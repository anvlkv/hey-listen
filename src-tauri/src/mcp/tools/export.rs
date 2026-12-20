//! Exports (M12): save an analyzer's data (JSON / CSV) or its chart (PNG), or every
//! open analysis at once. The data exports are headless-capable; the chart image needs
//! the rendered canvas.

use serde_json::{json, Value};
use strum::VariantNames;

use super::id::McpTool;
use super::schema::{analyzer_id, export_formats, tool, ToolClass};
use crate::audio::export::{AudioExportChannels, AudioExportDepth, AudioExportFormat};

/// The export tools.
pub(super) fn tools() -> Vec<Value> {
    vec![
        tool(
            McpTool::ExportAnalysis,
            "Export analysis data",
            ToolClass::SAVE,
            "Save one analyzer's result over the current window as a self-describing \
             **JSON provenance envelope** or a **wide-matrix CSV**. Returns the serialized \
             `text` (and `sidecar` for CSV) whether or not `path` is given, so a headless \
             caller can read the data without writing a file. CSV sidecar metadata is \
             written as `<name>.meta.json` unless `includeSidecar: false`.",
            json!({
                "type": "object",
                "properties": {
                    "tool": analyzer_id("An analyzer id from list_analyzers."),
                    "format": { "type": "string", "enum": export_formats(), "description": "Data format (default `json`)." },
                    "path": { "type": "string", "description": "Destination file. Omit (headless) to only render the text; the app bridge requires it." },
                    "includeSidecar": { "type": "boolean", "description": "Write the CSV provenance sidecar (default true)." },
                    "start": { "type": "number", "description": "Window start (source seconds; defaults to the current window)." },
                    "end": { "type": "number", "description": "Window end (source seconds; defaults to the current window)." },
                },
                "required": ["tool"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::ExportChart,
            "Export analysis chart",
            ToolClass::SAVE,
            "Save an analyzer tab's chart as a PNG, exactly as rendered (theme and zoom \
             included). Requires the app — a headless host has no canvas.",
            json!({
                "type": "object",
                "properties": {
                    "tool": analyzer_id("An analyzer id whose tab is open."),
                    "path": { "type": "string", "description": "Destination .png file (required — the bridge never opens a save dialog)." },
                },
                "required": ["tool", "path"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::ExportAll,
            "Export all open analyses",
            ToolClass::SAVE,
            "Write every open analyzer tab (or, headless, an explicit `tools` list) to a \
             folder, one JSON and/or CSV file per tool. A CSV also writes its provenance \
             sidecar. The image export is per-tab (`export_chart`).",
            json!({
                "type": "object",
                "properties": {
                    "dir": { "type": "string", "description": "Destination folder (created when missing)." },
                    "formats": {
                        "type": "array",
                        "items": { "type": "string", "enum": export_formats() },
                        "description": "Formats to write (default both).",
                    },
                    "tools": {
                        "type": "array",
                        "items": analyzer_id("An analyzer id to export."),
                        "description": "Headless only: the analyzer ids to export (there are no open tabs).",
                    },
                },
                "required": ["dir"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::ExportAudio,
            "Export audio",
            ToolClass::SAVE,
            "Write the analysis window of the source to a lossless WAV / FLAC / AIFF file, \
             optionally through the filter graph. Works **headless** (and through the bridge): \
             it reads the session's source, so open a file or render a synth first. \
             `start`/`end` default to the current window. With `applyFilter: true`, an \
             explicit `filter` (a composed `GraphSpec`) wins; otherwise the session's active \
             filter graph is used. Integer depths report `clipping` when samples exceed full \
             scale; FLAC and AIFF write `i16` / `i24` only. Missing parent folders are created.",
            json!({
                "type": "object",
                "properties": {
                    "path": { "type": "string", "description": "Absolute destination file (parent folders are created)." },
                    "start": { "type": "number", "description": "Window start in source seconds (defaults to the analysis window)." },
                    "end": { "type": "number", "description": "Window end in source seconds (defaults to the analysis window)." },
                    "format": { "type": "string", "enum": AudioExportFormat::VARIANTS, "description": "Container (default `wav`)." },
                    "depth": { "type": "string", "enum": AudioExportDepth::VARIANTS, "description": "Sample depth (default `f32`); FLAC / AIFF accept `i16` or `i24` only." },
                    "channels": { "type": "string", "enum": AudioExportChannels::VARIANTS, "description": "Channel shaping (default `all`)." },
                    "channel": { "type": "integer", "minimum": 0, "description": "0-based lane for `channels: single`; ignored otherwise." },
                    "applyFilter": { "type": "boolean", "description": "Apply the filter graph (default false). Uses `filter` when given, else the installed filter graph." },
                    "filter": { "type": "object", "description": "The composed filter `GraphSpec` to apply; defaults to the installed filter graph when `applyFilter` is true." },
                },
                "required": ["path"],
                "additionalProperties": false,
            }),
        ),
    ]
}

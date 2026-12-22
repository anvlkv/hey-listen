//! Source + analysis control: load/clear the source, run analyzers, and edit the
//! analysis window, timeline view, shared params, and per-tool options.

use serde_json::{json, Value};

use super::id::McpTool;
use super::schema::{
    analyzer_id, options_schema, shared_params_schema, storage_modes, tool, ToolClass,
};
use crate::audio::analysis::MAX_PREVIEW_RECORDS;

/// The source and analysis-control tools.
pub(super) fn tools() -> Vec<Value> {
    vec![
        tool(
            McpTool::OpenAudioFile,
            "Open audio file",
            ToolClass::REPLACE,
            "Open an audio file as the project source (replaces the whole timeline). \
             Pass `replace: true` to skip the confirmation the UI would show. `storage` says \
             whether a later save embeds the audio (`embedded`, the default) or keeps the path \
             (`linked`).",
            json!({
                "type": "object",
                "properties": {
                    "path": { "type": "string", "description": "Absolute path to an audio file." },
                    "replace": { "type": "boolean", "description": "Replace the current source without prompting." },
                    "storage": {
                        "type": "string",
                        "enum": storage_modes(),
                        "description": "How a later save persists this source (default: embedded).",
                    },
                },
                "required": ["path"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::CloseSource,
            "Close source",
            ToolClass::REPLACE,
            "Drop the current source (the timeline becomes empty).",
            json!({ "type": "object", "properties": {}, "additionalProperties": false }),
        ),
        tool(
            McpTool::RenderSynth,
            "Render synth",
            ToolClass::REPLACE,
            "Render the Synth graph to audio and adopt it as the source (**replaces** the \
             current source). Renders `seconds` (default 5) and returns the rendered \
             source's summary. Use short renders (5–10 s) to level-check a graph before a \
             full render; debug-build `fundsp` renders are slow. Pass `replace: true` to \
             skip the confirmation the UI would show. Send `graph` as a **DOT string** \
             (the canonical form; `get_graph` reads the current one back as DOT) or `graphFile` \
             for a `.dot` / `.gv` path; a legacy JSON `GraphSpec` is still accepted. In the \
             app, a supplied graph replaces the synth editor's graph first; headless without \
             one re-renders the last graph.",
            json!({
                "type": "object",
                "properties": {
                    "seconds": { "type": "number", "description": "Length to render (default 5)." },
                    "replace": { "type": "boolean" },
                    "graph": {
                        "type": ["string", "object"],
                        "description": "DOT text (canonical) or a legacy JSON `{ nodes, edges }` GraphSpec.",
                    },
                    "graphFile": {
                        "type": "string",
                        "description": "Path to a .dot / .gv (or legacy .json) synth graph.",
                    },
                },
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::RunAnalysis,
            "Run analysis",
            ToolClass::COMPUTE,
            "**Primary path for analysis**: pass `start`/`end`, `params` and `options` inline \
             instead of calling the stateful `set_*` verbs first. Run an analyzer over the analysis \
             window. The envelope always carries a \
             canonical `summary` (a `text` line plus labelled, unit-bearing items). The \
             result is **compact by default** — structured stats, dimensions, and bounded \
             previews rather than raw arrays (including `noteMetrics.bounds`, every detected \
             event span, so you do not need a full result to segment; `previewRecords` sets \
             how many records each event/note/object list keeps). `includeData: true` \
             returns the raw arrays (with `maxPoints` to thin them), and `summaryOnly: true` \
             returns just the summary. `maxPoints` only thins series/matrix families; it never \
             removes events from `noteMetrics`/`onsets` lists. By default thinning is smart \
             **POI** (global extremes, peaks, valleys, transitions and the richest/dullest \
             frames plus axis coverage); `maxPointsMode: \"uniform\"` keeps evenly spaced \
             points instead. `axis: \"compact\"` replaces a \
             `times` array with `{ start, hop, length, end }` (an overlap-add edge frame is \
             carried as `firstHop`/`lastHop`). By default the call also \
             opens (and focuses) the analyzer tab so the user's window follows; pass \
             `display: false` to compute without opening a tab. Optionally overrides the window \
             (`start`/`end`, source seconds), the shared params, or the tool's own options — \
             these are written back to the project unless `transient: true`. The gated series \
             tools accept `gateDb`/`gateFloorDb` (0 = off); `noteMetrics` accepts \
             `syllableGapMs`; pitch results carry `voicedFrames`/`f0Reliable` and modulation \
             carries `fmReliable`. The default `channel` is `null` = the **downmix** of all \
             channels, **not channel 0**; set `params.channel` to analyse one channel. \
             `channels: [0, 1, 2]` runs the tool once per output channel (in parallel) and \
             returns one envelope each under `channels` (the way to compare a filter graph's \
             bands in one call; a sweep is always transient). Long windows are costly: start \
             with `summaryOnly: true`, escalate to the compact result, then `includeData` + \
             `maxPoints` only when you need the arrays. Call `get_analyzer` \
             for the option keys, their ranges, the result family, and the summary keys.",
            json!({
                "type": "object",
                "properties": {
                    "tool": analyzer_id("An analyzer id from list_analyzers."),
                    "start": { "type": "number", "description": "Analysis window start (source seconds)." },
                    "end": { "type": "number", "description": "Analysis window end (source seconds)." },
                    "params": shared_params_schema("Partial shared params to apply first (written back unless `transient`). `channel` defaults to null = downmix, not channel 0."),
                    "options": options_schema("Per-tool option overrides (written back unless `transient`). Keys are canonical camelCase; snake_case aliases are accepted, and an unknown key fails. `get_analyzer` reports each tool's option metadata."),
                    "display": { "type": "boolean", "description": "Open/focus the analyzer tab (default true). Set false to compute without touching the Workbench." },
                    "transient": { "type": "boolean", "description": "Apply `start`/`end`/`params`/`options` to this call only, without writing them back to the project (default false)." },
                    "summaryOnly": { "type": "boolean", "description": "Return only the summary, without `result` (default false). Mutually exclusive with `includeData`." },
                    "includeData": { "type": "boolean", "description": "Return the full result arrays (default false, compacted). Mutually exclusive with `summaryOnly`." },
                    "maxPoints": { "type": "integer", "minimum": 2, "description": "With `includeData`, thin series/matrix arrays to at most this many points (keeping first/last). Event and note lists are never thinned; scalars are unchanged." },
                    "maxPointsMode": { "type": "string", "enum": ["poi", "uniform"], "description": "How `maxPoints` picks kept points (default `poi`): `poi` keeps global extremes, peaks, valleys, transitions and the richest/dullest frames plus axis coverage; `uniform` keeps evenly spaced points." },
                    "previewRecords": { "type": "integer", "minimum": 1, "maximum": MAX_PREVIEW_RECORDS, "description": "Records kept in each compact event/note/object list preview (default 5)." },
                    "axis": { "type": "string", "enum": ["array", "compact"], "description": "With `includeData`, `compact` turns a `times` array into `{ start, hop, length, end }` (`firstHop`/`lastHop` carry a differing edge frame; default `array`)." },
                    "channels": { "type": "array", "items": { "type": "integer", "minimum": 0, "maximum": 15 }, "minItems": 2, "maxItems": 16, "description": "Run the tool once per output channel (in parallel) and return one envelope each under `channels`, with `channel` on each entry. Overrides `params.channel` and is always transient (it never writes a channel back)." },
                },
                "required": ["tool"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::SetAnalysisWindow,
            "Set analysis window",
            ToolClass::SETTINGS,
            "Stateful verb — keep this analysis window for later calls. For one-shot work pass \
             `start`/`end` to `run_analysis` instead. Set the analysis window (the region every \
             analyzer runs over), in source seconds.",
            json!({
                "type": "object",
                "properties": {
                    "start": { "type": "number" },
                    "end": { "type": "number" },
                },
                "required": ["start", "end"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::SetView,
            "Set timeline view",
            ToolClass::SETTINGS,
            "Stateful verb — set the timeline's visible range (zoom/pan), in source seconds. \
             View-only: analysis is unaffected.",
            json!({
                "type": "object",
                "properties": {
                    "start": { "type": "number" },
                    "end": { "type": "number" },
                },
                "required": ["start", "end"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::SetSharedParams,
            "Set shared params",
            ToolClass::SETTINGS,
            "Stateful verb — keep these shared params for later calls. For a one-shot override \
             pass `params` to `run_analysis` instead. Update the shared analysis params \
             (fftSize, hop, randomizedOverlap, windowFn, channel, resampleTo, freqMinHz, \
             freqMaxHz). Only the supplied keys change. \
             `channel` defaults to null = the **downmix** of all channels, **not channel 0**. \
             `hop` is the hop as a fraction of `fftSize` (`0.25` = 75% overlap, `1` = no \
             overlap), not a sample count.",
            json!({
                "type": "object",
                "properties": {
                    "params": shared_params_schema("Partial shared params; `hop` is a fraction of `fftSize` (0.25 = 75% overlap)."),
                },
                "required": ["params"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::SetToolOptions,
            "Set tool options",
            ToolClass::SETTINGS,
            "Stateful verb — keep one analyzer's option values for later calls. For a \
             one-shot override pass `options` to `run_analysis` or `compare_analysis` instead. \
             Set one analyzer's own option values. Keys are canonical camelCase (e.g. \
             `nMels`, `yinThreshold`, `minF0Hz` / `maxF0Hz`, `barLength`); snake_case \
             aliases such as `n_mels` also work. Values must be numbers; an unknown key is \
             an error. Call `get_analyzer` for the keys, defaults, ranges, and units.",
            json!({
                "type": "object",
                "properties": {
                    "tool": analyzer_id("An analyzer id from list_analyzers."),
                    "options": options_schema("Option values keyed by canonical camelCase name (snake_case aliases accepted)."),
                },
                "required": ["tool", "options"],
                "additionalProperties": false,
            }),
        ),
    ]
}

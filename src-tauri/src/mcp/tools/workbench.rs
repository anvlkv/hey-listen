//! Workbench control: open/close tabs, edit the filter + synth graphs, drive
//! preview playback and output, and enumerate/start live capture devices.

use serde_json::{json, Value};
use strum::VariantNames;

use super::id::McpTool;
use super::schema::{tool, tool_id, ToolClass};
use crate::audio::analyzers::ToolId;
use crate::audio::capture::CaptureKind;

/// The Workbench, graph, preview, and capture tools.
pub(super) fn tools() -> Vec<Value> {
    vec![
        tool(
            McpTool::OpenTool,
            "Open tool",
            ToolClass::SETTINGS,
            "Open (or focus) a Workbench tab: an analyzer id, or `filter` / `synth`. \
             The optional `position` places the tab: omit it for a tab in the main group, \
             or name a `referenceGroup` (a group id from `get_state.workbench.groups`, or \
             a tool id open in that group) and a `direction` (`within` = a tab there; \
             `left` / `right` / `above` / `below` split that group) to lay analyzers out \
             side by side. Ignored headless, where there is no webview: the tab is \
             recorded in the project's `SETUP.openTools`, which `get_state.openTools` \
             reports, `save_project` writes, and the app opens when the project loads.",
            json!({
                "type": "object",
                "properties": {
                    "tool": tool_id("An analyzer id, or `filter` / `synth` / `analysis`."),
                    "position": {
                        "type": "object",
                        "description": "App-only placement. Omitted = a tab in the main Workbench group.",
                        "properties": {
                            "referenceGroup": { "type": "string", "description": "A group id from get_state.workbench.groups, or a tool id open in that group." },
                            "direction": {
                                "type": "string",
                                "enum": ["within", "left", "right", "above", "below"],
                                "description": "`within` (default) adds a tab to the group; the others split it and place the tab on that side.",
                            },
                        },
                        "additionalProperties": false,
                    },
                },
                "required": ["tool"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::CloseTool,
            "Close tool",
            ToolClass::SETTINGS,
            "Close a Workbench tab by id. Headless, this removes it from the project's \
             `SETUP.openTools`.",
            json!({
                "type": "object",
                "properties": { "tool": tool_id("A Workbench tab id (an analyzer, or `filter` / `synth` / `analysis`).") },
                "required": ["tool"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::GetGraph,
            "Get graph",
            ToolClass::OBSERVE,
            "Read a graph editor (`filter`, `synth` or `analysis`) back as **DOT** — the \
             canonical text form — plus, in the app, the editor layout. `GraphSpec → DOT → \
             GraphSpec` is identity — edge port names are quoted (`lp:\"cut\"`) — so edit the \
             text and send it back with `set_filter_graph` / `render_synth` / \
             `set_analysis_graph`. The response's `warnings` array flags an output with no \
             input and a node that never reaches an output (analysis graphs report `[]`).",
            json!({
                "type": "object",
                "properties": {
                    "graph": {
                        "type": "string",
                        "enum": [
                            ToolId::Filter.as_ref(),
                            ToolId::Synth.as_ref(),
                            ToolId::Analysis.as_ref(),
                        ],
                    },
                },
                "required": ["graph"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::ListNodes,
            "List nodes",
            ToolClass::OBSERVE,
            "List a node catalog: kind, label, category, port names, param specs \
             (key/default/min/max/step/unit) and hint. Omit `graph` for the filter/synth \
             catalog; pass `graph: \"analysis\"` for the analysis-graph catalog (analyzers, \
             the `rhai` code node, and `viz:*` visualizer sinks). One Rust table feeds each \
             catalog, the DOT parser and the editor palette, so a port or key you see here is \
             the one DOT accepts. An audio edge port whose name begins with a compass letter \
             (`cut`, `center`, `coef`) **must be quoted**: `a -> lp:\"cut\"` — unquoted, the \
             parser reads the leading letter as a compass point.",
            json!({
                "type": "object",
                "properties": {
                    "graph": {
                        "type": "string",
                        "enum": [ToolId::Analysis.as_ref()],
                        "description": "Omit for the filter/synth catalog; `analysis` lists the analysis-graph node kinds.",
                    },
                },
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::GetNode,
            "Get node",
            ToolClass::OBSERVE,
            "Explain one node kind from `list_nodes`, with a **ready-to-paste DOT skeleton**: \
             the record label naming each port and every parameter at its default. The \
             skeleton is the **node only** (no edges), so any edge you author must quote a port \
             whose name begins with a compass letter (`cut`, `center`, `coef`): \
             `a -> lp:\"cut\"`. Pass `graph: \"analysis\"` to look up an analysis-graph kind \
             (an analyzer id, `rhai`, or a `viz:*` sink).",
            json!({
                "type": "object",
                "properties": {
                    "kind": { "type": "string", "description": "A node kind from list_nodes." },
                    "graph": {
                        "type": "string",
                        "enum": [ToolId::Analysis.as_ref()],
                        "description": "Omit for the filter/synth catalog; `analysis` looks up the analysis-graph catalog.",
                    },
                },
                "required": ["kind"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::SetFilterGraph,
            "Set filter graph",
            ToolClass::SETTINGS,
            "Replace the filter graph and/or toggle whether it is applied. The graph runs \
             upstream of preview and every analyzer. Send `graph` as a **DOT string** (the \
             canonical form; `get_graph` reads the current one back as DOT), or `graphFile` \
             for a `.dot` / `.gv` path. A legacy JSON `GraphSpec` object is still accepted. \
             `enabled: false`, a null/empty graph clears the filter.",
            json!({
                "type": "object",
                "properties": {
                    "graph": { "type": ["string", "object", "null"], "description": "DOT text (canonical), a legacy JSON GraphSpec, or null/empty to clear." },
                    "graphFile": { "type": "string", "description": "Path to a .dot / .gv (or legacy .json) graph file." },
                    "enabled": { "type": "boolean", "description": "Whether the filter is applied to preview/analysis." },
                },
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::SetAnalysisGraph,
            "Set analysis graph",
            ToolClass::SETTINGS,
            "Install (or clear) the analysis graph. Send `graph` as a **DOT string** (the \
             canonical form; `get_graph { graph: \"analysis\" }` reads it back) or a legacy \
             JSON `AnalysisGraphSpec`, or `graphFile` for a `.dot` / `.gv` / `.json` path. \
             The graph is validated at install (kinds, params, edges, ports, edge types) so an \
             invalid graph is rejected. `graph: null` or an empty graph clears it. It saves as \
             `LAYOUT.graphs.analysis` and runs headless with `run_analysis_graph`.",
            json!({
                "type": "object",
                "properties": {
                    "graph": { "type": ["string", "object", "null"], "description": "DOT text (canonical), a legacy JSON AnalysisGraphSpec, or null to clear." },
                    "graphFile": { "type": "string", "description": "Path to a .dot / .gv (or legacy .json) analysis graph file." },
                },
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::RunAnalysisGraph,
            "Run analysis graph",
            ToolClass::COMPUTE,
            "Compute an analysis graph over the current source + analysis window (no \
             visualizer required). Send `graph` (DOT or legacy JSON `AnalysisGraphSpec`) or \
             `graphFile` for a one-shot override, or omit both to run the installed graph. \
             Returns `{ graph: \"analysis\", window, params, nodes, rhai, visualizers }`: \
             `nodes` maps each analyzer node id to `{ kind, edgeType, summary, result? }`, \
             `rhai` maps each Rhai node id to `{ ports: [{ name, edgeType, value }] }`, and \
             `visualizers` maps each sink id to `{ kind, edgeType, value }`. The response is \
             **compact by default** (`summaryOnly` / `includeData` / `maxPoints` / `axis` \
             bound it like `run_analysis`; a visualizer `value` is only included with \
             `includeData`). Node defaults inherit the project's window, shared params and \
             per-tool options.",
            json!({
                "type": "object",
                "properties": {
                    "graph": { "type": ["string", "object"], "description": "Optional one-shot DOT or legacy JSON AnalysisGraphSpec; omit to run the installed graph." },
                    "graphFile": { "type": "string", "description": "Optional path to a .dot / .gv (or legacy .json) analysis graph file." },
                    "summaryOnly": { "type": "boolean", "description": "Return only each node's summary, without `result` or visualizer values (default false)." },
                    "includeData": { "type": "boolean", "description": "Return raw arrays and visualizer values (default false; the compact result is the default)." },
                    "maxPoints": { "type": "integer", "description": "With includeData, thin series/matrix arrays to at most this many points." },
                    "maxPointsMode": { "type": "string", "enum": ["poi", "uniform"], "description": "How maxPoints picks kept points (default poi: global extremes, peaks, valleys, transitions and the richest/dullest frames plus coverage; uniform: evenly spaced)." },
                    "axis": { "type": "string", "enum": ["array", "compact"], "description": "With includeData, spell a uniform time axis as `{ start, hop, length, end }` instead of an array (default array)." },
                },
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::SetSynthGraph,
            "Set synth graph",
            ToolClass::SETTINGS,
            "Replace the synth graph editor layout ({ nodes, edges }).",
            json!({
                "type": "object",
                "properties": { "graph": { "type": "object" } },
                "required": ["graph"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::Preview,
            "Preview",
            ToolClass::PREVIEW,
            "Preview playback of a region (defaults to the analysis window) through the core.",
            json!({
                "type": "object",
                "properties": {
                    "start": { "type": "number" },
                    "end": { "type": "number" },
                    "loop": { "type": "boolean", "description": "Loop the region (default true)." },
                    "speed": {
                        "type": "number",
                        "description": "Varispeed playback rate, 0.25–4 (default 1). Shifts pitch; analysis is unaffected.",
                    },
                },
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::StopPreview,
            "Stop preview",
            ToolClass::STOP,
            "Stop preview playback.",
            json!({ "type": "object", "properties": {}, "additionalProperties": false }),
        ),
        tool(
            McpTool::SetOutputGain,
            "Set output gain",
            ToolClass::SETTINGS,
            "Set the preview output gain (linear, ≥ 0).",
            json!({
                "type": "object",
                "properties": { "gain": { "type": "number" } },
                "required": ["gain"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::ListOutputDevices,
            "List output devices",
            ToolClass::OBSERVE,
            "List the audio output devices preview can play through.",
            json!({ "type": "object", "properties": {}, "additionalProperties": false }),
        ),
        tool(
            McpTool::ListInputDevices,
            "List input devices",
            ToolClass::OBSERVE,
            "List the capture devices (microphones and system-output loopback).",
            json!({ "type": "object", "properties": {}, "additionalProperties": false }),
        ),
        tool(
            McpTool::ListProcesses,
            "List processes",
            ToolClass::OBSERVE,
            "List the processes available for per-process capture.",
            json!({ "type": "object", "properties": {}, "additionalProperties": false }),
        ),
        tool(
            McpTool::StartCapture,
            "Start capture",
            ToolClass::CAPTURE_START,
            "Start a live capture as the source: kind `mic` / `system` / `process` / `mix`.",
            json!({
                "type": "object",
                "properties": {
                    "kind": { "type": "string", "enum": CaptureKind::VARIANTS },
                    "deviceId": { "type": ["string", "null"] },
                    "mixMicDeviceId": { "type": ["string", "null"] },
                    "mixSystemDeviceId": { "type": ["string", "null"] },
                    "targetPid": { "type": ["integer", "null"] },
                    "gain": { "type": "number" },
                },
                "required": ["kind"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::StopCapture,
            "Stop capture",
            ToolClass::CAPTURE_STOP,
            "Stop the running capture.",
            json!({ "type": "object", "properties": {}, "additionalProperties": false }),
        ),
    ]
}

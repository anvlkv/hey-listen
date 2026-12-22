//! Project file operations and the annotation catalog (app-only: an annotation lives
//! in a project). These are project annotations, not `noteMetrics`' detected note
//! segments.

use serde_json::{json, Value};

use super::id::McpTool;
use super::schema::{analyzer_id, nullable_analyzer_id, storage_modes, tool, ToolClass};

/// The project-file and annotation tools.
pub(super) fn tools() -> Vec<Value> {
    vec![
        tool(
            McpTool::SaveProject,
            "Save project",
            ToolClass::SAVE,
            "Save the project. With `path`, saves there (creating its parent folders); \
             without, saves to the current path \
             (or prompts, as the UI does). The project keeps the open analyzer tabs \
             (`openTools`) and its saved comparison snapshots — a comparison that is open in \
             the app, or was computed by `compare_analysis` headless, is written to `COMPARE` \
             and reopens as a compare tab. In headless mode `path` is required and the file is \
             built from the session's source + setup + the `annotations` you pass (there is no \
             Workbench layout; `openTools` are restored as tabs when the app opens the file, \
             defaulting to the tabs opened with `open_tool`). `storage: \"linked\"` keeps the \
             source path instead of embedding the audio (a synth or capture cannot be linked).",
            json!({
                "type": "object",
                "properties": {
                    "path": { "type": "string", "description": "Destination .heyl path." },
                    "name": { "type": "string", "description": "Project name (default: the file stem)." },
                    "annotations": {
                        "type": "array",
                        "description": "Headless: annotations to write (id/createdMs/updatedMs are filled when omitted). Default: none.",
                        "items": { "type": "object" },
                    },
                    "openTools": {
                        "type": "array",
                        "description": "Headless: Workbench tab ids (analyzers, or `filter` / `synth`) to restore when the app opens the file (default: the tabs opened with open_tool).",
                        "items": { "type": "string" },
                    },
                    "embedSource": {
                        "type": "boolean",
                        "description": "Legacy alias for `storage`: false is `linked`, true is `embedded`. Used only when `storage` is absent.",
                    },
                    "storage": {
                        "type": "string",
                        "enum": storage_modes(),
                        "description": "How the file persists the audio. `linked` keeps the source path and the loader decodes it again; a synth or capture cannot be linked.",
                    },
                },
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::OpenProject,
            "Open project",
            ToolClass::REPLACE,
            "Open a .heyl project file, replacing the current project. Works headless too \
             (installs the source, shared params, options, window, analyzer tabs and saved \
             comparisons; there is no Workbench layout to restore).",
            json!({
                "type": "object",
                "properties": { "path": { "type": "string" } },
                "required": ["path"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::OpenProjectWindow,
            "Open project window",
            ToolClass::WINDOW,
            "Open a **new project window** at a project file (`.heyl`), leaving the current \
             project untouched — the app-side way to script an A/B: open the reference, wait \
             for it in `list_projects`, then call `compare_analysis` with its label as `with`. \
             A window that already shows that file is raised instead of duplicated. Returns \
             `{ label, path, reused }`; `label` is what `target` / `with` accept. App-only \
             (headless compares a project file directly).",
            json!({
                "type": "object",
                "properties": {
                    "path": { "type": "string", "description": "Absolute path of an existing .heyl project file." },
                },
                "required": ["path"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::NewProject,
            "New project",
            ToolClass::REPLACE,
            "Start a fresh project (drops the source, graphs, setup, and Workbench tabs). \
             Works headless too (clears the session's source, options, and window).",
            json!({ "type": "object", "properties": {}, "additionalProperties": false }),
        ),
        tool(
            McpTool::ListProjects,
            "List projects",
            ToolClass::OBSERVE,
            "List every open project window (label, display name, focused) so you can pass a \
             `target` to any other tool and address a specific project instead of the focused \
             one. Answered by the server itself.",
            json!({ "type": "object", "properties": {}, "additionalProperties": false }),
        ),
        tool(
            McpTool::ListAnnotations,
            "List annotations",
            ToolClass::OBSERVE,
            "List every annotation in the project (stored as `Annotation`). By default each is a \
             compact summary — id, time (source seconds), optional range, tool, title, the \
             values text, and a one-line body excerpt. Pass `full: true` (or call `get_annotation`) \
             for the full markdown body and frozen values snapshot. App-only (an annotation \
             lives in a project). Not the detected note segments returned by the \
             `noteMetrics` analyzer.",
            json!({
                "type": "object",
                "properties": {
                    "full": { "type": "boolean", "description": "Return the full annotations (markdown body + frozen values) instead of compact summaries." },
                },
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::GetAnnotation,
            "Get annotation",
            ToolClass::OBSERVE,
            "Read one annotation by `id`.",
            json!({
                "type": "object",
                "properties": { "id": { "type": "string" } },
                "required": ["id"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::CreateAnnotation,
            "Create annotation",
            ToolClass::ANNOTATION_WRITE,
            "Create an annotation anchored at `time` (source seconds), optionally a `range` \
             span, and optionally tied to the analyzer `tool` it was taken from (omit for a \
             Timeline annotation). `title` is plain text, `body` is markdown. The frozen \
             `values` snapshot is captured from the target chart when it is open. App-only.",
            json!({
                "type": "object",
                "properties": {
                    "time": { "type": "number", "description": "Anchor instant in source seconds." },
                    "range": {
                        "type": "object",
                        "description": "Optional span; absent = a point anchor.",
                        "properties": { "startSecs": { "type": "number" }, "endSecs": { "type": "number" } },
                        "additionalProperties": false,
                    },
                    "tool": analyzer_id("An analyzer id the annotation hangs off (default: a Timeline annotation)."),
                    "title": { "type": "string" },
                    "body": { "type": "string", "description": "Markdown body." },
                },
                "required": ["time"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::UpdateAnnotation,
            "Update annotation",
            ToolClass::ANNOTATION_WRITE,
            "Patch an annotation by `id`: `title` / `body` / `time` / `range` / `tool`. Pass \
             `recomputeValues: true` to refresh the frozen values snapshot from the live \
             chart. Only the supplied keys change. App-only.",
            json!({
                "type": "object",
                "properties": {
                    "id": { "type": "string" },
                    "title": { "type": ["string", "null"] },
                    "body": { "type": "string" },
                    "time": { "type": "number" },
                    "range": { "type": ["object", "null"] },
                    "tool": nullable_analyzer_id("An analyzer id the annotation hangs off, or null for a Timeline annotation."),
                    "recomputeValues": { "type": "boolean" },
                },
                "required": ["id"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::DeleteAnnotation,
            "Delete annotation",
            ToolClass::ANNOTATION_DELETE,
            "Remove an annotation by `id`. App-only.",
            json!({
                "type": "object",
                "properties": { "id": { "type": "string" } },
                "required": ["id"],
                "additionalProperties": false,
            }),
        ),
        tool(
            McpTool::SetSelectedAnnotation,
            "Select annotation",
            ToolClass::SETTINGS,
            "Select one annotation (`id`) or clear the selection (`null`). The wire name keeps \
             the M14 selected annotation is drawn on every \
             time-based chart. App-only.",
            json!({
                "type": "object",
                "properties": { "id": { "type": ["string", "null"] } },
                "required": ["id"],
                "additionalProperties": false,
            }),
        ),
    ]
}

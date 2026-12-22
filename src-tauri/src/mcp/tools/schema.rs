//! Shared shape helpers for the tool entries: the per-tool constructor, the
//! `ToolClass` annotation defaults, the `target` property every tool advertises, and the
//! schema fragments generated from the Rust tables (`AnalyzerId`, `ToolId`,
//! `SourceStorage`, `ExportFormat`, the shared-params `AnalysisParamDef` table).

use serde_json::{json, Map, Value};
use strum::VariantNames;

use super::id::McpTool;
use crate::audio::analysis_graph::{shared_params, AnalysisParamDef, ParamKind};
use crate::audio::analyzers::{AnalyzerId, ToolId};
use crate::export::ExportFormat;
use crate::project::SourceStorage;

/// MCP behaviour hints, grouped so every tool states them consistently instead of
/// copying four booleans. They are **hints** — the app still prompts before replacing a
/// source and `run_analysis` still writes params unless `transient: true`.
#[derive(Clone, Copy)]
pub(super) struct ToolClass {
    read_only: bool,
    destructive: bool,
    idempotent: bool,
    open_world: bool,
}

impl ToolClass {
    /// Reads state, changes nothing.
    pub(super) const OBSERVE: Self = Self {
        read_only: true,
        destructive: false,
        idempotent: true,
        open_world: false,
    };
    /// Runs an analysis or computes a value; writes only the analysis setup.
    pub(super) const COMPUTE: Self = Self {
        read_only: false,
        destructive: false,
        idempotent: true,
        open_world: false,
    };
    /// Changes analysis/view settings on the project.
    pub(super) const SETTINGS: Self = Self::COMPUTE;
    /// Starts playback.
    pub(super) const PREVIEW: Self = Self {
        read_only: false,
        destructive: false,
        idempotent: false,
        open_world: false,
    };
    /// Stops playback or capture (safe to repeat).
    pub(super) const STOP: Self = Self {
        read_only: false,
        destructive: false,
        idempotent: true,
        open_world: false,
    };
    /// Replaces the project/source (destructive, not idempotent).
    pub(super) const REPLACE: Self = Self {
        read_only: false,
        destructive: true,
        idempotent: false,
        open_world: true,
    };
    /// Opens a project window at a file (raises one already showing it).
    pub(super) const WINDOW: Self = Self {
        read_only: false,
        destructive: false,
        idempotent: true,
        open_world: true,
    };
    /// Writes a file outside the app.
    pub(super) const SAVE: Self = Self {
        read_only: false,
        destructive: false,
        idempotent: true,
        open_world: true,
    };
    /// Creates or patches an annotation.
    pub(super) const ANNOTATION_WRITE: Self = Self {
        read_only: false,
        destructive: false,
        idempotent: true,
        open_world: false,
    };
    /// Removes an annotation.
    pub(super) const ANNOTATION_DELETE: Self = Self {
        read_only: false,
        destructive: true,
        idempotent: true,
        open_world: false,
    };
    /// Starts live capture from a device / process.
    pub(super) const CAPTURE_START: Self = Self {
        read_only: false,
        destructive: false,
        idempotent: false,
        open_world: true,
    };
    /// Stops live capture (safe to repeat).
    pub(super) const CAPTURE_STOP: Self = Self {
        read_only: false,
        destructive: false,
        idempotent: true,
        open_world: true,
    };
    /// Exports a theme/template file.
    pub(super) const THEME_EXPORT: Self = Self::SAVE;
    /// Imports a theme/template file (may overwrite one with the same id).
    pub(super) const THEME_IMPORT: Self = Self {
        read_only: false,
        destructive: true,
        idempotent: true,
        open_world: true,
    };
}

/// Build one tool entry in the shape `tools/list` returns, with its title and hints.
pub(super) fn tool(
    id: McpTool,
    title: &str,
    class: ToolClass,
    description: &str,
    input_schema: Value,
) -> Value {
    json!({
        "name": id.as_ref(),
        "title": title,
        "description": description,
        "annotations": {
            "readOnlyHint": class.read_only,
            "destructiveHint": class.destructive,
            "idempotentHint": class.idempotent,
            "openWorldHint": class.open_world,
        },
        "inputSchema": input_schema,
    })
}

/// An analyzer-id property, restricted to `AnalyzerId` (the catalog's one id list).
pub(super) fn analyzer_id(description: &str) -> Value {
    json!({
        "type": "string",
        "enum": AnalyzerId::VARIANTS,
        "description": description,
    })
}

/// A nullable analyzer-id property (an explicit `null` clears it), with `AnalyzerId` as
/// the one list of accepted values.
pub(super) fn nullable_analyzer_id(description: &str) -> Value {
    let mut values: Vec<Value> = AnalyzerId::VARIANTS.iter().map(|id| json!(id)).collect();
    values.push(Value::Null);
    json!({
        "type": ["string", "null"],
        "enum": values,
        "description": description,
    })
}

/// A Workbench tab id property (`ToolId`: the graph editors and every analyzer).
pub(super) fn tool_id(description: &str) -> Value {
    json!({
        "type": "string",
        "enum": ToolId::VARIANTS,
        "description": description,
    })
}

/// The source-storage spellings (`SourceStorage`).
pub(super) fn storage_modes() -> Value {
    json!(SourceStorage::VARIANTS)
}

/// The analysis export formats (`ExportFormat`: `json` / `csv`).
pub(super) fn export_formats() -> Value {
    json!(ExportFormat::VARIANTS)
}

/// Per-tool option overrides: canonical camelCase keys (advertised by `get_analyzer`)
/// with numeric values.
pub(super) fn options_schema(description: &str) -> Value {
    json!({
        "type": "object",
        "description": description,
        "additionalProperties": { "type": "number" },
    })
}

/// The shared analysis params as a JSON-Schema object, generated from the same
/// [`AnalysisParamDef`] table the analysis-graph editor exposes (`list_nodes`), so the
/// ranges, enum choices and defaults are never restated here.
pub(super) fn shared_params_schema(description: &str) -> Value {
    let mut properties = Map::new();
    for def in shared_params() {
        properties.insert(def.key.to_string(), param_schema(&def));
    }
    json!({
        "type": "object",
        "description": description,
        "properties": Value::Object(properties),
        "additionalProperties": false,
    })
}

/// One [`AnalysisParamDef`] as a JSON-Schema fragment (type, range, choices, default).
fn param_schema(def: &AnalysisParamDef) -> Value {
    let kind = match def.kind {
        ParamKind::Number => json!("number"),
        ParamKind::Boolean => json!("boolean"),
        ParamKind::String => json!("string"),
        ParamKind::NullableNumber => json!(["number", "null"]),
        ParamKind::NullableString => json!(["string", "null"]),
    };
    let description = match def.unit {
        Some(unit) => format!("{} [{unit}]", def.help),
        None => def.help.to_string(),
    };
    let mut schema = json!({
        "type": kind,
        "description": description,
        "default": def.default,
    });
    if let Some(min) = def.min {
        schema["minimum"] = json!(min);
    }
    if let Some(max) = def.max {
        schema["maximum"] = json!(max);
    }
    if let Some(choices) = def.choices {
        schema["enum"] = json!(choices);
    }
    schema
}

/// Add the shared `target` property to a tool's `inputSchema`.
pub(super) fn add_target_property(tool: &mut Value) {
    let Some(properties) = tool
        .get_mut("inputSchema")
        .and_then(|schema| schema.get_mut("properties"))
        .and_then(Value::as_object_mut)
    else {
        return;
    };
    properties.insert(
        "target".to_string(),
        json!({
            "type": "string",
            "description": "Which project window to drive (a label from list_projects). \
                            Defaults to the focused window."
        }),
    );
}

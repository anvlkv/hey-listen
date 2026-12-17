//! The file-export sink of an analysis graph (M48.J).
//!
//! One `export` node kind (sibling to `rhai`): one untyped input, zero outputs, and a
//! `path` + `format` (`json` / `csv`) pair. The resolved file path is relative to the
//! project directory when it is not absolute. Unlike a visualizer sink, export carries
//! no type check — any result or Rhai value can be written.

use std::path::{Path, PathBuf};
use std::sync::OnceLock;

use serde_json::{Map, Value};

use super::error::AnalysisGraphError;
use super::params::ParamKind;
use super::{AnalysisNodeDef, AnalysisParamDef, AnalysisPortDef, Axis, EdgeType};
use crate::audio::analyzers::{Family, Section};
use crate::export::ExportFormat;

/// The static catalog entry for the `export` node kind (ports + params), shared with
/// the generated catalog and the DOT codec.
pub(super) fn def() -> &'static AnalysisNodeDef {
    static DEF: OnceLock<AnalysisNodeDef> = OnceLock::new();
    DEF.get_or_init(|| AnalysisNodeDef {
        kind: "export",
        label: "Export to file",
        category: Section::Time,
        input_ports: vec![AnalysisPortDef {
            name: "in",
            edge_type: EdgeType {
                family: Family::Series,
                axis: Axis::Time,
            },
        }],
        output_ports: Vec::new(),
        params: vec![
            AnalysisParamDef {
                key: "path",
                label: "Path",
                default: Value::String("export.json".to_string()),
                kind: ParamKind::String,
                min: None,
                max: None,
                step: None,
                unit: None,
                choices: None,
                help: "Destination file; relative paths resolve against the project directory.",
            },
            AnalysisParamDef {
                key: "format",
                label: "Format",
                default: Value::String("json".to_string()),
                kind: ParamKind::String,
                min: None,
                max: None,
                step: None,
                unit: None,
                choices: Some(&["json", "csv"]),
                help: "File contents: JSON or CSV.",
            },
        ],
        hint: "Write the incoming value to a JSON or CSV file. The input is untyped: it writes the upstream node's shaped result (set `includeData` on the analyzer for full arrays) or a Rhai output port's value.",
    })
}

/// A compiled `export` node: the destination path (as written) and the file format.
#[derive(Debug, Clone)]
pub(super) struct ExportNode {
    pub path: String,
    pub format: ExportFormat,
}

impl ExportNode {
    /// Parse and validate an `export` node's keyed params (`path`, `format`).
    pub(super) fn from_params(
        id: &str,
        params: &Map<String, Value>,
    ) -> Result<Self, AnalysisGraphError> {
        for key in params.keys() {
            if !matches!(key.as_str(), "path" | "format") {
                return Err(AnalysisGraphError::UnknownParam(format!(
                    "`{key}` (node '{id}', kind 'export')"
                )));
            }
        }
        let path = params
            .get("path")
            .and_then(Value::as_str)
            .map(str::trim)
            .filter(|path| !path.is_empty())
            .ok_or_else(|| {
                AnalysisGraphError::BadParamValue(format!(
                    "node '{id}': `path` must be a non-empty string"
                ))
            })?
            .to_string();
        let format = match params.get("format") {
            None | Some(Value::Null) => ExportFormat::Json,
            Some(value) => serde_json::from_value::<ExportFormat>(value.clone()).map_err(|_| {
                AnalysisGraphError::BadParamValue(format!(
                    "node '{id}': `format` must be \"json\" or \"csv\""
                ))
            })?,
        };
        Ok(Self { path, format })
    }
}

/// Resolve an export path: absolute stays as-is, a relative path joins `base_dir` when one
/// is known (the project directory).
pub(super) fn resolve_path(raw: &str, base_dir: Option<&Path>) -> PathBuf {
    let path = Path::new(raw);
    if path.is_absolute() {
        return path.to_path_buf();
    }
    match base_dir {
        Some(base) => base.join(path),
        None => path.to_path_buf(),
    }
}

/// Write `value` to `path` in `format`, returning the byte count written.
pub(super) fn write_output(
    path: &Path,
    format: ExportFormat,
    value: &Value,
) -> Result<usize, AnalysisGraphError> {
    let text = match format {
        ExportFormat::Json => {
            serde_json::to_string_pretty(value).unwrap_or_else(|_| "null".to_string())
        }
        ExportFormat::Csv => csv_value(value),
    };
    crate::export::ensure_parent(path).map_err(AnalysisGraphError::Analysis)?;
    std::fs::write(path, text.as_bytes()).map_err(|error| {
        AnalysisGraphError::Analysis(format!("cannot write export '{}': {error}", path.display()))
    })?;
    Ok(text.len())
}

/// A generic JSON value rendered as CSV: numeric arrays become one column, arrays of
/// objects become a header plus rows, an object of equal-length arrays becomes columns,
/// and any other value falls back to a single-cell table.
fn csv_value(value: &Value) -> String {
    let mut out = String::new();
    match value {
        Value::Array(items) if items.iter().all(|item| item.is_number() || item.is_null()) => {
            out.push_str("value\n");
            for item in items {
                out.push_str(&cell(item));
                out.push('\n');
            }
        }
        Value::Array(items) => {
            let keys = object_keys(items);
            if keys.is_empty() {
                out.push_str("value\n");
                for item in items {
                    out.push_str(&cell(item));
                    out.push('\n');
                }
            } else {
                out.push_str(&keys.join(","));
                out.push('\n');
                for item in items {
                    let row: Vec<String> = keys
                        .iter()
                        .map(|key| cell(item.get(key).unwrap_or(&Value::Null)))
                        .collect();
                    out.push_str(&row.join(","));
                    out.push('\n');
                }
            }
        }
        Value::Object(map) => {
            let columns = equal_length_arrays(map);
            if let Some(columns) = columns {
                let keys: Vec<&str> = columns.iter().map(|(key, _)| key.as_str()).collect();
                out.push_str(&keys.join(","));
                out.push('\n');
                let rows = columns.first().map_or(0, |(_, items)| items.len());
                for row in 0..rows {
                    let cells: Vec<String> =
                        columns.iter().map(|(_, items)| cell(&items[row])).collect();
                    out.push_str(&cells.join(","));
                    out.push('\n');
                }
            } else {
                out.push_str("key,value\n");
                for (key, item) in map {
                    out.push_str(&format!(
                        "{},{}\n",
                        cell(&Value::String(key.clone())),
                        cell(item)
                    ));
                }
            }
        }
        other => {
            out.push_str(&cell(other));
            out.push('\n');
        }
    }
    out
}

fn equal_length_arrays(map: &Map<String, Value>) -> Option<Vec<(String, Vec<Value>)>> {
    let mut columns: Vec<(String, Vec<Value>)> = Vec::new();
    let mut length: Option<usize> = None;
    for (key, value) in map {
        let Value::Array(items) = value else {
            return None;
        };
        if let Some(expected) = length {
            if items.len() != expected {
                return None;
            }
        } else {
            length = Some(items.len());
        }
        columns.push((key.clone(), items.clone()));
    }
    (!columns.is_empty() && length.is_some_and(|len| len > 0)).then_some(columns)
}

fn object_keys(items: &[Value]) -> Vec<String> {
    let mut keys: Vec<String> = Vec::new();
    for item in items {
        if let Value::Object(map) = item {
            for key in map.keys() {
                if !keys.contains(key) {
                    keys.push(key.clone());
                }
            }
        }
    }
    keys
}

fn cell(value: &Value) -> String {
    let text = match value {
        Value::Null => String::new(),
        Value::Bool(flag) => flag.to_string(),
        Value::Number(number) => number.to_string(),
        Value::String(text) => text.clone(),
        other => other.to_string(),
    };
    if text.contains([',', '"', '\n', '\r']) {
        format!("\"{}\"", text.replace('"', "\"\""))
    } else {
        text
    }
}

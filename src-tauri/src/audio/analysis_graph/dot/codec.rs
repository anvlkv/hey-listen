//! DOT attribute encoding for analysis-graph params.
//!
//! A node's params are keyed, mixed-type JSON values. The emitter and parser share
//! this one codec so `encode`/`decode` stay exact inverses:
//!
//! - `null`, booleans and numbers are emitted bare (`null`, `true`, `2048`, `0.25`):
//!   a JSON number's own `Display` keeps `1.0` distinct from `1`, and a number the
//!   DOT numeral grammar cannot spell (scientific notation) is quoted instead.
//! - strings are DOT quoted with `\n` / `\r` / `\t` / `\"` escapes. A backslash is
//!   written `\u005c` so a trailing backslash can never fuse with the closing quote
//!   (the `dot-parser` grammar only understands `\"` escapes).
//! - Rhai `inputs` / `outputs` travel as embedded compact JSON in a DOT string, so
//!   the keyed params keep their array/object shapes.
//!
//! Parsing uses the catalog [`AnalysisParamDef`] kind to turn the token back into
//! the same JSON [`Value`] (a nullable param distinguishes bare `null` from the
//! string `"null"`).

use serde_json::Value;

use super::super::{AnalysisGraphError, AnalysisParamDef, ParamKind};

/// A DOT quoted string literal for `text`.
pub(super) fn quote(text: &str) -> String {
    format!("\"{}\"", escape(text))
}

/// Escape a DOT string body (see the module note for the backslash choice).
fn escape(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for ch in text.chars() {
        match ch {
            '\\' => out.push_str("\\u005c"),
            '"' => out.push_str("\\\""),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            other => out.push(other),
        }
    }
    out
}

/// Decode a DOT identifier/attribute value: strip the surrounding quotes (or
/// HTML brackets) and unescape our string escapes.
pub(super) fn decode(raw: &str) -> String {
    let text = raw.trim();
    if text.len() >= 2 && text.starts_with('"') && text.ends_with('"') {
        return unescape(&text[1..text.len() - 1]);
    }
    if text.len() >= 2 && text.starts_with('<') && text.ends_with('>') {
        return text[1..text.len() - 1].to_string();
    }
    text.to_string()
}

fn unescape(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut chars = text.chars();
    while let Some(ch) = chars.next() {
        if ch != '\\' {
            out.push(ch);
            continue;
        }
        match chars.next() {
            Some('n') => out.push('\n'),
            Some('r') => out.push('\r'),
            Some('t') => out.push('\t'),
            Some('"') => out.push('"'),
            Some('\\') => out.push('\\'),
            Some('u') => {
                let hex: String = chars.by_ref().take(4).collect();
                match (hex.len() == 4)
                    .then(|| u32::from_str_radix(&hex, 16).ok().and_then(char::from_u32))
                    .flatten()
                {
                    Some(decoded) => out.push(decoded),
                    None => {
                        out.push('\\');
                        out.push('u');
                        out.push_str(&hex);
                    }
                }
            }
            Some(other) => {
                out.push('\\');
                out.push(other);
            }
            None => out.push('\\'),
        }
    }
    out
}

/// Encode one scalar param value as a DOT attribute token.
pub(super) fn encode_scalar(value: &Value) -> Result<String, AnalysisGraphError> {
    match value {
        Value::Null => Ok("null".to_string()),
        Value::Bool(flag) => Ok(if *flag { "true" } else { "false" }.to_string()),
        Value::Number(number) => {
            let raw = number.to_string();
            if is_dot_numeral(&raw) {
                Ok(raw)
            } else {
                Ok(quote(&raw))
            }
        }
        Value::String(text) => Ok(quote(text)),
        Value::Array(_) | Value::Object(_) => Err(AnalysisGraphError::BadParamValue(
            "a parameter must be a scalar (number, boolean, string or null)".to_string(),
        )),
    }
}

/// Encode an array/object value as compact JSON inside a DOT quoted string.
pub(super) fn encode_embedded_json(value: &Value) -> Result<String, AnalysisGraphError> {
    let json = serde_json::to_string(value)
        .map_err(|err| AnalysisGraphError::BadParamValue(err.to_string()))?;
    Ok(quote(&json))
}

/// Decode a DOT attribute value back to the JSON value its catalog kind describes.
pub(super) fn decode_param(
    param: &AnalysisParamDef,
    raw: &str,
) -> Result<Value, AnalysisGraphError> {
    let key = param.key;
    match param.kind {
        ParamKind::NullableNumber => {
            if is_null_token(raw) {
                Ok(Value::Null)
            } else {
                number_value(key, raw)
            }
        }
        ParamKind::NullableString => {
            if is_null_token(raw) {
                Ok(Value::Null)
            } else {
                Ok(Value::String(decode(raw)))
            }
        }
        ParamKind::Number => number_value(key, raw),
        ParamKind::Boolean => match decode(raw).as_str() {
            "true" => Ok(Value::Bool(true)),
            "false" => Ok(Value::Bool(false)),
            _ => Err(AnalysisGraphError::BadParamValue(format!(
                "`{key}` must be a boolean"
            ))),
        },
        ParamKind::String => Ok(Value::String(decode(raw))),
    }
}

/// Decode an embedded-JSON attribute (`inputs` / `outputs`).
pub(super) fn decode_embedded_json(key: &str, raw: &str) -> Result<Value, AnalysisGraphError> {
    let text = decode(raw);
    serde_json::from_str(&text).map_err(|err| {
        AnalysisGraphError::BadParamValue(format!("`{key}` must be embedded JSON: {err}"))
    })
}

fn is_null_token(raw: &str) -> bool {
    raw.trim() == "null"
}

fn is_quoted(raw: &str) -> bool {
    let text = raw.trim();
    text.len() >= 2 && text.starts_with('"') && text.ends_with('"')
}

fn number_value(key: &str, raw: &str) -> Result<Value, AnalysisGraphError> {
    let text = if is_quoted(raw) {
        decode(raw)
    } else {
        raw.trim().to_string()
    };
    let value: Value = serde_json::from_str(&text).map_err(|_| {
        AnalysisGraphError::BadParamValue(format!("`{key}` must be a finite number"))
    })?;
    if value.as_f64().is_none_or(|number| !number.is_finite()) {
        return Err(AnalysisGraphError::BadParamValue(format!(
            "`{key}` must be a finite number"
        )));
    }
    Ok(value)
}

/// Whether `text` matches DOT's `numeral` grammar (no exponent, no `+`).
fn is_dot_numeral(text: &str) -> bool {
    let body = text.strip_prefix('-').unwrap_or(text);
    match body.split_once('.') {
        Some((int, frac)) => {
            !frac.is_empty()
                && frac.chars().all(|ch| ch.is_ascii_digit())
                && (int.is_empty() || int.chars().all(|ch| ch.is_ascii_digit()))
        }
        None => !body.is_empty() && body.chars().all(|ch| ch.is_ascii_digit()),
    }
}

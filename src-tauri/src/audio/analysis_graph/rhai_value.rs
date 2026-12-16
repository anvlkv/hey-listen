//! JSON <-> Rhai value conversion and family-shape validation (M48.C).
//!
//! Analyzer results and Rhai outputs cross the boundary as plain Rhai maps and arrays
//! (the shaped JSON view), not a custom type per [`Family`]. [`matches_family`] is the
//! structural check that a script's return value fits its declared output family.

use rhai::{Array, Dynamic, ImmutableString, Map};
use serde_json::{Map as JsonMap, Number, Value};

use crate::audio::analyzers::Family;

/// Convert a shaped JSON value into a Rhai value: maps and arrays stay maps and arrays.
pub(super) fn json_to_dynamic(value: &Value) -> Dynamic {
    match value {
        Value::Null => Dynamic::UNIT,
        Value::Bool(flag) => Dynamic::from(*flag),
        Value::Number(number) => match number.as_i64() {
            Some(int) => Dynamic::from(int),
            None => Dynamic::from(number.as_f64().unwrap_or(f64::NAN)),
        },
        Value::String(text) => Dynamic::from(text.clone()),
        Value::Array(items) => {
            let array: Array = items.iter().map(json_to_dynamic).collect();
            Dynamic::from_array(array)
        }
        Value::Object(entries) => {
            let mut map = Map::new();
            for (key, item) in entries {
                map.insert(key.as_str().into(), json_to_dynamic(item));
            }
            Dynamic::from_map(map)
        }
    }
}

/// Convert a Rhai value back to JSON, rejecting values that have no JSON shape.
pub(super) fn dynamic_to_json(value: Dynamic) -> Result<Value, String> {
    if value.is_unit() {
        return Ok(Value::Null);
    }
    if let Some(flag) = value.clone().try_cast::<bool>() {
        return Ok(Value::Bool(flag));
    }
    if let Some(int) = value.clone().try_cast::<i64>() {
        return Ok(Value::from(int));
    }
    if let Some(float) = value.clone().try_cast::<f64>() {
        return Number::from_f64(float)
            .map(Value::Number)
            .ok_or_else(|| format!("non-finite number {float}"));
    }
    if let Some(character) = value.clone().try_cast::<char>() {
        return Ok(Value::String(character.to_string()));
    }
    if let Some(text) = value.clone().try_cast::<ImmutableString>() {
        return Ok(Value::String(text.to_string()));
    }
    if value.is_array() {
        let array = value.try_cast::<Array>().ok_or("not an array")?;
        let mut out = Vec::with_capacity(array.len());
        for item in array {
            out.push(dynamic_to_json(item)?);
        }
        return Ok(Value::Array(out));
    }
    if value.is_map() {
        let map = value.try_cast::<Map>().ok_or("not a map")?;
        let mut out = JsonMap::new();
        for (key, item) in map {
            out.insert(key.to_string(), dynamic_to_json(item)?);
        }
        return Ok(Value::Object(out));
    }
    Err("unsupported Rhai value type".to_string())
}

/// Structural check that a returned value matches a declared output [`Family`].
///
/// The axis is declared metadata (a plain JSON value carries no axis), so only the
/// family's shape is checked at runtime.
pub(super) fn matches_family(value: &Value, family: Family) -> bool {
    match family {
        Family::Scalar => {
            value.is_number()
                || value.as_object().is_some_and(|map| {
                    map.values().all(|item| {
                        item.is_number() || item.is_boolean() || item.is_string() || item.is_null()
                    })
                })
        }
        Family::Series => {
            is_number_array(value)
                || value
                    .as_object()
                    .and_then(|map| map.get("values"))
                    .is_some_and(is_number_array)
        }
        Family::Spectrum => {
            is_number_array(value)
                || value.as_object().is_some_and(|map| {
                    map.get("freqs").is_some_and(Value::is_array)
                        && map.get("magDb").is_some_and(Value::is_array)
                })
        }
        Family::Matrix => {
            value
                .as_object()
                .and_then(|map| map.get("values"))
                .is_some_and(Value::is_array)
                || is_matrix_array(value)
        }
        Family::Spectrogram => {
            value.as_object().is_some_and(|map| {
                map.get("magDb").is_some_and(Value::is_array)
                    || map.get("values").is_some_and(Value::is_array)
            }) || is_matrix_array(value)
        }
        Family::Events | Family::Notes => {
            value.is_array()
                || value
                    .as_object()
                    .is_some_and(|map| map.values().any(Value::is_array))
        }
    }
}

fn is_number_array(value: &Value) -> bool {
    value.as_array().is_some_and(|items| is_number_slice(items))
}

fn is_matrix_array(value: &Value) -> bool {
    value.as_array().is_some_and(|rows| {
        !rows.is_empty()
            && rows
                .iter()
                .all(|row| row.as_array().is_some_and(|items| is_number_slice(items)))
    })
}

fn is_number_slice(items: &[Value]) -> bool {
    items.iter().all(|item| item.is_number() || item.is_null())
}

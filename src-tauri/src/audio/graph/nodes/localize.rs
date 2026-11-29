//! Locale-aware node labels (M44.A) and parameter labels (M44.C).
//!
//! The generated `src/bindings/nodeCatalog.json` stays English (it is a build artifact
//! and the DOT/skeleton vocabulary is English), while the catalog JSON the MCP surface
//! and the GUI report swaps in the active locale's `label`.
//!
//! A parameter's message is keyed by its key (`node-param-<key>-label`), which usually
//! means the same thing in every kind that declares it. The few keys whose label depends
//! on the node (`freq` on an LFO reads "Rate", `gain` on `fir3` reads "Nyquist") add a
//! kind-qualified override (`node-param-<kind>-<key>-label`) that wins over the shared
//! one; the Rust table's own label is the last fallback.

use serde_json::Value;

/// The display label of a node kind in the active locale.
pub(super) fn label(kind: &str) -> String {
    crate::i18n::tr(&format!("node-{kind}-label"))
}

/// The display label of a node kind's parameter in the active locale.
pub(super) fn param_label(kind: &str, key: &str, fallback: &str) -> String {
    let shared = crate::i18n::tr_or(&format!("node-param-{key}-label"), fallback);
    crate::i18n::tr_or(&format!("node-param-{kind}-{key}-label"), &shared)
}

/// Replace every `label` in a catalog entry (or an array of them) with its translated
/// text, keyed by the entry's `kind` and each parameter's `key`.
pub(super) fn labels(value: &mut Value) {
    match value {
        Value::Array(items) => items.iter_mut().for_each(labels),
        Value::Object(map) => {
            let Some(kind) = map.get("kind").and_then(Value::as_str).map(str::to_string) else {
                return;
            };
            map.insert("label".into(), Value::String(label(&kind)));
            let Some(Value::Array(params)) = map.get_mut("params") else {
                return;
            };
            for param in params {
                let Some(key) = param.get("key").and_then(Value::as_str).map(str::to_string) else {
                    continue;
                };
                let Some(fallback) = param
                    .get("label")
                    .and_then(Value::as_str)
                    .map(str::to_string)
                else {
                    continue;
                };
                param["label"] = Value::String(param_label(&kind, &key, &fallback));
            }
        }
        _ => {}
    }
}

#[cfg(test)]
mod tests {
    use super::super::all;
    use crate::i18n::{has_message, text, SUPPORTED};

    #[test]
    fn every_node_kind_has_a_message_in_every_locale() {
        for def in all() {
            let id = format!("node-{}-label", def.kind);
            for locale in SUPPORTED {
                assert!(has_message(locale, &id), "{locale}: missing {id}");
            }
            assert_eq!(
                text("en", &id).as_deref(),
                Some(def.label),
                "{id} drifted from the node table"
            );
        }
    }

    #[test]
    fn every_node_param_has_a_message_in_every_locale() {
        for def in all() {
            for param in def.params {
                let shared = format!("node-param-{}-label", param.key);
                for locale in SUPPORTED {
                    assert!(has_message(locale, &shared), "{locale}: missing {shared}");
                }
                let specific = format!("node-param-{}-{}-label", def.kind, param.key);
                // An override is optional, but when it exists it must exist everywhere
                // and it is the English text the table expects.
                let resolved = match text("en", &specific) {
                    Some(english) => {
                        for locale in SUPPORTED {
                            assert!(
                                has_message(locale, &specific),
                                "{locale}: missing {specific}"
                            );
                        }
                        english
                    }
                    None => text("en", &shared).expect("the shared message exists"),
                };
                assert_eq!(
                    resolved, param.label,
                    "{} drifted from the node table",
                    param.key
                );
            }
        }
    }
}

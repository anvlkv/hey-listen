//! Locale-aware node labels (M44.A).
//!
//! The generated `src/bindings/nodeCatalog.json` stays English (it is a build artifact
//! and the DOT/skeleton vocabulary is English), while the catalog JSON the MCP surface
//! reports swaps in the active locale's `label`.

use serde_json::Value;

/// The display label of a node kind in the active locale.
pub(super) fn label(kind: &str) -> String {
    crate::i18n::tr(&format!("node-{kind}-label"))
}

/// Replace every `label` in a catalog entry (or an array of them) with its translated
/// text, keyed by the entry's `kind`.
pub(super) fn labels(value: &mut Value) {
    match value {
        Value::Array(items) => items.iter_mut().for_each(labels),
        Value::Object(map) => {
            if let Some(kind) = map.get("kind").and_then(Value::as_str) {
                map.insert("label".into(), Value::String(label(kind)));
            }
        }
        _ => {}
    }
}

#[cfg(test)]
mod tests {
    use super::super::all;
    use crate::i18n::{has_message, SUPPORTED};

    #[test]
    fn every_node_kind_has_a_message_in_every_locale() {
        for def in all() {
            let id = format!("node-{}-label", def.kind);
            for locale in SUPPORTED {
                assert!(has_message(locale, &id), "{locale}: missing {id}");
            }
            assert_eq!(
                crate::i18n::text("en", &id).as_deref(),
                Some(def.label),
                "{id} drifted from the node table"
            );
        }
    }
}

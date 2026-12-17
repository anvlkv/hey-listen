//! The combined analysis node catalog (M48.E).
//!
//! One generated list for the frontend palette (`src/bindings/analysisNodeCatalog.json`)
//! and the headless `list_nodes { graph: "analysis" }` response: the analyzer catalog,
//! the `viz:*` visualizer sinks, then the single `rhai` code node. It never restates a
//! second list — the analyzer and sink entries come from [`super::nodes::list_json`] and
//! [`super::sinks::list_json`].

use serde_json::{json, Value};

/// The one `rhai` code-node kind: it has no static analyzer/sink catalog entry because
/// its ports come from its own `inputs`/`outputs` params.
///
/// The script is either inline (`script`) or read from a `.rhai` file (`scriptFile`);
/// exactly one must be present.
pub fn rhai_entry() -> Value {
    json!({
        "kind": "rhai",
        "label": "Rhai code",
        "category": "time",
        "inputPorts": [],
        "outputPorts": [],
        "params": [
            {
                "key": "script",
                "label": "Script",
                "kind": "string",
                "help": "Rhai source; `fn main(...)` (or the script's sole `fn`) returns the declared outputs. Mutually exclusive with `scriptFile`.",
            },
            {
                "key": "scriptFile",
                "label": "Script file",
                "kind": "string",
                "help": "Path to a `.rhai` file whose contents are the script. Mutually exclusive with `script`.",
            },
            {
                "key": "inputs",
                "label": "Inputs",
                "kind": "string",
                "help": "Ordered array of input port names; each incoming edge fills one.",
            },
            {
                "key": "outputs",
                "label": "Outputs",
                "kind": "string",
                "help": "Object mapping each output port name to { family, axis }.",
            },
        ],
        "hint": "A sandboxed Rhai code node; ports are declared per instance in inputs/outputs.",
        "recordPorts": [],
        "labelTemplate": Value::Null,
    })
}

/// The one `export` file-sink node: one untyped input, no outputs, and `path`/`format`.
pub fn export_entry() -> Value {
    serde_json::to_value(super::export::def()).unwrap_or(Value::Null)
}

/// The combined analysis catalog in palette order: analyzers, `viz:*` sinks, then `rhai`
/// and the `export` file sink.
pub fn catalog_json() -> Value {
    let mut items = super::nodes::list_json()
        .as_array()
        .cloned()
        .unwrap_or_default();
    items.extend(
        super::sinks::list_json()
            .as_array()
            .cloned()
            .unwrap_or_default(),
    );
    items.push(rhai_entry());
    items.push(export_entry());
    Value::Array(items)
}

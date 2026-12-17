//! The sandboxed Rhai code node (M48.C).
//!
//! One configured, immutable [`Engine`] (built once in a `OnceLock`) evaluates every
//! Rhai node: `import`/`eval` are disabled and `print`/`debug` are redirected to no-ops,
//! so a script cannot reach the host; operations, expression depth, call levels and
//! container sizes are bounded so a runaway script terminates with a runtime error
//! rather than hanging. Analyzer results cross the boundary as **plain Rhai maps and
//! arrays** (the shaped JSON view), not a custom type per `Family` — see `rhai_value`.
//!
//! A Rhai node's ports come from the **instance** (`AnalysisNode.params`):
//!
//! - `script` — Rhai source defining a single `fn` (or `fn main` if it also has helpers),
//!   or `scriptFile` — a path to a `.rhai` file whose contents are the script (exactly
//!   one of the two must be set).
//! - `inputs` — array of input port names, in the order the `fn` takes its parameters.
//! - `outputs` — object mapping each output port name to `{ family, axis }` (a serialized
//!   [`EdgeType`]). One output returns the value directly; several return a map keyed by
//!   the output port names.

use std::collections::HashSet;
use std::path::Path;
use std::sync::{Mutex, OnceLock};

use rhai::packages::Package;
use rhai::{Array, Dynamic, Engine, Map, Scope, AST};
use serde_json::{Map as JsonMap, Value};

use super::error::AnalysisGraphError;
use super::rhai_value::{dynamic_to_json, matches_family};
use super::EdgeType;

pub(super) use super::rhai_value::json_to_dynamic;

/// Resource bounds for one script evaluation (terminate-on-runaway).
const MAX_OPERATIONS: u64 = 1_000_000;
const MAX_EXPR_DEPTHS: usize = 64;
const MAX_CALL_LEVELS: usize = 64;
const MAX_STRING_SIZE: usize = 1 << 20;
const MAX_ARRAY_SIZE: usize = 1_000_000;
const MAX_MAP_SIZE: usize = 100_000;

/// Resource bounds for `print` / `debug` capture (one node evaluation).
const MAX_CONSOLE_LINES: usize = 256;
const MAX_CONSOLE_LINE_CHARS: usize = 1024;

/// One output port declared by a Rhai node instance.
#[derive(Debug, Clone)]
pub(super) struct RhaiOutputPort {
    pub name: String,
    pub edge_type: EdgeType,
}

/// A compiled Rhai node: its script AST, entry function, and instance-declared ports.
pub(super) struct RhaiNode {
    pub id: String,
    pub function: String,
    pub inputs: Vec<String>,
    /// Output ports in declaration (JSON key) order — alphabetical by name.
    pub outputs: Vec<RhaiOutputPort>,
    pub ast: AST,
}

impl RhaiNode {
    /// Parse and compile a `rhai` node's keyed params, failing on unknown keys, a bad
    /// script, or a signature that disagrees with the declared input ports.
    ///
    /// The script comes from either `script` (inline source) or `scriptFile` (a path to
    /// a `.rhai` file); exactly one must be set.
    pub(super) fn from_params(
        id: &str,
        params: &JsonMap<String, Value>,
        base_dir: Option<&Path>,
    ) -> Result<Self, AnalysisGraphError> {
        for key in params.keys() {
            if !matches!(key.as_str(), "script" | "scriptFile" | "inputs" | "outputs") {
                return Err(AnalysisGraphError::UnknownParam(format!(
                    "`{key}` (node '{id}', kind 'rhai')"
                )));
            }
        }
        let script = load_script(id, params, base_dir)?;
        let inputs = parse_inputs(id, params.get("inputs"))?;
        let outputs = parse_outputs(id, params.get("outputs"))?;
        let ast = engine()
            .compile(&script)
            .map_err(|error| AnalysisGraphError::Rhai(format!("node '{id}': {error}")))?;
        let function = entry_function(id, &ast, inputs.len())?;
        Ok(Self {
            id: id.to_string(),
            function,
            inputs,
            outputs,
            ast,
        })
    }
}

/// Resolve the Rhai source from `script` (inline) or `scriptFile` (a `.rhai` path,
/// relative to the project directory when not absolute).
fn load_script(
    id: &str,
    params: &JsonMap<String, Value>,
    base_dir: Option<&Path>,
) -> Result<String, AnalysisGraphError> {
    match (params.get("script"), params.get("scriptFile")) {
        (Some(_), Some(_)) => Err(bad(
            id,
            "`script` and `scriptFile` are mutually exclusive; supply exactly one",
        )),
        (Some(value), None) => Ok(value
            .as_str()
            .filter(|text| !text.trim().is_empty())
            .ok_or_else(|| bad(id, "`script` must be a non-empty string"))?
            .to_string()),
        (None, Some(value)) => {
            let path = value
                .as_str()
                .map(str::trim)
                .filter(|text| !text.is_empty())
                .ok_or_else(|| bad(id, "`scriptFile` must be a non-empty string path"))?;
            read_script_file(id, path, base_dir)
        }
        (None, None) => Err(bad(id, "one of `script` or `scriptFile` is required")),
    }
}

/// Read a `.rhai` script file. A missing/unreadable file is a clear error. A relative
/// path joins `base_dir` (the project directory) when one is known.
fn read_script_file(
    id: &str,
    path: &str,
    base_dir: Option<&Path>,
) -> Result<String, AnalysisGraphError> {
    let path_ref = std::path::Path::new(path);
    let has_rhai_ext = path_ref
        .extension()
        .and_then(|ext| ext.to_str())
        .is_some_and(|ext| ext.eq_ignore_ascii_case("rhai"));
    if !has_rhai_ext {
        return Err(bad(
            id,
            &format!("`scriptFile` must point to a `.rhai` file (got `{path}`)"),
        ));
    }
    let resolved = if path_ref.is_absolute() {
        path_ref.to_path_buf()
    } else if let Some(base) = base_dir {
        base.join(path_ref)
    } else {
        path_ref.to_path_buf()
    };
    let text = std::fs::read_to_string(&resolved).map_err(|error| {
        AnalysisGraphError::Rhai(format!(
            "node '{id}': could not read script file `{path}`: {error}"
        ))
    })?;
    if text.trim().is_empty() {
        return Err(bad(id, &format!("script file `{path}` is empty")));
    }
    Ok(text)
}

/// The process-wide sandboxed engine.
fn engine() -> &'static Engine {
    static ENGINE: OnceLock<Engine> = OnceLock::new();
    ENGINE.get_or_init(build_engine)
}

/// Build the immutable engine: standard language primitives, no host escape hatches,
/// bounded resources, and silent `print`/`debug`.
fn build_engine() -> Engine {
    let mut engine = Engine::new();
    // No module loading or dynamic eval — the two host-reach paths in a default engine.
    engine.disable_symbol("import");
    engine.disable_symbol("eval");
    // `print` / `debug` go to a bounded per-evaluation buffer, never the host console.
    engine.on_print(|message| push_console(message.to_string()));
    engine.on_debug(|message, source, position| {
        push_console(format!(
            "{} @ {position} > {message}",
            source.unwrap_or("unknown")
        ));
    });
    engine.set_max_operations(MAX_OPERATIONS);
    engine.set_max_expr_depths(MAX_EXPR_DEPTHS, MAX_EXPR_DEPTHS);
    engine.set_max_call_levels(MAX_CALL_LEVELS);
    engine.set_max_string_size(MAX_STRING_SIZE);
    engine.set_max_array_size(MAX_ARRAY_SIZE);
    engine.set_max_map_size(MAX_MAP_SIZE);
    // The bundled Rhai ecosystem packages (M48.L): scientific computing (statistics,
    // linear algebra, interpolation — without the file-reading `io` feature) and random
    // numbers. Both are pure compute, so the sandbox bounds above still apply.
    engine.register_global_module(rhai_rand::RandomPackage::new().as_shared_module());
    engine.register_global_module(rhai_sci::SciPackage::new().as_shared_module());
    engine
}

/// Parse `inputs`: an array of unique, non-empty port names (default `[]`).
fn parse_inputs(id: &str, value: Option<&Value>) -> Result<Vec<String>, AnalysisGraphError> {
    let Some(value) = value else {
        return Ok(Vec::new());
    };
    let items = value
        .as_array()
        .ok_or_else(|| bad(id, "`inputs` must be an array of strings"))?;
    let mut seen = HashSet::new();
    let mut inputs = Vec::with_capacity(items.len());
    for item in items {
        let name = item
            .as_str()
            .filter(|name| !name.is_empty())
            .ok_or_else(|| bad(id, "`inputs` must be an array of non-empty strings"))?;
        if !seen.insert(name) {
            return Err(bad(id, &format!("duplicate input port `{name}`")));
        }
        inputs.push(name.to_string());
    }
    Ok(inputs)
}

/// Parse `outputs`: a non-empty object of port name -> serialized [`EdgeType`].
fn parse_outputs(
    id: &str,
    value: Option<&Value>,
) -> Result<Vec<RhaiOutputPort>, AnalysisGraphError> {
    let entries = value.and_then(Value::as_object).ok_or_else(|| {
        bad(
            id,
            "`outputs` must be an object of port name -> { family, axis }",
        )
    })?;
    if entries.is_empty() {
        return Err(bad(id, "`outputs` must declare at least one output port"));
    }
    let mut outputs = Vec::with_capacity(entries.len());
    for (name, spec) in entries {
        if name.is_empty() {
            return Err(bad(id, "output port names must be non-empty"));
        }
        let edge_type: EdgeType = serde_json::from_value(spec.clone()).map_err(|error| {
            bad(
                id,
                &format!("output `{name}` needs `family` and `axis`: {error}"),
            )
        })?;
        outputs.push(RhaiOutputPort {
            name: name.clone(),
            edge_type,
        });
    }
    Ok(outputs)
}

/// Pick the script's entry function (`main`, or the only function) and check its arity.
fn entry_function(id: &str, ast: &AST, arity: usize) -> Result<String, AnalysisGraphError> {
    let functions: Vec<_> = ast.iter_functions().collect();
    let chosen = if let Some(main) = functions.iter().find(|function| function.name == "main") {
        main
    } else if functions.len() == 1 {
        &functions[0]
    } else {
        return Err(AnalysisGraphError::Rhai(format!(
            "node '{id}': script must define exactly one `fn` (or `fn main`)"
        )));
    };
    if chosen.params.len() != arity {
        return Err(AnalysisGraphError::Rhai(format!(
            "node '{id}': `fn {}` takes {} parameter(s) but the node declares {arity} input port(s)",
            chosen.name,
            chosen.params.len()
        )));
    }
    Ok(chosen.name.to_string())
}

/// The process-wide `print` / `debug` buffer for the evaluation in progress.
fn console_buffer() -> &'static Mutex<Vec<String>> {
    static CONSOLE: OnceLock<Mutex<Vec<String>>> = OnceLock::new();
    CONSOLE.get_or_init(|| Mutex::new(Vec::new()))
}

fn push_console(mut line: String) {
    if line.chars().count() > MAX_CONSOLE_LINE_CHARS {
        line = line.chars().take(MAX_CONSOLE_LINE_CHARS).collect();
        line.push('…');
    }
    let mut buffer = console_buffer()
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    if buffer.len() >= MAX_CONSOLE_LINES {
        buffer.remove(0);
    }
    buffer.push(line);
}

fn take_console() -> Vec<String> {
    let mut buffer = console_buffer()
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    std::mem::take(&mut *buffer)
}

/// Evaluate a compiled Rhai node over `inputs` (one per declared input port, in order),
/// returning the script's value and the `print` / `debug` lines it emitted.
pub(super) fn eval_dynamic(
    node: &RhaiNode,
    inputs: Array,
) -> Result<(Dynamic, Vec<String>), AnalysisGraphError> {
    let _ = take_console();
    let mut scope = Scope::new();
    let value = engine().call_fn::<Dynamic>(&mut scope, &node.ast, node.function.as_str(), inputs);
    let console = take_console();
    value
        .map(|value| (value, console))
        .map_err(|error| AnalysisGraphError::Rhai(format!("node '{}': {error}", node.id)))
}

/// Split the script's return into one JSON [`Value`] per declared output port and
/// check each against its declared `Family`.
///
/// One output port: the return is the value itself. Several: the return must be a map
/// keyed by the output port names (extra keys are ignored).
pub(super) fn collect_outputs(
    node: &RhaiNode,
    returned: Dynamic,
) -> Result<Vec<Value>, AnalysisGraphError> {
    if node.outputs.len() == 1 {
        let value = to_json(node, returned)?;
        check_family(node, &node.outputs[0], &value)?;
        return Ok(vec![value]);
    }
    if !returned.is_map() {
        return Err(AnalysisGraphError::RhaiOutput(format!(
            "node '{}': a script with {} outputs must return a map keyed by the output port names",
            node.id,
            node.outputs.len()
        )));
    }
    let map = returned.try_cast::<Map>().ok_or_else(|| {
        AnalysisGraphError::RhaiOutput(format!("node '{}': expected a map", node.id))
    })?;
    let mut values = Vec::with_capacity(node.outputs.len());
    for port in &node.outputs {
        let entry = map
            .iter()
            .find(|(key, _)| key.to_string() == port.name)
            .map(|(_, value)| value.clone())
            .ok_or_else(|| {
                AnalysisGraphError::RhaiOutput(format!(
                    "node '{}': returned map is missing output port `{}`",
                    node.id, port.name
                ))
            })?;
        let value = to_json(node, entry)?;
        check_family(node, port, &value)?;
        values.push(value);
    }
    Ok(values)
}

fn to_json(node: &RhaiNode, value: Dynamic) -> Result<Value, AnalysisGraphError> {
    dynamic_to_json(value)
        .map_err(|message| AnalysisGraphError::RhaiOutput(format!("node '{}': {message}", node.id)))
}

fn check_family(
    node: &RhaiNode,
    port: &RhaiOutputPort,
    value: &Value,
) -> Result<(), AnalysisGraphError> {
    if matches_family(value, port.edge_type.family) {
        return Ok(());
    }
    Err(AnalysisGraphError::RhaiOutput(format!(
        "node '{}': output `{}` is declared `{}` but the script returned {}",
        node.id,
        port.name,
        port.edge_type.family.as_ref(),
        describe(value)
    )))
}

fn describe(value: &Value) -> &'static str {
    match value {
        Value::Null => "null",
        Value::Bool(_) => "a boolean",
        Value::Number(_) => "a number",
        Value::String(_) => "a string",
        Value::Array(_) => "an array",
        Value::Object(_) => "an object",
    }
}

fn bad(id: &str, message: &str) -> AnalysisGraphError {
    AnalysisGraphError::BadParamValue(format!("node '{id}': {message}"))
}

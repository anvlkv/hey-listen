//! JSON-RPC 2.0 framing and the MCP method surface.
//!
//! Pure and transport-free: [`handle_message`] takes one newline-delimited message
//! and returns the response (or `None` for a notification), delegating `tools/call`
//! to a caller-supplied dispatcher. That keeps the protocol testable without a
//! running app, and keeps the Tauri-specific forwarding in [`super::server`].

use serde_json::{json, Value};

use super::tools::{self, McpTool};
use super::PROTOCOL_VERSION;

// JSON-RPC 2.0 error codes.
const PARSE_ERROR: i64 = -32700;
const INVALID_REQUEST: i64 = -32600;
const METHOD_NOT_FOUND: i64 = -32601;
const INVALID_PARAMS: i64 = -32602;

/// Handle one newline-delimited JSON-RPC message.
///
/// Returns the response object to write back, or `None` when the message is a
/// notification (which must not be answered).
pub fn handle_message(
    line: &str,
    dispatch: &mut dyn FnMut(&str, Value) -> Result<Value, String>,
) -> Option<Value> {
    let message: Value = match serde_json::from_str(line) {
        Ok(message) => message,
        Err(err) => {
            return Some(error_response(
                Value::Null,
                PARSE_ERROR,
                &format!("parse error: {err}"),
            ))
        }
    };

    let Some(object) = message.as_object() else {
        return Some(error_response(
            Value::Null,
            INVALID_REQUEST,
            "expected a JSON-RPC object",
        ));
    };

    // A message without `method` is a response/notification we do not expect.
    let method = object.get("method").and_then(Value::as_str)?;

    // A message without `id` is a notification: handle silently, never answer.
    if !object.contains_key("id") {
        return None;
    }
    let id = object.get("id").cloned().unwrap_or(Value::Null);
    let params = object.get("params").cloned().unwrap_or(Value::Null);

    match dispatch_method(method, &params, dispatch) {
        Ok(result) => Some(success_response(id, result)),
        Err((code, message)) => Some(error_response(id, code, &message)),
    }
}

/// Route one request to its handler.
fn dispatch_method(
    method: &str,
    params: &Value,
    dispatch: &mut dyn FnMut(&str, Value) -> Result<Value, String>,
) -> Result<Value, (i64, String)> {
    match method {
        "initialize" => Ok(initialize_result(params)),
        "ping" => Ok(json!({})),
        "tools/list" => Ok(json!({ "tools": tools::list() })),
        "tools/call" => call_tool(params, dispatch),
        // We advertise neither resources nor prompts; answer emptily for clients
        // that probe them anyway.
        "resources/list" => Ok(json!({ "resources": [] })),
        "resources/templates/list" => Ok(json!({ "resourceTemplates": [] })),
        "prompts/list" => Ok(json!({ "prompts": [] })),
        other => Err((METHOD_NOT_FOUND, format!("method not found: {other}"))),
    }
}

/// The `initialize` result: echo the client's protocol revision and advertise tools.
fn initialize_result(params: &Value) -> Value {
    let requested = params
        .get("protocolVersion")
        .and_then(Value::as_str)
        .filter(|version| !version.is_empty())
        .unwrap_or(PROTOCOL_VERSION);
    json!({
        "protocolVersion": requested,
        "capabilities": { "tools": { "listChanged": false } },
        "serverInfo": {
            "name": "hey-listen",
            "title": "Hey Listen",
            "version": env!("CARGO_PKG_VERSION"),
        },
        "instructions": "Drive the running Hey Listen project: open a source, run analysis \
                         tools, edit the filter/synth graphs, preview playback, and save/load \
                         projects. Start with `get_state` (source, analysis window, params, open \
                         tabs, project, and the server mode/version). Use `list_projects` with the \
                         optional `target` argument to address a specific project window. Call \
                         `list_analyzers` for \
                         the ids and `get_analyzer` before guessing option keys, ranges, or \
                         summary keys. For a quick answer run `run_analysis` with \
                         `summaryOnly: true`; the default result is compact (its previews keep \
                         `previewRecords` records, default 5, at most 50), and `includeData` \
                         returns raw arrays (`maxPoints` requires `includeData: true` and thins \
                         series **and matrix** arrays, \
                         keeping first/last points; it never thins event or note lists, so it is \
                         safe — just useless — for `noteMetrics`/`onsets`; `axis: \"compact\"` \
                         replaces a `times` array with `{ start, hop, length, end }`). Set \
                         `display: false` and `transient: true` for sweeps that must not move the \
                         user's window or persist overrides. To find sound events use \
                         `frameRms` plus `noteMetrics` (gated spans), not `onsets` / \
                         `spectralFlux` (ungated spectral-flux peaks). Gate a series with \
                         `gateDb` (0 = off) to exclude background frames; `noteMetrics` can \
                         group spans into `syllables` with `syllableGapMs`. Trust measured \
                         rates only when `voicedFrames` / `f0Reliable` (pitch) or `fmReliable` \
                         (FM modulation) say so, and remember `harmonicRatio` is max \
                         autocorrelation, not HNR in dB. Tool calls are serialized \
                         per window, but shared params/window still persist unless transient. \
                         Comparisons: call `compare_analysis` with the same `tool` on both \
                         sides — with the app, `with` is another project's label from \
                         `list_projects`; headless, `with` is the reference project's `.heyl` \
                         path (the session's project is A, the file's saved setup is B). \
                         In the app, `open_project_window { path }` opens the reference as a \
                         second window and returns the label to pass as `with`. \
                         `saved: true` reuses the last stored reference. The comparison is \
                         stored in the owner, so `save_project` writes it (the app reopens it \
                         as a compare tab) — no need to fetch the Hey Listen sources or to \
                         shell out to the CLI. `save_project` also restores `openTools` as \
                         analyzer tabs. \
                         For many files use the app binary's batch CLI (`hey-listen analyze \
                         FILE -t ID`, JSONL on stdout); for many windows in one file use one \
                         headless session or `analyze --windows FILE`. When no app is running \
                         this server runs \
                         headless: it also supports `save_project` / `open_project` / \
                         `new_project` (source + setup + annotations + openTools; no Workbench layout) \
                         plus the compute tools, including `compare_analysis` against a project \
                         file.",
    })
}

/// `tools/call`: run the requested tool and wrap its result (or error) as MCP content.
///
/// A tool failure is returned as a *successful* `CallToolResult` with `isError`, so
/// the agent sees the message in the conversation instead of a transport error.
fn call_tool(
    params: &Value,
    dispatch: &mut dyn FnMut(&str, Value) -> Result<Value, String>,
) -> Result<Value, (i64, String)> {
    let name = params
        .get("name")
        .and_then(Value::as_str)
        .map(str::to_string)
        .ok_or((INVALID_PARAMS, "tools/call requires a `name`".to_string()))?;
    let arguments = params
        .get("arguments")
        .cloned()
        .unwrap_or_else(|| json!({}));

    match dispatch(&name, arguments) {
        Ok(value) => Ok(call_result(&name, value, false)),
        Err(message) => Ok(call_result(&name, Value::String(message), true)),
    }
}

/// Shape a tool's return value as a `CallToolResult`.
///
/// Objects also carry `structuredContent` (the 2025-06-18 revision) alongside the
/// human-readable text, so newer clients can read the typed payload directly. The
/// revision requires `structuredContent` to be an **object**, so an array-valued tool
/// (the catalog/enumerations) is wrapped under its natural key instead of being dropped.
fn call_result(tool: &str, value: Value, is_error: bool) -> Value {
    let text = match &value {
        Value::String(text) => text.clone(),
        other => serde_json::to_string_pretty(other).unwrap_or_else(|_| other.to_string()),
    };
    let mut result = json!({
        "content": [ { "type": "text", "text": text } ],
        "isError": is_error,
    });
    if !is_error {
        match value {
            Value::Object(object) => result["structuredContent"] = Value::Object(object),
            Value::Array(items) => {
                if let Some(key) = structured_array_key(tool) {
                    result["structuredContent"] = json!({ key: Value::Array(items) });
                }
            }
            _ => {}
        }
    }
    result
}

/// The object key an array-valued tool's payload is wrapped under, so `list_analyzers`
/// and the device/process enumerations are readable via `structuredContent` too.
fn structured_array_key(tool: &str) -> Option<&'static str> {
    match tool.parse::<McpTool>().ok()? {
        McpTool::ListAnalyzers => Some("analyzers"),
        McpTool::ListNodes => Some("nodes"),
        McpTool::ListOutputDevices | McpTool::ListInputDevices => Some("devices"),
        McpTool::ListProcesses => Some("processes"),
        _ => None,
    }
}

fn success_response(id: Value, result: Value) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "result": result })
}

fn error_response(id: Value, code: i64, message: &str) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "error": { "code": code, "message": message } })
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A dispatcher that echoes its arguments back, so tests can observe forwarding.
    fn echo(tool: &str, arguments: Value) -> Result<Value, String> {
        if tool == "boom" {
            return Err("something went wrong".to_string());
        }
        Ok(json!({ "tool": tool, "arguments": arguments }))
    }

    fn call(message: Value) -> Value {
        let line = message.to_string();
        handle_message(&line, &mut echo).expect("expected a response")
    }

    #[test]
    fn initialize_echoes_the_requested_protocol_version() {
        let response = call(json!({
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": { "protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {} },
        }));
        assert_eq!(response["id"], 1);
        assert_eq!(response["result"]["protocolVersion"], "2024-11-05");
        assert_eq!(response["result"]["serverInfo"]["name"], "hey-listen");
        assert!(response["result"]["capabilities"]["tools"].is_object());
    }

    #[test]
    fn initialize_falls_back_without_a_requested_version() {
        let response = call(json!({ "jsonrpc": "2.0", "id": 1, "method": "initialize" }));
        assert_eq!(response["result"]["protocolVersion"], PROTOCOL_VERSION);
    }

    #[test]
    fn tools_list_exposes_the_catalog() {
        let response = call(json!({ "jsonrpc": "2.0", "id": 2, "method": "tools/list" }));
        let names: Vec<&str> = response["result"]["tools"]
            .as_array()
            .unwrap()
            .iter()
            .map(|tool| tool["name"].as_str().unwrap())
            .collect();
        assert!(names.contains(&"get_state"));
        assert!(names.contains(&"run_analysis"));
        assert!(names.contains(&"set_filter_graph"));
        // Every tool carries a description and an input schema.
        for tool in response["result"]["tools"].as_array().unwrap() {
            assert!(tool["description"].as_str().is_some_and(|d| !d.is_empty()));
            assert_eq!(tool["inputSchema"]["type"], "object");
        }
    }

    #[test]
    fn tools_call_forwards_arguments_and_wraps_the_result() {
        let response = call(json!({
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": { "name": "open_audio_file", "arguments": { "path": "/tmp/a.wav" } },
        }));
        assert_eq!(response["result"]["isError"], false);
        assert_eq!(
            response["result"]["structuredContent"]["arguments"]["path"],
            "/tmp/a.wav"
        );
        assert_eq!(response["result"]["content"][0]["type"], "text");
    }

    #[test]
    fn tools_call_wraps_an_array_payload_under_its_key() {
        // `structuredContent` must be an object (2025-06-18), so the array-valued tools
        // expose their list under its natural key instead of only as text.
        let mut dispatch = |tool: &str, _arguments: Value| -> Result<Value, String> {
            assert_eq!(tool, "list_analyzers");
            Ok(json!([{ "id": "spectrum" }]))
        };
        let response = handle_message(
            &json!({
                "jsonrpc": "2.0",
                "id": 6,
                "method": "tools/call",
                "params": { "name": "list_analyzers", "arguments": {} },
            })
            .to_string(),
            &mut dispatch,
        )
        .expect("expected a response");
        assert_eq!(response["result"]["isError"], false);
        assert_eq!(
            response["result"]["structuredContent"]["analyzers"][0]["id"],
            "spectrum"
        );
    }

    #[test]
    fn tools_call_reports_a_failure_as_an_error_result() {
        let response = call(json!({
            "jsonrpc": "2.0",
            "id": 4,
            "method": "tools/call",
            "params": { "name": "boom", "arguments": {} },
        }));
        assert_eq!(response["result"]["isError"], true);
        assert_eq!(
            response["result"]["content"][0]["text"],
            "something went wrong"
        );
    }

    #[test]
    fn tools_call_requires_a_name() {
        let response = call(json!({ "jsonrpc": "2.0", "id": 5, "method": "tools/call" }));
        assert_eq!(response["error"]["code"], INVALID_PARAMS);
    }

    #[test]
    fn notifications_are_not_answered() {
        assert!(handle_message(
            &json!({ "jsonrpc": "2.0", "method": "notifications/initialized" }).to_string(),
            &mut echo,
        )
        .is_none());
    }

    #[test]
    fn ping_returns_an_empty_result() {
        let response = call(json!({ "jsonrpc": "2.0", "id": 6, "method": "ping" }));
        assert_eq!(response["result"], json!({}));
    }

    #[test]
    fn unknown_methods_are_rejected() {
        let response = call(json!({ "jsonrpc": "2.0", "id": 7, "method": "nope" }));
        assert_eq!(response["error"]["code"], METHOD_NOT_FOUND);
    }

    #[test]
    fn invalid_json_is_a_parse_error() {
        let response = handle_message("{not json", &mut echo).unwrap();
        assert_eq!(response["error"]["code"], PARSE_ERROR);
        assert_eq!(response["id"], Value::Null);
    }

    /// The `initialize` guidance must describe the `maxPoints` contract that is actually
    /// delivered: series **and matrix** arrays are thinned, event/note lists never are
    /// (audit P3).
    #[test]
    fn instructions_describe_the_max_points_contract() {
        let instructions = initialize_result(&json!({}))["instructions"]
            .as_str()
            .expect("instructions")
            .to_string();
        assert!(
            instructions.contains("never thins")
                && instructions.contains("matrix")
                && instructions.contains("`maxPoints` requires `includeData: true`"),
            "stale maxPoints guidance: {instructions}"
        );
        assert!(!instructions.contains("thins series only"));
    }

    /// `decimatable` mirrors the family: the event/note **lists** survive `maxPoints`, so
    /// only the families without a thinnable array (notes, scalars) report `false`.
    #[test]
    fn decimatable_mirrors_the_result_family() {
        use crate::audio::analyzers::{family_of, AnalyzerId, Family};
        use strum::IntoEnumIterator;

        for id in AnalyzerId::iter() {
            let family = family_of(id);
            let detail = crate::audio::analyzers::detail(id).expect("catalog detail");
            assert_eq!(detail["decimatable"], family.decimatable(), "{id}");
            if matches!(family, Family::Notes | Family::Scalar) {
                assert_eq!(detail["decimatable"], false, "{id}");
            }
        }
    }
}

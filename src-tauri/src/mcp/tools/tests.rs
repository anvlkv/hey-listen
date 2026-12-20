//! Catalog coverage: every tool is titled and annotated, and `get_analyzer` agrees
//! with `list_analyzers` (M21).

use serde_json::{Map, Value};

use crate::audio::analyzers;

/// One list, one place: every `McpTool` variant has exactly one catalog entry, and the
/// catalog has no entry the enum does not name.
#[test]
fn the_catalog_lists_every_tool_id_once() {
    use strum::IntoEnumIterator;
    let tools = super::list();
    let names: Vec<&str> = tools
        .iter()
        .filter_map(|tool| tool["name"].as_str())
        .collect();
    for id in super::McpTool::iter() {
        let hits = names.iter().filter(|name| **name == id.as_ref()).count();
        assert_eq!(hits, 1, "{id}: expected one catalog entry, found {hits}");
    }
    assert_eq!(names.len(), super::McpTool::iter().count());
}

/// Visibility is fixed by the execution backend, never a tool parameter: no tool schema
/// may expose `follow` or `visibility` (M49 invariant).
#[test]
fn no_schema_exposes_follow_or_visibility() {
    for tool in super::list() {
        let name = tool["name"].as_str().unwrap_or("");
        for key in ["follow", "visibility"] {
            let exposed = tool["inputSchema"]["properties"]
                .as_object()
                .is_some_and(|properties| properties.contains_key(key));
            assert!(!exposed, "{name}: schema exposes `{key}`");
        }
    }
}

/// The enum- and range-carrying schemas are generated from the Rust tables, not restated.
#[test]
fn schemas_are_generated_from_the_rust_tables() {
    use crate::audio::analyzers::AnalyzerId;
    use strum::VariantNames;

    let tools = super::list();
    let find = |name: &str| tools.iter().find(|tool| tool["name"] == name).unwrap();
    for (name, key) in [
        ("run_analysis", "tool"),
        ("get_analyzer", "id"),
        ("set_tool_options", "tool"),
        ("compare_analysis", "tool"),
        ("export_analysis", "tool"),
        ("export_chart", "tool"),
    ] {
        assert_eq!(
            find(name)["inputSchema"]["properties"][key]["enum"],
            serde_json::json!(AnalyzerId::VARIANTS),
            "{name}.{key}"
        );
    }
    // The shared-params schema carries every key from the analysis-graph table, with a
    // range where the table declares one.
    let shared = &find("set_shared_params")["inputSchema"]["properties"]["params"];
    let defs = crate::audio::analysis_graph::shared_params();
    assert_eq!(shared["properties"].as_object().unwrap().len(), defs.len());
    for def in &defs {
        assert!(
            !shared["properties"][def.key].is_null(),
            "{}: missing from the schema",
            def.key
        );
        if let Some(min) = def.min {
            assert_eq!(shared["properties"][def.key]["minimum"], min, "{}", def.key);
        }
    }
}

#[test]
fn every_tool_has_a_title_and_annotations() {
    let tools = super::list();
    assert!(!tools.is_empty());
    for tool in tools {
        let name = tool["name"].as_str().unwrap_or("");
        assert!(!name.is_empty());
        assert!(
            tool["title"]
                .as_str()
                .is_some_and(|title| !title.is_empty()),
            "{name}: no title"
        );
        for hint in [
            "readOnlyHint",
            "destructiveHint",
            "idempotentHint",
            "openWorldHint",
        ] {
            assert!(
                tool["annotations"][hint].is_boolean(),
                "{name}: missing {hint}"
            );
        }
    }
}

#[test]
fn tool_names_are_unique() {
    let tools = super::list();
    let mut names: Vec<&str> = tools
        .iter()
        .filter_map(|tool| tool["name"].as_str())
        .collect();
    let count = names.len();
    names.sort_unstable();
    names.dedup();
    assert_eq!(names.len(), count, "a tool name is registered twice");
}

#[test]
fn observe_tools_are_read_only_and_replacing_tools_are_destructive() {
    let tools = super::list();
    let find = |name: &str| tools.iter().find(|tool| tool["name"] == name).unwrap();
    for name in [
        "get_state",
        "list_analyzers",
        "get_analyzer",
        "list_nodes",
        "get_node",
        "get_annotation",
    ] {
        assert_eq!(find(name)["annotations"]["readOnlyHint"], true, "{name}");
    }
    for name in ["open_audio_file", "open_project", "new_project"] {
        assert_eq!(find(name)["annotations"]["destructiveHint"], true, "{name}");
    }
    assert_eq!(find("run_analysis")["annotations"]["readOnlyHint"], false);
    assert_eq!(find("run_analysis")["annotations"]["idempotentHint"], true);
}

#[test]
fn run_analysis_is_not_destructive_and_compare_is_read_only() {
    let tools = super::list();
    let find = |name: &str| tools.iter().find(|tool| tool["name"] == name).unwrap();
    assert_eq!(
        find("compare_analysis")["annotations"]["readOnlyHint"],
        true
    );
    let schema = &find("compare_analysis")["inputSchema"];
    // `saved: true` needs no reference project, so only `tool` is required.
    assert_eq!(schema["required"], serde_json::json!(["tool"]));
    assert_eq!(schema["properties"]["saved"]["type"], "boolean");
    // Every tool carries the shared `target` property (multi-project addressing).
    assert_eq!(schema["properties"]["target"]["type"], "string");
}

#[test]
fn open_tool_position_matches_dockviews_directions() {
    let tools = super::list();
    let tool = tools
        .iter()
        .find(|tool| tool["name"] == "open_tool")
        .expect("open_tool is registered");
    // `openTool` (`state/workbench.ts`) forwards these spellings to dockview verbatim.
    let position = &tool["inputSchema"]["properties"]["position"];
    assert_eq!(
        position["properties"]["direction"]["enum"],
        serde_json::json!(["within", "left", "right", "above", "below"])
    );
    assert_eq!(position["properties"]["referenceGroup"]["type"], "string");
    // Placement is optional: the default stays a tab in the main group.
    assert_eq!(tool["inputSchema"]["required"], serde_json::json!(["tool"]));
}

#[test]
fn open_project_window_is_non_destructive_and_requires_a_path() {
    let tools = super::list();
    let tool = tools
        .iter()
        .find(|tool| tool["name"] == "open_project_window")
        .expect("the window tool is registered");
    assert_eq!(tool["annotations"]["destructiveHint"], false);
    assert_eq!(tool["annotations"]["idempotentHint"], true);
    assert_eq!(tool["inputSchema"]["required"], serde_json::json!(["path"]));
    // Every tool carries the shared `target` property (multi-project addressing).
    assert_eq!(
        tool["inputSchema"]["properties"]["target"]["type"],
        "string"
    );
}

#[test]
fn get_analyzer_agrees_with_list_analyzers() {
    for item in analyzers::list() {
        let id: crate::audio::analyzers::AnalyzerId = item["id"].as_str().unwrap().parse().unwrap();
        let detail = analyzers::detail(id).expect("every listed analyzer has detail");
        assert_eq!(detail["title"], item["title"], "{id}");
        assert_eq!(detail["section"], item["section"], "{id}");
        assert_eq!(detail["keywords"], item["keywords"], "{id}");
        assert!(
            detail["about"]
                .as_str()
                .is_some_and(|about| !about.is_empty()),
            "{id}: no about copy"
        );
        assert!(
            detail["summaryKeys"]
                .as_array()
                .is_some_and(|keys| !keys.is_empty()),
            "{id}: no summary keys"
        );

        // The compact list map is exactly the detail's key → default pairs.
        let mut defaults = Map::new();
        for option in detail["options"].as_array().unwrap() {
            let key = option["key"].as_str().unwrap().to_string();
            for field in ["label", "min", "max", "step", "help"] {
                assert!(!option[field].is_null(), "{id}.{key}: no {field}");
            }
            assert!(option["unit"].is_string() || option["unit"].is_null());
            defaults.insert(key, option["default"].clone());
        }
        assert_eq!(Value::Object(defaults), item["options"], "{id}");
    }
}

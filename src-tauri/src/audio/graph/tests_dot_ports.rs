//! DOT port-naming tests: multi-port round-trip, compass-letter quoting, and the
//! errors raised when a port is missing or unknown (split out of `tests_dot`).

use super::{dot, GraphEdge, GraphError, GraphNode, GraphSpec};

#[test]
fn a_multi_port_graph_round_trips() {
    let spec = GraphSpec {
        nodes: vec![
            GraphNode {
                id: "in".to_string(),
                kind: "input".to_string(),
                params: vec![],
                subgraph: None,
            },
            GraphNode {
                id: "lp".to_string(),
                kind: "lowpass_cv".to_string(),
                params: vec![],
                subgraph: None,
            },
            GraphNode {
                id: "out".to_string(),
                kind: "output".to_string(),
                params: vec![],
                subgraph: None,
            },
        ],
        edges: vec![
            GraphEdge {
                from: "in".to_string(),
                from_port: 0,
                to: "lp".to_string(),
                to_port: 0,
            },
            GraphEdge {
                from: "lp".to_string(),
                from_port: 0,
                to: "out".to_string(),
                to_port: 0,
            },
        ],
    };
    let text = dot::emit(&spec).unwrap();
    assert!(text.contains("lp [kind=\"lowpass_cv\""));
    assert!(text.contains("label=\"<audio> audio | <cut> cut | <Q> Q | <out> out\""));
    assert!(text.contains("in -> lp:audio"));
    let parsed = dot::parse(&text).unwrap();
    assert_eq!(parsed.edges[0].to_port, 0);
    assert_eq!(parsed.edges[1].from_port, 0);
    assert_eq!(dot::emit(&parsed).unwrap(), text);
}

#[test]
fn compass_initial_ports_round_trip_quoted() {
    // A port name beginning with a compass letter (`cut`, `center`, `coef`) is quoted on
    // emit; unquoted, the parser dropped the letter and node `ut` had no kind.
    use super::tests::{edge_to, node};
    for (kind, name) in [
        ("lowpass_cv", "cut"),
        ("resonator_cv", "center"),
        ("schroeder_cv", "coef"),
    ] {
        let spec = GraphSpec {
            nodes: vec![node("ctl", "dc", &[]), node("fx", kind, &[])],
            edges: vec![edge_to("ctl", 0, "fx", 1)],
        };
        let text = dot::emit(&spec).unwrap();
        assert!(
            text.contains(&format!("ctl -> fx:\"{name}\"")),
            "{kind}: {text}"
        );
        let parsed = dot::parse(&text).unwrap();
        assert_eq!(parsed.edges[0].to, "fx", "{kind}");
        assert_eq!(parsed.edges[0].to_port, 1, "{kind}");
        assert_eq!(dot::emit(&parsed).unwrap(), text, "{kind}");
    }
}

#[test]
fn non_compass_ports_emit_unquoted() {
    // The fixture format pins `split:L -> join:L` unquoted; only compass-initial names
    // are quoted (see `compass_initial_ports_round_trip_quoted`). This guards the S4
    // DOT interchange so a broad re-quote cannot silently churn the exported form.
    use super::tests::{edge_to, node};
    let spec = GraphSpec {
        nodes: vec![node("width", "split", &[]), node("fold", "join", &[])],
        edges: vec![edge_to("width", 0, "fold", 0)],
    };
    let text = dot::emit(&spec).unwrap();
    assert!(text.contains("width:L -> fold:L"), "{text}");
    assert!(!text.contains(":\"L\""), "unexpected quoting: {text}");
}

#[test]
fn ports_must_be_named_on_multi_port_nodes() {
    let text = r#"digraph { a [kind="sine"]; b [kind="lowpass_cv", label="<audio> audio | <cut> cut | <Q> Q | <out> out"]; a -> b; }"#;
    assert!(matches!(
        dot::parse(text).unwrap_err(),
        GraphError::MissingPort(_)
    ));

    let unknown = r#"digraph { a [kind="sine"]; b [kind="lowpass_cv", label="<audio> audio | <cut> cut | <Q> Q | <out> out"]; a -> b:zzz; }"#;
    let err = dot::parse(unknown).unwrap_err();
    assert!(matches!(err, GraphError::UnknownPort(_)));

    let bad_label = r#"digraph { b [kind="lowpass_cv", label="<audio> audio"]; }"#;
    assert!(matches!(
        dot::parse(bad_label).unwrap_err(),
        GraphError::BadLabel(_)
    ));
}

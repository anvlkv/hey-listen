//! Errors produced while validating or running an analysis graph (M48.B.4).

/// An analysis-graph validation or compute failure, mirroring [`GraphError`]'s style.
///
/// [`GraphError`]: crate::audio::graph::GraphError
#[derive(Debug, thiserror::Error)]
pub enum AnalysisGraphError {
    #[error("unknown node kind: {0}")]
    UnknownKind(String),
    #[error("the node '{0}' has no kind attribute")]
    MissingKind(String),
    #[error("the node '{0}' is declared more than once")]
    DuplicateNode(String),
    #[error("unknown port: {0}")]
    UnknownPort(String),
    #[error("unknown parameter for this node kind: {0}")]
    UnknownParam(String),
    #[error("invalid graph JSON: {0}")]
    InvalidGraph(String),
    #[error("DOT syntax error: {0}")]
    DotSyntax(String),
    #[error("the record label does not match the node's ports: {0}")]
    BadLabel(String),
    #[error("a parameter value is not valid: {0}")]
    BadParamValue(String),
    #[error("a parameter is outside its range: {0}")]
    ParamOutOfRange(String),
    #[error("an edge references the unknown node '{0}'")]
    UnknownNode(String),
    #[error("an edge uses an invalid port: {0}")]
    BadEdge(String),
    #[error("two connections feed the same input ({0}); each input takes one source")]
    InputConflict(String),
    #[error("the graph contains a connection cycle")]
    Cycle,
    #[error("analysis failed: {0}")]
    Analysis(String),
    #[error("rhai script error: {0}")]
    Rhai(String),
    #[error("rhai output does not match its declared type: {0}")]
    RhaiOutput(String),
    #[error("an edge connects mismatched types: {0}")]
    TypeMismatch(String),
}

// `tauri` command errors must be `Serialize`; surface the human-readable message.
serialize_error_as_string!(AnalysisGraphError);

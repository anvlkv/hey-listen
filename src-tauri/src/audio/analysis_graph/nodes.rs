//! The generated analyzer-node catalog for analysis graphs (M48.B).
//!
//! One node kind per [`AnalyzerId`], **derived** from the one analyzer catalog
//! (`ANALYZERS`, `family_of`, `analyzer_axis`, per-tool option metadata) rather than
//! a second hand-written list. Every analyzer node has **zero data inputs** and a
//! typed output: a single port named [`OUT_PORT`], except `noteMetrics`, whose
//! distinct sub-results get one port each (`notes`, `gaps`, `syllables`).
//!
//! The accessors mirror the audio node catalog (`audio::graph::nodes`): [`all`],
//! [`node`], [`record_ports`], [`record_label`], [`list_json`], [`detail_json`].

use serde::Serialize;

use crate::audio::analyzers::{family_of, AnalyzerId, AnalyzerInfo, Family, Section, ANALYZERS};

use super::params::{params_for, AnalysisParamDef};
use super::{analyzer_axis, EdgeType};

/// The output port name of a single-output analyzer node.
///
/// A multi-port kind (`noteMetrics`) has no `out` port: its ports are the named
/// sub-results instead.
pub const OUT_PORT: &str = "out";

/// One analyzer node kind: a palette entry, its typed output ports and its keyed
/// parameter metadata. Sibling to the audio [`NodeDef`](crate::audio::graph::NodeDef)
/// because analyzer params are mixed-type (see [`AnalysisParamDef`]).
#[derive(Debug, Clone, Serialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AnalysisNodeDef {
    pub kind: &'static str,
    pub label: &'static str,
    /// The analyzer's Sidebar section (the palette group), reused from the catalog.
    pub category: Section,
    /// Analyzer knobs are params, not ports; a visualizer sink declares its one typed
    /// input here.
    pub input_ports: Vec<AnalysisPortDef>,
    pub output_ports: Vec<AnalysisPortDef>,
    pub params: Vec<AnalysisParamDef>,
    /// The analyzer's one-line description.
    pub hint: &'static str,
}

/// One port: a stable port name and the typed edge it carries.
#[derive(Debug, Clone, Serialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AnalysisPortDef {
    pub name: &'static str,
    pub edge_type: EdgeType,
}

fn port(name: &'static str, family: Family, id: AnalyzerId) -> AnalysisPortDef {
    AnalysisPortDef {
        name,
        edge_type: EdgeType {
            family,
            axis: analyzer_axis(id),
        },
    }
}

/// The forced output ports of an analyzer node.
///
/// One port (`out`) typed `family_of(id)` + `analyzer_axis(id)` for every analyzer;
/// `noteMetrics` additionally exposes its distinct sub-results, one per `NoteMetricsResult`
/// field: `notes` (the full `NoteMetric` records, `Family::Notes`), `gaps` (the
/// `GapMetric` spans, `Family::Events`) and `syllables` (the optional `SyllableMetric`
/// groups, `Family::Notes`).
fn output_ports(id: AnalyzerId) -> Vec<AnalysisPortDef> {
    match id {
        AnalyzerId::NoteMetrics => vec![
            port("notes", Family::Notes, id),
            port("gaps", Family::Events, id),
            port("syllables", Family::Notes, id),
        ],
        _ => vec![port(OUT_PORT, family_of(id), id)],
    }
}

fn def_from(info: &'static AnalyzerInfo) -> AnalysisNodeDef {
    let id = info.id;
    let kind: &'static str = id.into();
    AnalysisNodeDef {
        kind,
        label: info.title,
        category: info.section,
        input_ports: Vec::new(),
        output_ports: output_ports(id),
        params: params_for(id),
        hint: info.description,
    }
}

/// Every analyzer node kind, in Sidebar (catalog) order.
pub fn all() -> &'static [AnalysisNodeDef] {
    static NODES: std::sync::OnceLock<Vec<AnalysisNodeDef>> = std::sync::OnceLock::new();
    NODES.get_or_init(|| ANALYZERS.iter().map(|info| def_from(info)).collect())
}

/// One catalog entry by kind (the analyzer id string).
pub fn node(kind: &str) -> Option<&'static AnalysisNodeDef> {
    all().iter().find(|def| def.kind == kind)
}

/// The record-label port order for a multi-port kind: **inputs then outputs**, the
/// order the DOT parser expects in `label="<a> a | …"`. `None` for a single-port kind
/// (which emits no label) — i.e. every analyzer except `noteMetrics`.
pub fn record_ports(def: &AnalysisNodeDef) -> Option<Vec<&'static str>> {
    (def.input_ports.len() > 1 || def.output_ports.len() > 1).then(|| {
        def.input_ports
            .iter()
            .chain(def.output_ports.iter())
            .map(|port| port.name)
            .collect()
    })
}

/// The exact `label=` value a multi-port kind's DOT record needs, or `None` when it has
/// at most one port.
pub fn record_label(def: &AnalysisNodeDef) -> Option<String> {
    record_ports(def).map(|ports| {
        ports
            .iter()
            .map(|port| format!("<{port}> {port}"))
            .collect::<Vec<_>>()
            .join(" | ")
    })
}

/// The catalog as the JSON shape `list_nodes` reports.
pub fn list_json() -> serde_json::Value {
    serde_json::to_value(all()).unwrap_or(serde_json::Value::Null)
}

/// One catalog entry plus its record-label contract (`recordPorts` / `labelTemplate`),
/// the JSON shape both analyzer and sink `detail_json` return.
pub(super) fn with_record_contract(def: &AnalysisNodeDef) -> Option<serde_json::Value> {
    let mut node = serde_json::to_value(def).ok()?;
    if let serde_json::Value::Object(map) = &mut node {
        map.insert(
            "recordPorts".into(),
            serde_json::to_value(record_ports(def).unwrap_or_default()).ok()?,
        );
        map.insert(
            "labelTemplate".into(),
            serde_json::to_value(record_label(def)).ok()?,
        );
    }
    Some(node)
}

/// One kind's detail: the catalog entry plus the record-label contract
/// (`recordPorts` / `labelTemplate`), mirroring the audio catalog's `detail_json`.
pub fn detail_json(kind: &str) -> Option<serde_json::Value> {
    with_record_contract(node(kind)?)
}

#[cfg(test)]
mod tests {
    use std::collections::HashSet;
    use std::str::FromStr;

    use strum::IntoEnumIterator;

    use super::*;

    /// Every `AnalyzerId` has a node kind whose primary output has the
    /// `family_of`/`analyzer_axis` edge type and whose `kind` round-trips the id.
    #[test]
    fn every_analyzer_has_an_analysis_node() {
        for id in AnalyzerId::iter() {
            let kind = id.to_string();
            let def = node(&kind).unwrap_or_else(|| panic!("missing analysis node {kind}"));
            let expected = EdgeType {
                family: family_of(id),
                axis: analyzer_axis(id),
            };
            assert!(
                def.output_ports.iter().any(|p| p.edge_type == expected),
                "{kind}: no output port typed {expected:?}"
            );
            assert!(
                def.output_ports
                    .iter()
                    .all(|p| p.edge_type.axis == analyzer_axis(id)),
                "{kind}: output axis drift"
            );
            assert!(
                def.input_ports.is_empty(),
                "{kind}: analyzers take no inputs"
            );

            let parsed = AnalyzerId::from_str(def.kind)
                .unwrap_or_else(|_| panic!("{} is not an AnalyzerId", def.kind));
            assert_eq!(parsed, id);
            assert_eq!(parsed.to_string(), def.kind);

            let mut keys = HashSet::new();
            for param in &def.params {
                assert!(
                    keys.insert(param.key),
                    "{kind}: duplicate param key {}",
                    param.key
                );
            }
        }
        assert_eq!(all().len(), AnalyzerId::iter().count());
    }

    #[test]
    fn note_metrics_exposes_its_sub_result_ports() {
        let def = node("noteMetrics").expect("noteMetrics node");
        let ports: Vec<&str> = def.output_ports.iter().map(|p| p.name).collect();
        assert_eq!(ports, ["notes", "gaps", "syllables"]);
        assert_eq!(record_ports(def), Some(vec!["notes", "gaps", "syllables"]));
        assert_eq!(
            record_label(def).as_deref(),
            Some("<notes> notes | <gaps> gaps | <syllables> syllables")
        );
    }

    #[test]
    fn single_output_nodes_need_no_record_label() {
        let def = node("levels").expect("levels node");
        assert_eq!(def.output_ports.len(), 1);
        assert_eq!(def.output_ports[0].name, OUT_PORT);
        assert!(record_ports(def).is_none());
        assert!(record_label(def).is_none());
    }

    #[test]
    fn catalog_json_carries_the_record_contract() {
        let items = list_json();
        let items = items.as_array().expect("an array");
        assert_eq!(items.len(), all().len());
        let detail = detail_json("noteMetrics").expect("noteMetrics detail");
        assert_eq!(
            detail["recordPorts"],
            serde_json::json!(["notes", "gaps", "syllables"])
        );
        assert!(detail["labelTemplate"].is_string());
        assert!(detail_json("nope").is_none());
    }
}

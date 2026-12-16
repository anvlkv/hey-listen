//! The edge type lattice for analysis graphs (M48.A).
//!
//! [`Family`] is the primary edge type (read from
//! [`crate::audio::analyzers::family_of`]); [`Axis`] refines what a result dimension
//! means so a visualizer can label its axes truthfully.

use serde::{Deserialize, Serialize};

use crate::audio::analyzers::Family;

crate::id_enum! {
    [serde::Serialize, serde::Deserialize]
    [serde(rename_all = "camelCase")]
    /// What a result dimension means, so a visualizer can label its axes truthfully (M36).
    pub enum Axis {
        Time,
        Frequency,
        Band,
        Channel,
        Bin,
        Index,
        Scalar,
    }
}

/// The data type carried on an analysis edge: a result's shape plus its dimension
/// meaning.
#[derive(Debug, Clone, PartialEq, Deserialize, Serialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct EdgeType {
    pub family: Family,
    pub axis: Axis,
}

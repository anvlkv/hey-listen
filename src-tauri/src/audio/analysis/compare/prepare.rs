//! One side prepared for comparison: identity, shape, setup and the result.

use crate::audio::analysis::{self, AnalysisResult};
use crate::audio::analyzers::AnalyzerId;

use super::align;
use super::{CompareSetup, ComparisonSide, SourceShape};

/// One side ready to be compared: identity, shape, setup and the result.
pub(super) struct PreparedSide {
    pub(super) project: Option<String>,
    pub(super) source: SourceShape,
    pub(super) setup: CompareSetup,
    pub(super) result: AnalysisResult,
}

impl PreparedSide {
    pub(super) fn new(
        project: Option<String>,
        source: SourceShape,
        setup: CompareSetup,
        result: AnalysisResult,
    ) -> Self {
        Self {
            project,
            source,
            setup,
            result,
        }
    }

    pub(super) fn into_side(self, tool: AnalyzerId) -> ComparisonSide {
        ComparisonSide {
            project: self.project,
            source: Some(self.source),
            options: align::effective_options(tool, &self.setup.options)
                .as_object()
                .cloned()
                .unwrap_or_default(),
            summary: analysis::summarize(&self.result),
            setup: self.setup,
            result: self.result,
        }
    }
}

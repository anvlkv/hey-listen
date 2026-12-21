//! Reasoning-effort options for the built-in agent (M49 follow-up).
//!
//! The portable effort levels come from Rig's catalog (`ModelSpec::reasoning`), so the
//! composer only offers what the selected model supports. Budget-only models are mapped
//! onto low / medium / high budget tokens; unknown models offer no effort knob.

use std::ops::RangeInclusive;

use rig::catalog::ModelSpec;
use rig::completion::{Effort, Reasoning};

crate::id_enum! {
    kebab_case
    [Default]
    []
    /// Reasoning effort for one built-in agent run.
    pub enum AgentThinking {
        #[default]
        Off,
        Minimal,
        Low,
        Medium,
        High,
        #[strum(serialize = "xhigh")]
        #[ts(rename = "xhigh")]
        XHigh,
        Max,
    }
}

crate::wire_id!(AgentThinking, "agent thinking effort");

impl AgentThinking {
    /// Map a Rig catalog effort level onto our wire enum.
    pub fn from_effort(effort: &Effort) -> Option<Self> {
        Some(match effort {
            Effort::Minimal => Self::Minimal,
            Effort::Low => Self::Low,
            Effort::Medium => Self::Medium,
            Effort::High => Self::High,
            Effort::XHigh => Self::XHigh,
            Effort::Max => Self::Max,
            _ => return None,
        })
    }

    /// The Rig effort level for this choice (`Off` has none).
    pub fn to_effort(self) -> Option<Effort> {
        Some(match self {
            Self::Off => return None,
            Self::Minimal => Effort::Minimal,
            Self::Low => Effort::Low,
            Self::Medium => Effort::Medium,
            Self::High => Effort::High,
            Self::XHigh => Effort::XHigh,
            Self::Max => Effort::Max,
        })
    }
}

/// The effort options a catalog model accepts, in display order.
pub fn options(spec: &ModelSpec) -> Vec<AgentThinking> {
    let support = &spec.reasoning;
    if !support.supported {
        return Vec::new();
    }
    let mut out = Vec::new();
    if support.can_disable {
        out.push(AgentThinking::Off);
    }
    for effort in &support.levels {
        if let Some(level) = AgentThinking::from_effort(effort) {
            if !out.contains(&level) {
                out.push(level);
            }
        }
    }
    if support.levels.is_empty() && support.budget.is_some() {
        for level in [
            AgentThinking::Low,
            AgentThinking::Medium,
            AgentThinking::High,
        ] {
            if !out.contains(&level) {
                out.push(level);
            }
        }
    }
    out
}

/// The default selection for a catalog model among its supported options.
pub fn default_for(spec: &ModelSpec, options: &[AgentThinking]) -> AgentThinking {
    if let Some(effort) = spec.reasoning.default.as_ref() {
        if let Some(level) = AgentThinking::from_effort(effort) {
            if options.contains(&level) {
                return level;
            }
        }
    }
    if options.contains(&AgentThinking::Off) {
        return AgentThinking::Off;
    }
    options.first().copied().unwrap_or(AgentThinking::Off)
}

/// Keep `selected` when the model supports it, otherwise fall back to `fallback`.
pub fn normalize(
    selected: AgentThinking,
    options: &[AgentThinking],
    fallback: AgentThinking,
) -> AgentThinking {
    if options.is_empty() {
        return AgentThinking::Off;
    }
    if options.contains(&selected) {
        selected
    } else {
        fallback
    }
}

/// Map one selected effort onto a Rig `Reasoning` option for `spec`.
///
/// `None` means "do not send a reasoning option at all" (unsupported or unknown model).
pub fn to_reasoning(selected: AgentThinking, spec: Option<&ModelSpec>) -> Option<Reasoning> {
    let Some(spec) = spec else {
        // Unknown models only carry the E2E sentinel fallback; expectations are ignored
        // by the mock, but pass non-Off levels through as ordinary efforts.
        return selected.to_effort().map(Reasoning::Effort);
    };
    let support = &spec.reasoning;
    if !support.supported {
        return None;
    }
    if selected == AgentThinking::Off {
        return support.can_disable.then_some(Reasoning::Off);
    }
    let effort = selected.to_effort()?;
    if support.levels.contains(&effort) {
        return Some(Reasoning::Effort(effort));
    }
    support
        .budget
        .as_ref()
        .and_then(|range| budget_for(selected, range))
        .map(|tokens| Reasoning::Budget { tokens })
}

fn budget_for(level: AgentThinking, range: &RangeInclusive<u32>) -> Option<u32> {
    let start = *range.start();
    let end = *range.end();
    if end < start {
        return None;
    }
    let span = end - start;
    let tokens = match level {
        AgentThinking::Off => return None,
        AgentThinking::Minimal => start,
        AgentThinking::Low => start + span / 4,
        AgentThinking::Medium => start + span / 2,
        AgentThinking::High => start + (span * 3) / 4,
        AgentThinking::XHigh | AgentThinking::Max => end,
    };
    Some(tokens)
}

#[cfg(test)]
mod tests {
    use super::*;
    use strum::{IntoEnumIterator, VariantNames};

    #[test]
    fn serde_and_strum_agree_on_every_effort() {
        for thinking in AgentThinking::iter() {
            let json = serde_json::to_string(&thinking).expect("serialize");
            assert_eq!(json, format!("\"{thinking}\""));
            assert_eq!(thinking.as_ref(), thinking.to_string());
            let parsed: AgentThinking = serde_json::from_str(&json).expect("parse");
            assert_eq!(parsed, thinking);
        }
        assert_eq!(
            AgentThinking::VARIANTS,
            ["off", "minimal", "low", "medium", "high", "xhigh", "max"]
        );
    }

    #[test]
    fn unknown_models_map_non_off_levels_to_rig_effort() {
        assert_eq!(to_reasoning(AgentThinking::Off, None), None);
        assert_eq!(
            to_reasoning(AgentThinking::High, None),
            Some(Reasoning::Effort(Effort::High))
        );
    }
}

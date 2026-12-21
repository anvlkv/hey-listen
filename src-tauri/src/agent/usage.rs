//! Token and request usage accounting for the built-in agent (M49.D).
//!
//! Rig reports token usage per completion call and aggregates it on the final response;
//! not every provider reports every counter, so a missing counter is zero. The counters are
//! accumulated per session and persisted beside the conversation, and the live Chat
//! sidebar receives them as `AgentEvent::Usage`.

use rig::agent::PromptResponse;
use rig::completion::Usage;
use serde::{Deserialize, Serialize};

/// Accumulated usage for one agent session.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AgentUsage {
    pub input_tokens: u64,
    pub output_tokens: u64,
    pub total_tokens: u64,
    /// Completion requests made (counted even when a provider reports no tokens).
    pub requests: u32,
    /// Tool calls the model made.
    pub tool_calls: u32,
    /// Tokens in the most recent completion call (the current context size).
    #[serde(default)]
    pub context_tokens: u64,
}

impl AgentUsage {
    /// The counters one provider response reported, as a run's first contributor.
    pub fn from_usage(usage: &Usage) -> Self {
        let input = usage.input_tokens.unwrap_or(0);
        let output = usage.output_tokens.unwrap_or(0);
        let total = usage.total_tokens.unwrap_or(input + output);
        Self {
            input_tokens: input,
            output_tokens: output,
            total_tokens: total,
            requests: 1,
            tool_calls: 0,
            context_tokens: total,
        }
    }

    /// The aggregate usage of a completed run (per-call count preferred for requests).
    pub fn from_response(response: &PromptResponse) -> Self {
        let mut usage = Self::from_usage(&response.usage);
        if !response.completion_calls.is_empty() {
            usage.requests = response.completion_calls.len() as u32;
        }
        usage
    }

    /// Fold one more completion call's usage into this accumulator.
    pub fn add(&mut self, usage: &Usage) {
        let one = Self::from_usage(usage);
        self.merge(&one);
    }

    /// Sum another accumulator into this one (requests and tool calls included). The
    /// context size is the other side's latest call, not a sum.
    pub fn merge(&mut self, other: &Self) {
        self.input_tokens += other.input_tokens;
        self.output_tokens += other.output_tokens;
        self.total_tokens += other.total_tokens;
        self.requests += other.requests;
        self.tool_calls += other.tool_calls;
        if other.context_tokens > 0 {
            self.context_tokens = other.context_tokens;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_partial_usage_defaults_missing_counters_to_zero() {
        let usage = Usage::new().input_tokens(12).output_tokens(3);
        let agent = AgentUsage::from_usage(&usage);
        assert_eq!(agent.input_tokens, 12);
        assert_eq!(agent.output_tokens, 3);
        assert_eq!(agent.total_tokens, 15, "sum when the provider omits total");
        assert_eq!(agent.requests, 1);
        assert_eq!(agent.tool_calls, 0);
        assert_eq!(agent.context_tokens, 15);
    }

    #[test]
    fn merging_sums_every_counter() {
        let mut total = AgentUsage::default();
        total.add(
            &Usage::new()
                .input_tokens(10)
                .output_tokens(5)
                .total_tokens(15),
        );
        total.add(
            &Usage::new()
                .input_tokens(4)
                .output_tokens(1)
                .total_tokens(5),
        );
        total.tool_calls = 2;
        let mut other = AgentUsage::default();
        other.merge(&total);
        assert_eq!(total.input_tokens, 14);
        assert_eq!(total.output_tokens, 6);
        assert_eq!(total.total_tokens, 20);
        assert_eq!(total.requests, 2);
        assert_eq!(total.tool_calls, 2);
        assert_eq!(
            total.context_tokens, 5,
            "the latest call's context, not a sum"
        );
    }
}

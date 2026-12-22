//! The built-in agent: configuration, secrets, model discovery, and the Rig loop
//! (M49.C/M49.D).
//!
//! - [`config`] — the non-secret store-backed [`config::AgentConfig`] (provider, model,
//!   derived audio flags, the workspace sandbox directory).
//! - [`secrets`] — the Rust-owned Stronghold vault for API keys (write-only over IPC).
//! - [`models`] / [`model`] — Rig-backed model discovery and the completion model builder.
//! - [`prompt`] — the compact system prompt (scope, workflow, graphs/Rhai, sandbox).
//! - [`sandbox`] — the workspace containment rule enforced on every path argument.
//! - [`tools`] — Rig dynamic-tool shims over the one MCP dispatch entry, state-gated.
//! - [`context`] — the compact live-state snapshot and the per-turn refresh hook.
//! - [`memory`] — durable global sessions (the `ConversationMemory` backend + metadata).
//! - [`events`] / [`run`] — the streaming loop, session controller, and event feed.
//! - [`usage`] — token/request accounting persisted per session.

pub mod config;
pub mod context;
pub mod events;
pub mod host;
pub mod memory;
pub mod model;
#[cfg(feature = "e2e")]
pub mod model_mock;
pub mod models;
pub mod prompt;
pub mod provider;
pub mod run;
pub mod sandbox;
pub mod secrets;
pub mod skills;
pub mod thinking;
pub mod tools;
pub mod transcript;
pub mod usage;

#[cfg(test)]
mod loop_tests;
#[cfg(test)]
mod memory_tests;
#[cfg(test)]
mod stream_tests;

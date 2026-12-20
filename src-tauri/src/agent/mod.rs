//! The built-in agent's provider configuration, secrets, and model discovery (M49.C).
//!
//! The agent loop itself lands in M49.D; this module owns the foundation it builds on:
//! the typed provider id ([`provider::AgentProvider`]), the non-secret store-backed
//! [`config::AgentConfig`] (with audio flags derived from the model), the Stronghold
//! [`secrets::AgentSecrets`] vault for API keys, and Rig-backed model discovery
//! ([`models::list`]).

pub mod config;
pub mod models;
pub mod provider;
pub mod secrets;

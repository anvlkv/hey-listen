//! The provider ids for the built-in agent (M49.C).
//!
//! `AgentProvider` is a wire id like every other id domain (`id_enum!` + `wire_id!`):
//! the same `kebab-case` spelling in JSON and the generated
//! `src/bindings/AgentProvider.ts`. The two `OpenAi*` variants carry explicit
//! overrides because "openai" is not what the case conversion would spell.

crate::id_enum! {
    kebab_case
    [Default]
    []
    /// The LLM provider backing a built-in agent run.
    pub enum AgentProvider {
        /// OpenAI's hosted API.
        #[default]
        #[strum(serialize = "openai")]
        #[ts(rename = "openai")]
        OpenAi,
        /// Anthropic's Messages API.
        Anthropic,
        /// Google Gemini's API.
        Gemini,
        /// A local Ollama daemon (no key required by default).
        Ollama,
        /// An OpenAI-compatible endpoint (qwen, fish, higgs, a gateway, …).
        #[strum(serialize = "openai-compatible")]
        #[ts(rename = "openai-compatible")]
        OpenAiCompatible,
    }
}

crate::wire_id!(AgentProvider, "agent provider");

impl AgentProvider {
    /// The vendor key Rig's built-in model catalog files this provider's models under.
    pub fn catalog_vendor(self) -> Option<&'static str> {
        match self {
            Self::OpenAi => Some("openai"),
            Self::Anthropic => Some("anthropic"),
            Self::Gemini => Some("gcp.gemini"),
            Self::Ollama => Some("ollama"),
            Self::OpenAiCompatible => None,
        }
    }

    /// Whether the provider exposes a model-listing endpoint Rig can query.
    ///
    /// An OpenAI-compatible endpoint may have none (or use arbitrary model ids), so the
    /// picker always offers a manually-entered model id for it.
    pub fn lists_models(self) -> bool {
        !matches!(self, Self::OpenAiCompatible)
    }

    /// Whether a provider call needs a saved API key.
    pub fn requires_key(self) -> bool {
        matches!(self, Self::OpenAi | Self::Anthropic | Self::Gemini)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use strum::{IntoEnumIterator, VariantNames};

    #[test]
    fn serde_and_strum_agree_on_every_provider() {
        for provider in AgentProvider::iter() {
            let json = serde_json::to_string(&provider).expect("serialize");
            assert_eq!(json, format!("\"{provider}\""));
            assert_eq!(provider.as_ref(), provider.to_string());
            let parsed: AgentProvider = serde_json::from_str(&json).expect("parse");
            assert_eq!(parsed, provider);
        }
    }

    #[test]
    fn postcard_encodes_a_provider_as_its_string() {
        for provider in AgentProvider::iter() {
            let expected = postcard::to_allocvec(&provider.to_string()).expect("string bytes");
            let actual = postcard::to_allocvec(&provider).expect("provider bytes");
            assert_eq!(actual, expected, "{provider}");
        }
    }

    #[test]
    fn the_wire_spellings_are_the_contract_names() {
        assert_eq!(
            AgentProvider::VARIANTS,
            [
                "openai",
                "anthropic",
                "gemini",
                "ollama",
                "openai-compatible"
            ]
        );
    }

    #[test]
    fn an_unknown_provider_names_the_expected_ids() {
        let error = serde_json::from_str::<AgentProvider>("\"qwen\"").unwrap_err();
        let message = error.to_string();
        assert!(
            message.contains("unknown agent provider id: qwen"),
            "{message}"
        );
        assert!(message.contains("openai-compatible"), "{message}");
    }

    #[test]
    fn model_listing_and_key_requirements_follow_the_provider() {
        assert!(AgentProvider::OpenAi.lists_models());
        assert!(AgentProvider::Anthropic.lists_models());
        assert!(AgentProvider::Gemini.lists_models());
        assert!(AgentProvider::Ollama.lists_models());
        assert!(!AgentProvider::OpenAiCompatible.lists_models());

        assert!(AgentProvider::OpenAi.requires_key());
        assert!(AgentProvider::Anthropic.requires_key());
        assert!(AgentProvider::Gemini.requires_key());
        assert!(!AgentProvider::Ollama.requires_key());
        assert!(!AgentProvider::OpenAiCompatible.requires_key());
    }
}

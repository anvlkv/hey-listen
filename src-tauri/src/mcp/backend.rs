//! The execution backend a tool call runs through (M49.B).
//!
//! Whether the user watches an agent work is a property of the **backend**, fixed by the
//! switch when the run is constructed — never a tool, a parameter, or a preamble line.
//! `Backend` is a wire id like every other id domain (`id_enum!` + `wire_id!`): the same
//! `kebab-case` spelling in JSON, `postcard` and the generated `src/bindings/Backend.ts`.

crate::id_enum! {
    kebab_case
    []
    []
    /// How one tool call reaches the app.
    pub enum Backend {
        /// Forward to the focused project window; the UI follows every step.
        LiveVisible,
        /// A connection-private headless engine with no window (MCP follow-off).
        Detached,
        /// The live window's stores and commands with view-following side effects gated
        /// (Agent follow-off).
        SilentLive,
    }
}

crate::wire_id!(Backend, "backend");

#[cfg(test)]
mod tests {
    use super::*;
    use strum::{IntoEnumIterator, VariantNames};

    #[test]
    fn serde_and_strum_agree_on_every_backend() {
        for backend in Backend::iter() {
            let json = serde_json::to_string(&backend).expect("serialize");
            assert_eq!(json, format!("\"{backend}\""));
            assert_eq!(backend.as_ref(), backend.to_string());
            let parsed: Backend = serde_json::from_str(&json).expect("parse");
            assert_eq!(parsed, backend);
        }
    }

    #[test]
    fn postcard_encodes_a_backend_as_its_string() {
        for backend in Backend::iter() {
            let expected = postcard::to_allocvec(&backend.to_string()).expect("string bytes");
            let actual = postcard::to_allocvec(&backend).expect("backend bytes");
            assert_eq!(actual, expected, "{backend}");
        }
    }

    #[test]
    fn the_wire_spellings_are_the_contract_names() {
        assert_eq!(
            Backend::VARIANTS,
            ["live-visible", "detached", "silent-live"]
        );
    }

    #[test]
    fn an_unknown_backend_names_the_expected_ids() {
        let error = serde_json::from_str::<Backend>("\"visible\"").unwrap_err();
        let message = error.to_string();
        assert!(message.contains("unknown backend id: visible"), "{message}");
        assert!(message.contains("live-visible"), "{message}");
    }
}

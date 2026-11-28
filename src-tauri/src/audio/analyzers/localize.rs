//! Locale-aware analyzer metadata (M44.A).
//!
//! The catalog keeps its English `title` / `description` (the source language and the
//! text result summaries use), while `list_analyzers` / `get_analyzer` read the active
//! locale through Fluent. The ids are derived from the typed ids, so a new
//! [`AnalyzerId`] or [`Section`] variant needs one message per locale and nothing else.

use super::{AnalyzerId, Section};
use crate::i18n::tr;

/// The display title of an analyzer in the active locale.
pub(super) fn title(id: AnalyzerId) -> String {
    tr(&title_key(id))
}

/// The display description of an analyzer in the active locale.
pub(super) fn description(id: AnalyzerId) -> String {
    tr(&description_key(id))
}

/// The Sidebar section name in the active locale.
pub(super) fn section(section: Section) -> String {
    tr(&section_key(section))
}

fn title_key(id: AnalyzerId) -> String {
    format!("analyzer-{id}-title")
}

fn description_key(id: AnalyzerId) -> String {
    format!("analyzer-{id}-description")
}

fn section_key(section: Section) -> String {
    format!("section-{section}")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::i18n::{has_message, SUPPORTED};
    use strum::IntoEnumIterator;

    #[test]
    fn every_analyzer_and_section_has_a_message_in_every_locale() {
        for id in AnalyzerId::iter() {
            for locale in SUPPORTED {
                assert!(
                    has_message(locale, &title_key(id)),
                    "{locale}: missing {}",
                    title_key(id)
                );
                assert!(
                    has_message(locale, &description_key(id)),
                    "{locale}: missing {}",
                    description_key(id)
                );
            }
        }
        for section in Section::iter() {
            for locale in SUPPORTED {
                assert!(
                    has_message(locale, &section_key(section)),
                    "{locale}: missing {}",
                    section_key(section)
                );
            }
        }
    }

    #[test]
    fn english_matches_the_catalog_source() {
        // English is the source language: a drift between the Rust table and the
        // catalogue is a bug, not a translation to review later.
        for analyzer in super::super::ANALYZERS.iter() {
            assert_eq!(
                crate::i18n::text("en", &title_key(analyzer.id)).as_deref(),
                Some(analyzer.title)
            );
            assert_eq!(
                crate::i18n::text("en", &description_key(analyzer.id)).as_deref(),
                Some(analyzer.description)
            );
        }
    }
}

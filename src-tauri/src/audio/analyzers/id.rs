//! The typed ids for analyzers and Workbench tabs (M15.B, ADR-28).
//!
//! `AnalyzerId` is the single source of truth for every analysis tool id. The
//! `workbench_ids!` list below defines it **and** `ToolId` (the same ids plus the three
//! graph editors, `filter` / `synth` / `analysis`), so the two enums cannot drift: the conversion
//! and the tab-id subset are generated from one variant list.
//!
//! `serde` is implemented by hand (rather than derived) so an enum value encodes as
//! the **same string** everywhere: in JSON (IPC / MCP / CLI) and in the `postcard`
//! project file. A derived `Serialize` would encode the variant index under postcard,
//! silently changing the file format. `strum` supplies the matching `FromStr` /
//! `Display` / `AsRefStr` spelling (`camelCase`), and `ts-rs` exports the union so the
//! frontend imports the same ids instead of re-declaring them.
//!
//! The two macros live here so every wire id domain (`AnalyzerId`, `ToolId`, `McpTool`)
//! is generated the same way: [`id_enum!`] derives the strum + ts-rs plumbing, and
//! [`wire_id!`] hand-writes the string `serde` impls.

/// Derive a typed id enum (`Section`, `Family`, `AnalyzerId`, `ToolId`, `McpTool`).
///
/// The derive list and its wire spelling live here once instead of being cloned into
/// each enum. A leading spelling token selects `snake_case` (the MCP tools) or
/// `kebab_case` (the execution backends); the default spelling is `camelCase`. Two
/// bracket slots tune it: the extra derives (a **catalog** id derives `serde`; a **wire**
/// id hand-writes it with [`wire_id!`]) and any attribute that must accompany them.
#[macro_export]
macro_rules! id_enum {
    (
        @spelling $spelling:literal
        [$($extra_derive:path),*]
        [$($extra_attr:meta),*]
        $(#[$meta:meta])*
        $vis:vis enum $name:ident {
            $($(#[$variant_meta:meta])* $variant:ident),* $(,)?
        }
    ) => {
        $(#[$meta])*
        #[derive(
            Debug,
            Clone,
            Copy,
            PartialEq,
            Eq,
            PartialOrd,
            Ord,
            Hash,
            $($extra_derive,)*
            strum::EnumString,
            strum::Display,
            strum::AsRefStr,
            strum::IntoStaticStr,
            strum::EnumIter,
            strum::VariantNames,
            ts_rs::TS,
        )]
        $(#[$extra_attr])*
        #[strum(serialize_all = $spelling)]
        #[ts(export, rename_all = $spelling)]
        $vis enum $name {
            $($(#[$variant_meta])* $variant),*
        }
    };
    (snake_case $($rest:tt)*) => {
        $crate::id_enum!(@spelling "snake_case" $($rest)*);
    };
    (kebab_case $($rest:tt)*) => {
        $crate::id_enum!(@spelling "kebab-case" $($rest)*);
    };
    ($($rest:tt)*) => {
        $crate::id_enum!(@spelling "camelCase" $($rest)*);
    };
}

/// Implement string serde for an id enum (see the module note). Every path is fully
/// qualified so the macro can be invoked from any module.
#[macro_export]
macro_rules! wire_id {
    ($ty:ty, $kind:literal) => {
        impl serde::Serialize for $ty {
            fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
            where
                S: serde::Serializer,
            {
                let value: &'static str = self.into();
                serializer.serialize_str(value)
            }
        }

        impl<'de> serde::Deserialize<'de> for $ty {
            fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
            where
                D: serde::Deserializer<'de>,
            {
                let value = <String as serde::Deserialize>::deserialize(deserializer)?;
                value.parse().map_err(|_| {
                    <D::Error as serde::de::Error>::custom(format!(
                        "unknown {} id: {value} (expected one of {})",
                        $kind,
                        <$ty as strum::VariantNames>::VARIANTS.join(", ")
                    ))
                })
            }
        }
    };
}

/// Define `AnalyzerId` and `ToolId` from one variant list. Both are **wire** ids: their
/// `serde` is hand-written by [`wire_id!`], so `id_enum!` gets no extra derives.
macro_rules! workbench_ids {
    ($($variant:ident),* $(,)?) => {
        crate::id_enum! {
            []
            []
            /// The analyzer tool ids.
            pub enum AnalyzerId {
                $($variant),*
            }
        }

        crate::id_enum! {
            []
            []
            /// A Workbench tab id: an analyzer, or one of the graph editors.
            pub enum ToolId {
                /// The filter graph editor tab.
                Filter,
                /// The synth graph editor tab.
                Synth,
                /// The analysis graph editor tab.
                Analysis,
                $($variant),*
            }
        }

        impl From<AnalyzerId> for ToolId {
            fn from(id: AnalyzerId) -> Self {
                match id {
                    $(AnalyzerId::$variant => ToolId::$variant),*
                }
            }
        }

        impl ToolId {
            /// The analyzer this tab shows, or `None` for a graph editor.
            pub fn analyzer(self) -> Option<AnalyzerId> {
                match self {
                    ToolId::Filter | ToolId::Synth | ToolId::Analysis => None,
                    $(ToolId::$variant => Some(AnalyzerId::$variant)),*
                }
            }
        }
    };
}

workbench_ids! {
    Waveform,
    Levels,
    FrameRms,
    Spectrum,
    Spectrogram,
    MelSpectrogram,
    Mfcc,
    Chromagram,
    SpectralCentroid,
    SpectralFlux,
    SpectralRolloff,
    SpectralFlatness,
    SpectralContrast,
    SpectralBandwidth,
    SpectralEntropy,
    SpectralCrest,
    HarmonicRatio,
    ZeroCrossingRate,
    Modulation,
    PitchPyin,
    PitchYin,
    PitchAutocorr,
    NoteMetrics,
    Tempo,
    Onsets,
    Downbeats,
    LoudnessIntegrated,
    LoudnessMomentary,
    LoudnessRange,
    CriticalBands,
    Loudness,
    SpecificLoudness,
    Sharpness,
    Roughness,
    FluctuationStrength,
    Masking,
    Tonality,
    Spatial,
    RawSamples,
}

wire_id!(AnalyzerId, "analyzer");
wire_id!(ToolId, "tool");

#[cfg(test)]
mod tests {
    use super::*;
    use strum::{IntoEnumIterator, VariantNames};

    #[test]
    fn serde_and_strum_agree_on_every_id() {
        for id in AnalyzerId::iter() {
            let json = serde_json::to_string(&id).expect("serialize");
            assert_eq!(json, format!("\"{id}\""));
            let parsed: AnalyzerId = serde_json::from_str(&json).expect("parse");
            assert_eq!(parsed, id);
        }
    }

    #[test]
    fn postcard_encodes_an_id_as_its_string() {
        // The project file stores ids in `postcard`; the hand-written serde keeps the
        // bytes identical to the old `String` fields (M15.B is not a format bump).
        for id in AnalyzerId::iter() {
            let expected = postcard::to_allocvec(&id.to_string()).expect("string bytes");
            let actual = postcard::to_allocvec(&id).expect("id bytes");
            assert_eq!(actual, expected, "{id}");
        }
        for id in ToolId::iter() {
            let expected = postcard::to_allocvec(&id.to_string()).expect("string bytes");
            let actual = postcard::to_allocvec(&id).expect("tool bytes");
            assert_eq!(actual, expected, "{id}");
        }
    }

    #[test]
    fn tool_id_carries_every_analyzer() {
        for id in AnalyzerId::iter() {
            assert_eq!(ToolId::from(id).analyzer(), Some(id));
        }
        assert_eq!(ToolId::Filter.analyzer(), None);
        assert_eq!(ToolId::Synth.analyzer(), None);
        assert_eq!(ToolId::Analysis.analyzer(), None);
        assert_eq!(ToolId::VARIANTS.len(), AnalyzerId::VARIANTS.len() + 3);
    }
}

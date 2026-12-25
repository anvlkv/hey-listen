//! Per-analyzer engine-option metadata.
//!
//! `list_analyzers` carries the compact keys + defaults; the remaining fields are the
//! full detail M21's `get_analyzer` returns, kept here so the catalog stays the one
//! source of truth. Split out of [`super`] to keep each file small.

use super::AnalyzerId;

/// One per-tool **engine** option's metadata.
pub struct OptionInfo {
    /// Canonical camelCase key (matching `ToolOptions`).
    pub key: &'static str,
    pub label: &'static str,
    pub default: f64,
    pub min: f64,
    pub max: f64,
    pub help: &'static str,
}

mod spectral;
mod table;

pub(crate) use spectral::OPTIONS as SPECTRAL_OPTIONS;
pub(crate) use table::OPTIONS as BASE_OPTIONS;

/// Every table, so validation and tests can iterate all declared options.
pub(crate) fn tables() -> impl Iterator<Item = (AnalyzerId, &'static [OptionInfo])> {
    BASE_OPTIONS
        .iter()
        .chain(SPECTRAL_OPTIONS.iter())
        .map(|(id, options)| (*id, *options))
}

/// The engine options declared for `id` (empty for a tool without options).
pub(super) fn options_for(id: AnalyzerId) -> &'static [OptionInfo] {
    tables()
        .find(|(tool, _)| *tool == id)
        .map(|(_, options)| options)
        .unwrap_or(&[])
}

/// The shared loudness-calibration option (M27), built with tool-specific help. `0`
/// means **uncalibrated**, so the values are relative to that tool's own unit; naming
/// the unit here stops an asper, vacil, masking level or dimensionless cue from being
/// described as "relative sones". The model caveats live in the per-tool `about` copy.
///
/// The convention is standard **RMS** dB SPL: `calibrationDbSpl` is the RMS level of
/// digital full scale (digital RMS 1.0), so a full-scale sine (RMS 1/√2) reads
/// `calibrationDbSpl − 3.01` dB SPL. Every calibration help string in this file is
/// built by `calibration!`, so the convention is written once.
const fn calibration(help: &'static str) -> OptionInfo {
    OptionInfo {
        key: "calibrationDbSpl",
        label: "Calibration",
        default: 0.0,
        min: 0.0,
        max: 140.0,
        help,
    }
}

/// Build the one calibration option with its tool-specific suffix after the shared
/// standard-RMS convention (the only place that convention is written for users).
macro_rules! calibration_option {
    ($suffix:literal) => {
        calibration(concat!(
            "dB SPL at digital full scale (RMS; a full-scale sine reads 3.01 dB below); ",
            $suffix
        ))
    };
}

/// `loudness`: sones, relative when uncalibrated.
const CALIBRATION_SONE: OptionInfo = calibration_option!("0 = uncalibrated (relative sones).");
/// `specificLoudness`: a sone/Cam density on the ERB-rate axis.
const CALIBRATION_SONE_CAM: OptionInfo =
    calibration_option!("0 = uncalibrated (relative sone/Cam on the ERB axis).");
/// `loudness` / `specificLoudness`: the stationary loudness model (M50.H).
const LOUDNESS_MODEL: OptionInfo = OptionInfo {
    key: "loudnessModel",
    label: "Model",
    default: 0.0,
    min: 0.0,
    max: 1.0,
    help: "Loudness model: 0 = Moore–Glasberg (ISO 532-2 family), 1 = Zwicker (ISO 532-1).",
};
/// `sharpness`: acum.
const CALIBRATION_ACUM: OptionInfo = calibration_option!("0 = uncalibrated (relative acum).");
/// `roughness`: asper.
const CALIBRATION_ASPER: OptionInfo = calibration_option!("0 = uncalibrated (relative asper).");
/// `fluctuationStrength`: vacil.
const CALIBRATION_VACIL: OptionInfo = calibration_option!("0 = uncalibrated (relative vacil).");
/// `masking`: the threshold is dB SPL while an uncalibrated spectrum is dBFS.
const CALIBRATION_MASKING: OptionInfo = calibration_option!(
    "0 = uncalibrated, so the dBFS spectrum is compared with a dB SPL threshold."
);
/// `tonality`: a common level shift cancels from the dimensionless ratio.
const CALIBRATION_RATIO: OptionInfo = calibration_option!(
    "a common shift cancels from this dimensionless ratio, so 0 = uncalibrated only labels the run."
);
/// `spatial`: correlation is dimensionless and mid/side stay dBFS.
const CALIBRATION_CUE: OptionInfo = calibration_option!(
    "correlation is dimensionless and mid/side stay dBFS, so calibration does not make them SPL."
);

/// The window gate every gated scalar series exposes (M21.B): `0` disables it, and a
/// frame quieter than `max(gateFloorDb, windowPeakDb − gateDb)` becomes a gap. The
/// engine is [`super::super::analysis::tools::gate`].
const GATE_DB: OptionInfo = OptionInfo {
    key: "gateDb",
    label: "Gate",
    default: 0.0,
    min: 0.0,
    max: 120.0,
    help: "0 disables gating. Above 0, frames quieter than this far below the window peak become gaps.",
};
/// The absolute floor for that gate, in dBFS.
const GATE_FLOOR_DB: OptionInfo = OptionInfo {
    key: "gateFloorDb",
    label: "Gate floor",
    default: -120.0,
    min: -120.0,
    max: 0.0,
    help: "Absolute dBFS floor for that gate.",
};

pub(super) const CALIBRATION_SONE_OPTIONS: &[OptionInfo] = &[CALIBRATION_SONE, LOUDNESS_MODEL];
pub(super) const CALIBRATION_SONE_CAM_OPTIONS: &[OptionInfo] =
    &[CALIBRATION_SONE_CAM, LOUDNESS_MODEL];
pub(super) const CALIBRATION_ACUM_OPTIONS: &[OptionInfo] =
    &[CALIBRATION_ACUM, GATE_DB, GATE_FLOOR_DB];
pub(super) const CALIBRATION_ASPER_OPTIONS: &[OptionInfo] =
    &[CALIBRATION_ASPER, GATE_DB, GATE_FLOOR_DB];
pub(super) const CALIBRATION_VACIL_OPTIONS: &[OptionInfo] = &[CALIBRATION_VACIL];
pub(super) const CALIBRATION_MASKING_OPTIONS: &[OptionInfo] = &[CALIBRATION_MASKING];
pub(super) const CALIBRATION_RATIO_OPTIONS: &[OptionInfo] =
    &[CALIBRATION_RATIO, GATE_DB, GATE_FLOOR_DB];
pub(super) const CALIBRATION_CUE_OPTIONS: &[OptionInfo] = &[CALIBRATION_CUE];

/// The unit an option is measured in, derived from its canonical key (`frameMs` →
/// `ms`, `maxF0Hz` → `Hz`, `gateDb` → `dB`). Fractions and counts have no unit.
pub(super) fn option_unit(key: &str) -> Option<&'static str> {
    if key.ends_with("Ms") {
        Some("ms")
    } else if key.ends_with("Hz") {
        Some("Hz")
    } else if key.ends_with("Db") {
        Some("dB")
    } else if key == "calibrationDbSpl" {
        Some("dB SPL")
    } else if key == "minVoicedSecs" {
        Some("s")
    } else {
        None
    }
}

/// A sensible UI step for an option, matched to its scale.
pub(super) fn option_step(key: &str) -> f64 {
    match key {
        "rolloffPercent" | "yinThreshold" => 0.01,
        "minVoicedSecs" => 0.05,
        "modMinHz" | "modMaxHz" => 0.5,
        _ => 1.0,
    }
}

/// One option's full metadata, the shape `get_analyzer` reports. The label and help
/// text come from Fluent in the active locale (M44.A); the id names the analyzer so two
/// tools can describe the same key differently.
pub(super) fn option_meta(id: AnalyzerId, option: &OptionInfo) -> serde_json::Value {
    serde_json::json!({
        "key": option.key,
        "label": crate::i18n::tr_or(&label_key(id, option.key), option.label),
        "default": option.default,
        "min": option.min,
        "max": option.max,
        "step": option_step(option.key),
        "unit": option_unit(option.key),
        "help": crate::i18n::tr_or(&help_key(id, option.key), option.help),
    })
}

fn label_key(id: AnalyzerId, key: &str) -> String {
    format!("option-{id}-{key}-label")
}

fn help_key(id: AnalyzerId, key: &str) -> String {
    format!("option-{id}-{key}-help")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::i18n::{has_message, SUPPORTED};

    #[test]
    fn every_option_has_a_message_in_every_locale() {
        for (id, options) in tables() {
            for option in options {
                for locale in SUPPORTED {
                    let label = label_key(id, option.key);
                    let help = help_key(id, option.key);
                    assert!(has_message(locale, &label), "{locale}: missing {label}");
                    assert!(has_message(locale, &help), "{locale}: missing {help}");
                }
                // English is the source: the catalogue must say what the table says.
                assert_eq!(
                    crate::i18n::text("en", &label_key(id, option.key)).as_deref(),
                    Some(option.label)
                );
                assert_eq!(
                    crate::i18n::text("en", &help_key(id, option.key)).as_deref(),
                    Some(option.help)
                );
            }
        }
    }
}

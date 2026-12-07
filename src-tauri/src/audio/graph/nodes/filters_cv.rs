//! Control-input filter variants: input 0 is the audio, the rest drive cutoff / Q /
//! gain from other signals (feed them from `dc` / `sine_lfo`).

use super::{def, guarded, InputRule, NodeDef};

const CUT: InputRule = InputRule::Required;
const AUDIO: InputRule = InputRule::Required;
const Q: InputRule = InputRule::Defaulted(1.0);

pub(super) const FILTERS_CV: &[NodeDef] = &[
    guarded!(
        "lowpass_cv",
        "Low-pass (cv)",
        FilterCv,
        ["audio", "cut", "Q"],
        ["out"],
        [],
        "Low-pass driven by control signals — inputs: audio, cutoff, Q. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q]
    ),
    guarded!(
        "highpass_cv",
        "High-pass (cv)",
        FilterCv,
        ["audio", "cut", "Q"],
        ["out"],
        [],
        "High-pass driven by control signals — inputs: audio, cutoff, Q. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q]
    ),
    guarded!(
        "bandpass_cv",
        "Band-pass (cv)",
        FilterCv,
        ["audio", "cut", "Q"],
        ["out"],
        [],
        "Band-pass driven by control signals — inputs: audio, cutoff, Q. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q]
    ),
    guarded!(
        "notch_cv",
        "Notch (cv)",
        FilterCv,
        ["audio", "cut", "Q"],
        ["out"],
        [],
        "Notch driven by control signals — inputs: audio, cutoff, Q. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q]
    ),
    guarded!(
        "peak_cv",
        "Peak (cv)",
        FilterCv,
        ["audio", "cut", "Q"],
        ["out"],
        [],
        "Peaking filter driven by control signals — inputs: audio, cutoff, Q. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q]
    ),
    guarded!(
        "allpass_cv",
        "All-pass (cv)",
        FilterCv,
        ["audio", "cut", "Q"],
        ["out"],
        [],
        "All-pass driven by control signals — inputs: audio, cutoff, Q. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q]
    ),
    guarded!(
        "bell_cv",
        "Bell (cv)",
        FilterCv,
        ["audio", "cut", "Q", "gain"],
        ["out"],
        [],
        "Bell EQ driven by control signals — inputs: audio, cutoff, Q, gain. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q, InputRule::Defaulted(1.0)]
    ),
    guarded!(
        "lowshelf_cv",
        "Low shelf (cv)",
        FilterCv,
        ["audio", "cut", "Q", "gain"],
        ["out"],
        [],
        "Low shelf driven by control signals — inputs: audio, cutoff, Q, gain. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q, InputRule::Defaulted(1.0)]
    ),
    guarded!(
        "highshelf_cv",
        "High shelf (cv)",
        FilterCv,
        ["audio", "cut", "Q", "gain"],
        ["out"],
        [],
        "High shelf driven by control signals — inputs: audio, cutoff, Q, gain. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q, InputRule::Defaulted(1.0)]
    ),
    guarded!(
        "moog_cv",
        "Moog (cv)",
        FilterCv,
        ["audio", "cut", "Q"],
        ["out"],
        [],
        "Moog ladder low-pass driven by control signals — inputs: audio, cutoff, Q. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q]
    ),
    guarded!(
        "lowrez_cv",
        "Low-rez (cv)",
        FilterCv,
        ["audio", "cut", "Q"],
        ["out"],
        [],
        "Resonant low-pass driven by control signals — inputs: audio, cutoff, Q. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q]
    ),
    guarded!(
        "bandrez_cv",
        "Band-rez (cv)",
        FilterCv,
        ["audio", "cut", "Q"],
        ["out"],
        [],
        "Resonant band-pass driven by control signals — inputs: audio, cutoff, Q. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q]
    ),
    guarded!(
        "resonator_cv",
        "Resonator (cv)",
        FilterCv,
        ["audio", "center", "bw"],
        ["out"],
        [],
        "Resonator driven by control signals — inputs: audio, center, bandwidth. Wire `center` (0 Hz silences it).",
        [AUDIO, InputRule::Required, InputRule::Optional]
    ),
    guarded!(
        "morph_cv",
        "Morph (cv)",
        FilterCv,
        ["audio", "cut", "Q", "morph"],
        ["out"],
        [],
        "Morphing filter driven by control signals — inputs: audio, cutoff, Q, morph. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT, Q, InputRule::Optional]
    ),
    guarded!(
        "butterpass_cv",
        "Butterworth (cv)",
        FilterCv,
        ["audio", "cut"],
        ["out"],
        [],
        "Butterworth low-pass with a control-driven cutoff — inputs: audio, cutoff. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT]
    ),
    guarded!(
        "lowpole_cv",
        "Low-pole (cv)",
        FilterCv,
        ["audio", "cut"],
        ["out"],
        [],
        "One-pole low-pass with a control-driven cutoff — inputs: audio, cutoff. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT]
    ),
    guarded!(
        "highpole_cv",
        "High-pole (cv)",
        FilterCv,
        ["audio", "cut"],
        ["out"],
        [],
        "One-pole high-pass with a control-driven cutoff — inputs: audio, cutoff. Wire `cut` (0 Hz silences it).",
        [AUDIO, CUT]
    ),
    guarded!(
        "allpole_cv",
        "All-pass (cv)",
        FilterCv,
        ["audio", "delay"],
        ["out"],
        [],
        "All-pass with a control-driven delay — inputs: audio, delay (samples).",
        [AUDIO, InputRule::Optional]
    ),
];

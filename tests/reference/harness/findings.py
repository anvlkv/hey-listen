"""Known findings the reference suite exposes without changing engine numerics (M47).

The milestone rule: a disagreement is a finding, not a silent fix. When the finding is
confirmed against an independent reference, the golden value stays the independent one
and the test is marked xfail with the finding id so the gap stays visible in the test
report and in `FINDINGS.md`.
"""

from __future__ import annotations

# F-1 (`loudnessIntegrated`, the double-applied -0.691 LU offset) is fixed in hey-listen
# 0.9.5 via the oxiaudio fork patch, so the cross-check passes and a regression fails
# loudly. Upstream: https://github.com/cool-japan/oxiaudio/pull/2
KNOWN_FINDINGS: dict[tuple[str, str], str] = {}


def _register(finding: str, fixture: str, keys: list[str]) -> None:
    for key in keys:
        KNOWN_FINDINGS[(fixture, key)] = finding


# F-2: unaligned window slice uses floor(start*sr) and records the requested start as
# `windowStart`, rather than the independent half-open first-sample rule ceil(start*sr).
_register(
    "F-2",
    "pulse_at_zero",
    ["frameRms_unaligned"],
)
_register(
    "F-2",
    "pulse_interior",
    [
        "frameRms_unaligned",
        "spectralFlux_unaligned",
        "frameRms@unaligned-window",
        "spectralCentroid@unaligned-window",
        "melSpectrogram@unaligned-window",
    ],
)
_register("F-2", "pulse_offgrid", ["frameRms_unaligned"])
_register(
    "F-2",
    "pulse_pre_window",
    [
        "levels_pre_window",
        "waveform_pre_window",
        "frameRms_pre_window",
        "spectralCentroid_pre_window",
        "levels_pre_window@rule",
    ],
)
_register("F-2", "pulse_am_70hz", ["frameRms_unaligned"])
_register(
    "F-2",
    "pulse_am_4hz",
    ["frameRms_unaligned", "loudness@unaligned-window"],
)

# F-3: the linear-interpolation resampler (anti-alias low-pass at 0.9 x target Nyquist,
# output length rounded) disagrees with the declared scipy.signal.resample_poly
# reference on a broadband impulse and on unaligned window lengths.
_register(
    "F-3",
    "pulse_interior",
    [
        "levels_resample_24000",
        "levels_resample_44100",
        "levels_resample_22050",
        "frameRms_resample_24000",
        "rawSamples@24000@0.12345-0.87345@length",
        "rawSamples@44100@0.12345-0.87345@length",
    ],
)

# F-4: pitch voicing at the AM-burst edges differs from librosa, and autocorrelation
# reports frame-start times while the other pitch trackers report frame centres.
_register("F-4", "pulse_am_4hz", ["pitchYin", "pitchPyin"])
_register(
    "F-4",
    "pulse_am_4hz",
    ["pitchAutocorr@coverage", "pitchAutocorr@pitch-times"],
)

# F-5: spectralContrast on the AM burst exceeds the 0.75 dB reference tolerance on a
# few frames near the burst transitions.
_register("F-5", "pulse_am_70hz", ["spectralContrast"])

# F-6: roughness / fluctuation strength report a start-based `times` grid while the
# per-frame integration span is centred on that time (and the filter rings after the
# burst), so AM-burst values are not concentrated inside the burst support.
_register(
    "F-6",
    "pulse_am_70hz",
    ["roughness@burst", "fluctuationStrength@burst"],
)
_register(
    "F-6",
    "pulse_am_4hz",
    ["roughness@burst", "fluctuationStrength@burst"],
)

# F-7: fluctuationStrength's settling state at the first frames of a non-zero window
# differs from the same content in a zero-start window.
_register(
    "F-7",
    "pulse_am_4hz",
    ["fluctuationStrength@warm-up"],
)

# F-8: calibration convention. The engine applies `20 log10(component amplitude) +
# calibrationDbSpl` on its coherent-gain amplitude STFT (a full-scale sine's RMS is
# 1/sqrt(2) FS), while the standard RMS reference maps digital RMS 1.0 to the
# calibration level; the result's own frameSplDb is standard RMS (60.0 dB SPL) while
# the loudness model reads ~63.0 dB SPL, and the masking spectrum is ~4.77 dB high
# (3.01 dB calibration + 1.76 dB Hann amplitude-vs-power bin normalization).
_register(
    "F-8",
    "perception_cal_documented",
    ["loudness", "specificLoudness", "masking"],
)
_register(
    "F-8",
    "perception_cal_rms",
    ["loudness", "loudness_window", "specificLoudness", "masking"],
)

# F-9: loudness / specificLoudness Moore-Glasberg stationary approximation diverges
# from phonometry MG/Zwicker and MoSQITo Zwicker (beyond the calibration offset).
_register("F-9", "perception_tone_250", ["loudness"])
_register("F-9", "perception_tone_500", ["loudness"])
_register("F-9", "perception_tone_4k", ["loudness"])
_register("F-9", "perception_tone_8k", ["loudness"])
_register("F-9", "perception_noise_white", ["loudness"])
_register("F-9", "perception_noise_band", ["loudness"])
_register("F-9", "perception_harmonic", ["loudness"])
_register("F-9", "perception_burst", ["loudness_burst"])

# F-10: sharpness custom Bark weighting / k diverges from DIN 45692 at 250/500/4k/8k Hz.
for _fixture_name in (
    "perception_tone_250",
    "perception_tone_500",
    "perception_tone_4k",
    "perception_tone_8k",
):
    _register("F-10", _fixture_name, ["sharpness"])

# F-11: roughness custom band-envelope model disagrees with ECMA-418-2/Daniel-Weber
# on depth and modulation-rate response.
_register("F-11", "perception_am_70hz_d50", ["roughness"])
_register("F-11", "perception_am_30hz", ["roughness"])

# F-12: fluctuationStrength custom model disagrees with ECMA-418-2/Osses on rate and
# nonzero-window response.
_register("F-12", "perception_am_4hz", ["fluctuationStrength_window"])
_register("F-12", "perception_am_8hz", ["fluctuationStrength"])

# F-13: masking spectrum/masker model diverges from the independent ISO/IEC 11172-3
# model beyond calibration (spectrum bin normalization and masker detection/spreading).
_register("F-13", "perception_two_tone", ["masking"])
_register("F-13", "perception_noise_white", ["masking"])
_register("F-13", "perception_noise_band", ["masking"])
_register("F-13", "perception_burst", ["masking_burst"])

# F-14: tonality tonal-power share differs on marginal/transient frames: the engine's
# main-lobe sum claims +-2 bins but its prominence neighbourhood excludes only +-1 bin,
# so a partial-burst/noise frame loses tonal peaks the independent +-2 main-lobe test keeps.
_register("F-14", "perception_noise_band", ["tonality"])
_register("F-14", "perception_burst", ["tonality_context"])


def known_finding(fixture: str, tool: str) -> str | None:
    return KNOWN_FINDINGS.get((fixture, tool))

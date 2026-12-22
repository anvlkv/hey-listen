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


def known_finding(fixture: str, tool: str) -> str | None:
    return KNOWN_FINDINGS.get((fixture, tool))

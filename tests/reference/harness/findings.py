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


# F-2 (unaligned window slice floor(start*sr) / requested-start windowStart) is fixed in
# M50.G.B: `audio/analysis/batch.rs::slice_window` uses the half-open rule
# `first = ceil(start*sr)`, `last = ceil(end*sr)` and returns the first-sample source
# time as the re-base origin for `run_window_with` and the channels sweep.

# F-3 (linear resampler peak/RMS vs `scipy.signal.resample_poly` and unaligned output
# lengths) is fixed in M50.G.C: `audio/pcm.rs::resample_poly` is a polyphase Kaiser(5)
# FIR resampler equivalent to scipy's default `resample_poly`, with `ceil(n*up/down)`
# output length; preview, analysis conditioning and the spatial path share it.

# F-4 (pitch voicing at the AM-burst edges and the autocorrelation timestamp convention)
# is fixed in M50.G.D: `pitch_yin.rs` + `pitch_common.rs` track librosa's YIN voicing
# (a finite f0 on a non-silent frame), `pyin.rs` uses librosa's observation model (100
# thresholds, Beta weights, Boltzmann trough prior, no-trough fallback) and fine-grid
# Viterbi, and `tools/pitch_tracks.rs` re-times autocorrelation frames to frame centres.

# F-5 (spectralContrast on the AM burst exceeds the 0.75 dB reference tolerance on a
# few frames) is fixed in M50.G.F: the engine's spectral contrast computes its STFT in
# f64 (oxifft `Plan::<f64>`), so the deep band valleys near the burst transitions are no
# longer perturbed by f32 FFT rounding (`tools/spectral_contrast.rs::spectral_contrast`).

# F-6 (roughness / fluctuation strength values outside an AM burst) is fixed in M50.G.E:
# a frame's reported time is the centre of its integration window, `stream.rs::Pass`
# gates a frame to a gap unless sound occupies at least half that window (a block above
# the window's 40 dB band gate), so frames labelled in silence no longer divide the
# modulation filter's ring by a near-zero envelope mean.

# F-7 (fluctuationStrength / roughness warm-up at a non-zero window start) is fixed in
# M50.G.E: `stream.rs::Pass::new` filters a fixed pre-roll of silence (one integration
# window, at least the modulation filter's settling time) before the selection, so early
# frames of a shifted window integrate the same zeros a zero-start window saw at that
# absolute time and the warm-up never uses the slice's own first samples.

# F-8 (the 3.01 dB perception calibration convention) is fixed in M50.G.A: the
# calibrated perception paths use the Parseval/energy-conserving power STFT (standard
# RMS, digital RMS 1.0 = calibrationDbSpl, a full-scale sine reads 3.01 dB below it),
# and masking keeps sub-floor leakage. The two specificLoudness calibration fixtures
# that still fail are the loudness-model shape, registered under F-9.

# F-9: loudness / specificLoudness Moore-Glasberg stationary approximation diverges
# from phonometry MG/Zwicker and MoSQITo Zwicker beyond calibration.
_register("F-9", "perception_cal_documented", ["specificLoudness"])
_register("F-9", "perception_cal_rms", ["specificLoudness"])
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

# F-14 (the tonality prominence neighbourhood off-by-one: +-1 bin instead of the +-2-bin
# main lobe) is fixed in M50.G.B: `psychoacoustics/masking.rs::prominence` excludes the
# whole main lobe (`abs_diff <= MAIN_LOBE_BINS`).


def known_finding(fixture: str, tool: str) -> str | None:
    return KNOWN_FINDINGS.get((fixture, tool))

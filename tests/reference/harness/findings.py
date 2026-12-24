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

# F-9: narrowed to the steady `maxSone`/`n5Sone` cross-model benchmark spread. The engine's
# Moore-Glasberg model matches phonometry MG `meanSone`/`n5Phon` on every fixture, and the
# per-ear `specificLoudness` pattern matches phonometry's `specific` (one ear before
# binaural inhibition) since M50.G.G (`psychoacoustics/loudness.rs::analyze_frame`).
# The three remaining checks compare the engine's MG `maxSone`/`n5Sone` against Zwicker /
# MoSQITo values that differ from MG beyond the shared 15 % tolerance (measured 43 %,
# 66 %, 13 %), so the finding is that documented cross-model spread, not a conformance
# gap: the engine has a single documented MG (ISO 532-2 family) model.
_register("F-9", "perception_tone_250", ["loudness"])
_register("F-9", "perception_tone_8k", ["loudness"])
_register("F-9", "perception_harmonic", ["loudness"])

# F-10: narrowed to the sharpness model basis. The DIN 45692 g(z)/k weighting in
# `tools/sharpness.rs` is applied to the engine's own Moore-Glasberg specific-loudness
# pattern, while phonometry's `sharpness_din` derives from the ISO 532-1 Zwicker
# stationary pattern. Applying DIN 45692 to phonometry's MG pattern gives
# 0.3032/0.5682/2.4598/5.7487 acum for tone_250/500/4k/8k vs the golden (Zwicker)
# 0.3697/0.6340/2.8194/6.4631 (ratios 0.82-0.90), matching the engine's
# 0.2961/0.5590/2.4783/5.8893; the weighting is consistent, the specific-loudness model
# differs. Resolving it needs an ISO 532-1 Zwicker stationary loudness implementation.
for _fixture_name in (
    "perception_tone_250",
    "perception_tone_500",
    "perception_tone_4k",
    "perception_tone_8k",
):
    _register("F-10", _fixture_name, ["sharpness"])

# F-11 (roughness band-envelope model: 30 Hz depth ratio and the modulation-rate response)
# is fixed in M50.G.H: the modulation filter is a single broad 70 Hz band-pass (Q = 1.25,
# formerly two cascaded Q = 2.0 biquads), which raises the 30/70 Hz depth ratio from
# ≈0.12 to ≈0.47 (ECMA-418-2 G(f) gives ≈0.45) while keeping the 1 kHz / 60 dB SPL /
# 100 % AM / 70 Hz reference at ≈1 asper and the 50 % depth ratio linear (≈0.53).

# F-12 (fluctuation strength: the 8 Hz rate ratio and the windowed 4 Hz value) is fixed
# in M50.G.H: the fluctuation filter is a single broad 4 Hz band-pass (Q = 0.6,
# FLUCTUATION_SCALE = 0.83), so 8 Hz keeps ≈0.66 of the 4 Hz depth (the reference
# models' rate ratio is ≈0.80) and the 4 Hz window reads ≈1.0 vacil (ECMA 0.685, Osses
# 1.06); the roughness and fluctuation filters share the single-stage topology.

# F-13 (masking spectrum normalization and masker model) is fixed in M50.G.A/B: the
# Parseval power spectrum with sub-floor leakage (F-8) and the +-2-bin main-lobe
# prominence (F-14) bring every masking golden within its predeclared tolerance.

# F-14 (the tonality prominence neighbourhood off-by-one: +-1 bin instead of the +-2-bin
# main lobe) is fixed in M50.G.B: `psychoacoustics/masking.rs::prominence` excludes the
# whole main lobe (`abs_diff <= MAIN_LOBE_BINS`).


def known_finding(fixture: str, tool: str) -> str | None:
    return KNOWN_FINDINGS.get((fixture, tool))

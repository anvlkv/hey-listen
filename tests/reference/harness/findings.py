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
# that failed on the loudness-model shape were resolved with F-9 in M50.H.

# F-9 (steady `maxSone`/`n5Sone` compared the engine's Moore-Glasberg model against
# Zwicker/MoSQITo values) is fixed in M50.H.A/H.B: the engine now has the stationary ISO
# 532-1 Zwicker model (Annex A filterbank) exposed as the `loudnessModel` option, and the
# reference compares each declared model against its own reference (MG mode -> phonometry
# MG for every summary; Zwicker mode -> phonometry Zwicker + MoSQITo `n5Sone`). No golden
# expected value or tolerance was changed to retire it (`perception_tone_250`/
# `perception_tone_8k`/`perception_harmonic` loudness now assert green).

# F-10 (sharpness applied DIN 45692 to the engine's MG pattern while phonometry's
# `sharpness_din` derives from the ISO 532-1 Zwicker pattern) is fixed in M50.H.B:
# `tools/sharpness.rs` now computes on the Zwicker specific-loudness pattern (240 samples
# at 0.1 Bark) with the DIN 45692 clause 5.2 derived k = 0.10793808092894165, so the
# `perception_tone_250/500/4k/8k` sharpness checks assert green against the unchanged
# `sharpness_din` golden.

# F-15 (sharpness computed on the Zwicker Annex A filterbank: the causal filterbank
# starts from zero state and rings past an abrupt burst end) is an open edge-frame
# residual found while retiring F-10 in M50.H.B. The model-basis mismatch is gone, but
# two edge checks still see the filterbank's time-domain transient: `perception_tone_8k`
# sharpness frame 0 (`min`) reads 6.009 acum vs MoSQITo's stationary 6.489 (frames 1..N
# read 6.477), and `pulse_am_4hz` sharpness frame at 1.504 s (first frame after the burst)
# reads 0.745 acum instead of the silent baseline. Neither tolerance nor golden changed.
_register("F-15", "perception_tone_8k", ["sharpness"])
_register("F-15", "pulse_am_4hz", ["sharpness@burst-support"])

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

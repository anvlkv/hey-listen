"""Cross-check references for the pitch trackers (YIN, pYIN, autocorrelation)."""

from __future__ import annotations

import math

import numpy as np

from .common import (
    MIN_RELIABLE_VOICED_FRAMES,
    Context,
    _pitch_grid,
    _round_half_away,
    ak,
    ck,
    sk,
    window_start_check,
)


def _voiced_summary_checks(
    ctx: Context, entry: dict, frames: int, values: list[float | None], f_range: tuple[float, float]
) -> list[dict]:
    voiced = [float(v) for v in values if v is not None]
    median = float(np.median(voiced)) if voiced else None
    mean = float(np.mean(voiced)) if voiced else None
    railed = sum(
        1
        for v in voiced
        if (f_range[1] > 0 and v >= f_range[1] - 0.5) or (f_range[0] > 0 and v <= f_range[0] + 0.5)
    )
    reliable = len(voiced) >= MIN_RELIABLE_VOICED_FRAMES and railed * 2 < len(voiced)
    checks = [
        ck("result.frames", frames, atol=0),
        ck("result.voicedFrames", len(voiced), atol=0),
        ck("result.voicedFraction", len(voiced) / frames if frames else 0.0, atol=0.02),
        ck("result.effectiveMinF0Hz", f_range[0], atol=1e-3),
        ck("result.effectiveMaxF0Hz", f_range[1], atol=1e-3),
        sk("frames", frames, atol=0),
        sk("voicedFrames", len(voiced), atol=0),
        sk("voicedFraction", (len(voiced) / frames if frames else 0.0) * 100.0, atol=2.0),
        sk("f0Reliable", 1.0 if reliable else 0.0, atol=0),
        sk("effectiveMinF0Hz", f_range[0], atol=1e-3),
        sk("effectiveMaxF0Hz", f_range[1], atol=1e-3),
    ] + window_start_check(ctx)
    if reliable and median is not None:
        checks += [
            sk("medianF0Hz", median, rtol=0.03, atol=2.0),
            sk("meanF0Hz", mean, rtol=0.03, atol=2.0),
        ]
    return checks


def _autocorr_reference(
    x: np.ndarray, sr: int, fft: int, hop: int, min_f0: float, max_f0: float
) -> list[float | None]:
    max_period = min(_round_half_away(sr / max(min_f0, 1.0)), fft - 1)
    min_period = max(1, _round_half_away(sr / max(max_f0, 1.0)))
    frames = (len(x) - fft) // hop + 1 if len(x) >= fft else 0
    values: list[float | None] = []
    for index in range(frames):
        start = index * hop
        frame = x[start : start + fft]
        r0 = float(np.sum(frame * frame))
        if r0 < 1e-12:
            values.append(None)
            continue
        full = np.correlate(frame, frame, mode="full")
        zero = len(frame) - 1
        search_max = min(max_period, len(frame) - 1)
        best_period = min_period
        best = -math.inf
        for tau in range(min_period, search_max + 1):
            idx = zero + tau
            if idx >= len(full):
                break
            norm = float(full[idx]) / r0
            if norm > best:
                best = norm
                best_period = tau
        if best > 0.5:
            values.append(sr / best_period)
        else:
            values.append(None)
    return values


def _pitch_yin_reference(
    x: np.ndarray, sr: int, fft: int, hop: int, min_f0: float, max_f0: float
) -> list[float | None]:
    import librosa

    f0 = librosa.yin(
        x,
        fmin=min_f0,
        fmax=max_f0,
        sr=sr,
        frame_length=fft,
        hop_length=hop,
        trough_threshold=0.12,
        center=False,
    )
    frames = (len(x) - fft) // hop + 1 if len(x) >= fft else 0
    values: list[float | None] = []
    for index in range(min(frames, len(f0))):
        start = index * hop
        frame = x[start : start + fft]
        energy = float(np.mean(frame * frame)) if len(frame) else 0.0
        value = float(f0[index])
        voiced = energy > 1e-12 and math.isfinite(value) and value > 0.0
        values.append(value if voiced else None)
    while len(values) < frames:
        values.append(None)
    return values


def _pitch_pyin_reference(
    x: np.ndarray, sr: int, fft: int, hop: int, min_f0: float, max_f0: float
) -> list[float | None]:
    import librosa

    f0, voiced, _probability = librosa.pyin(
        x,
        fmin=min_f0,
        fmax=max_f0,
        sr=sr,
        frame_length=fft,
        hop_length=hop,
        center=False,
    )
    frames = (len(x) - fft) // hop + 1 if len(x) >= fft else 0
    values: list[float | None] = []
    for index in range(min(frames, len(f0))):
        value = float(f0[index])
        is_voiced = bool(voiced[index]) if index < len(voiced) else False
        values.append(value if is_voiced and math.isfinite(value) and value > 0.0 else None)
    while len(values) < frames:
        values.append(None)
    return values


def _pitch_f0_options(tool: str, options: dict) -> tuple[float, float]:
    if tool == "pitchAutocorr":
        return (
            float(options.get("minF0Hz", 60.0)),
            float(options.get("maxF0Hz", 1200.0)),
        )
    return (
        float(options.get("minF0Hz", 50.0)),
        float(options.get("maxF0Hz", 2000.0)),
    )


def ref_pitch_yin(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    x = ctx.selected_mono(params)
    fft, hop = _pitch_grid(x, params)
    f_range = _pitch_f0_options("pitchYin", entry["options"])
    values = _pitch_yin_reference(x, ctx.sr, fft, hop, *f_range)
    checks = _voiced_summary_checks(ctx, entry, len(values), values, f_range)
    checks.append(ak("result.values", values, atol=3.0, rtol=0.01))
    return checks


def _pyin_effective_range(sr: int, fft: int, min_f0: float, max_f0: float) -> tuple[float, float]:
    if fft == 0 or sr <= 0:
        return 0.0, 0.0
    tau_min = max(int(math.floor(sr / max(max_f0, 1.0))), 2)
    tau_max = min(int(math.ceil(sr / max(min_f0, 1.0))), fft // 2)
    if tau_max <= tau_min:
        return 0.0, 0.0
    n_bins = 108
    base = 27.5

    def freq_to_bin(frequency: float) -> int:
        if frequency <= 0.0:
            return 0
        bin_index = _round_half_away(12.0 * math.log2(float(np.float32(frequency)) / base))
        return max(0, min(n_bins - 1, bin_index))

    def centre(bin_index: int) -> float:
        return base * 2.0 ** (bin_index / 12.0)

    bin_min = freq_to_bin(max(min_f0, 1.0))
    bin_max = freq_to_bin(max(max_f0, min_f0))
    while bin_min <= bin_max and centre(bin_min) < min_f0:
        bin_min += 1
    while bin_min <= bin_max and centre(bin_max) > max_f0:
        bin_max -= 1
    if bin_min > bin_max:
        return 0.0, 0.0
    low = max(centre(bin_min), sr / tau_max)
    high = min(centre(bin_max), sr / tau_min)
    return float(np.float32(low)), float(np.float32(high))


def ref_pitch_pyin(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    x = ctx.selected_mono(params)
    fft, hop = _pitch_grid(x, params)
    f_range = _pitch_f0_options("pitchPyin", entry["options"])
    effective = _pyin_effective_range(ctx.sr, fft, *f_range)
    values = _pitch_pyin_reference(x, ctx.sr, fft, hop, *f_range)
    return _voiced_summary_checks(ctx, entry, len(values), values, effective)


def ref_pitch_autocorr(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    x = ctx.selected_mono(params)
    fft, hop = _pitch_grid(x, params)
    f_range = _pitch_f0_options("pitchAutocorr", entry["options"])
    values = _autocorr_reference(x, ctx.sr, fft, hop, *f_range)
    checks = _voiced_summary_checks(ctx, entry, len(values), values, f_range)
    checks.append(ak("result.values", values, atol=0.2))
    return checks

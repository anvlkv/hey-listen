"""Cross-check references for the time/spectral series tools."""

from __future__ import annotations

import math

import numpy as np

from .common import (
    MAX_FRAME_RMS_FRAMES,
    Context,
    _db,
    _frame_grid,
    _pad_to_fft,
    _round_half_away,
    _stft_rfft,
    ak,
    ck,
    exact_times,
    grid_checks,
    sk,
    window_start_check,
)


def ref_frame_rms(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    options = entry["options"]
    x = ctx.selected_mono(params)
    frame_ms = float(options.get("frameMs", 10.0))
    hop_ms = float(options.get("hopMs", 5.0))
    frame = max(1, _round_half_away(frame_ms / 1000.0 * ctx.sr))
    requested_hop = max(1, _round_half_away(hop_ms / 1000.0 * ctx.sr))
    hop = max(requested_hop, max(1, math.ceil(len(x) / MAX_FRAME_RMS_FRAMES)))
    values: list[float] = []
    times: list[float] = []
    start = 0
    while start < len(x):
        end = min(start + frame, len(x))
        chunk = x[start:end]
        rms = float(np.sqrt(np.mean(chunk * chunk))) if len(chunk) else 0.0
        values.append(_db(rms))
        times.append(ctx.start_time + (start + (end - start) / 2.0) / ctx.sr)
        if end >= len(x):
            break
        start += hop
    present = [value for value in values]
    mean = float(np.mean(present)) if present else 0.0
    return [
        ck("result.frames", len(values), atol=0),
        *grid_checks(ctx, hop=hop, frame=frame),
        ak("result.values", values, atol=0.02),
        sk("frames", len(values), atol=0),
        sk("frameSize", frame, atol=0),
        sk("hopSize", hop, atol=0),
        sk("minDb", min(present) if present else 0.0, atol=0.02),
        sk("maxDb", max(present) if present else 0.0, atol=0.02),
        sk("meanDb", mean, atol=0.02),
        exact_times("result.times", times, atol_seconds=1e-4),
    ]


def _features_grid(ctx: Context, entry: dict) -> tuple[np.ndarray, int, int, np.ndarray]:
    x = ctx.selected_mono(entry["params"])
    fft, hop = _frame_grid(x, entry["params"])
    padded = _pad_to_fft(x, fft)
    # Oxiaudio's feature functions hardcode a Hann window on the shared frame grid.
    frames = _stft_rfft(padded, fft, hop, "hann")
    return frames, fft, hop, x


def _spectral_series_checks(
    ctx: Context, entry: dict, values: list[float], atol: float, rtol: float = 0.0
) -> list[dict]:
    return [
        ak("result.values", values, atol=atol, rtol=rtol),
        sk("frames", len(values), atol=0),
    ] + window_start_check(ctx)


def ref_spectral_centroid(ctx: Context, entry: dict) -> list[dict]:
    frames, fft, _hop, _x = _features_grid(ctx, entry)
    freqs = np.arange(fft // 2 + 1) * ctx.sr / fft
    values: list[float] = []
    for frame in frames:
        power = np.abs(frame) ** 2
        total = float(power.sum())
        if total < 1e-12:
            values.append(0.0)
        else:
            values.append(float((freqs * power).sum() / total))
    return _spectral_series_checks(ctx, entry, values, atol=0.5)


def ref_spectral_flux(ctx: Context, entry: dict) -> list[dict]:
    frames, fft, _hop, _x = _features_grid(ctx, entry)
    values = [0.0] * len(frames)
    for index in range(1, len(frames)):
        diff = np.abs(frames[index]) - np.abs(frames[index - 1])
        values[index] = float(np.sqrt(np.sum(np.maximum(diff, 0.0) ** 2)))
    return _spectral_series_checks(ctx, entry, values, atol=1e-4, rtol=2e-3)


def ref_spectral_rolloff(ctx: Context, entry: dict) -> list[dict]:
    frames, fft, _hop, _x = _features_grid(ctx, entry)
    percent = min(0.99, max(0.01, float(entry["options"].get("rolloffPercent", 0.85))))
    bin_hz = ctx.sr / fft
    values: list[float] = []
    for frame in frames:
        power = np.abs(frame) ** 2
        total = float(power.sum())
        if total < 1e-12:
            values.append(0.0)
            continue
        target = total * percent
        cumulative = 0.0
        chosen = len(power) * bin_hz
        for k, value in enumerate(power):
            cumulative += float(value)
            if cumulative >= target:
                chosen = k * bin_hz
                break
        values.append(float(chosen))
    return _spectral_series_checks(ctx, entry, values, atol=1.0)


def ref_spectral_flatness(ctx: Context, entry: dict) -> list[dict]:
    frames, _fft, _hop, _x = _features_grid(ctx, entry)
    values: list[float] = []
    for frame in frames:
        power = np.maximum(np.abs(frame) ** 2, 1e-20)
        half = len(power)
        if half == 0:
            values.append(0.0)
            continue
        arithmetic = float(power.mean())
        geometric = float(np.exp(np.log(power).sum() / half))
        values.append(0.0 if arithmetic < 1e-20 else geometric / arithmetic)
    return _spectral_series_checks(ctx, entry, values, atol=1e-3)


def ref_spectral_bandwidth(ctx: Context, entry: dict) -> list[dict]:
    frames, fft, _hop, _x = _features_grid(ctx, entry)
    freqs = np.arange(fft // 2 + 1) * ctx.sr / fft
    values: list[float] = []
    for frame in frames:
        power = np.abs(frame) ** 2
        total = float(power.sum())
        if total < 1e-12:
            values.append(0.0)
            continue
        centroid = float((freqs * power).sum() / total)
        variance = float(((freqs - centroid) ** 2 * power).sum() / total)
        values.append(math.sqrt(max(variance, 0.0)))
    return _spectral_series_checks(ctx, entry, values, atol=0.5)


def ref_spectral_entropy(ctx: Context, entry: dict) -> list[dict]:
    frames, _fft, _hop, _x = _features_grid(ctx, entry)
    values: list[float] = []
    eps = 1e-12
    for frame in frames:
        power = np.abs(frame) ** 2
        total = float(power.sum())
        if total < 1e-20:
            values.append(0.0)
            continue
        p = power / total
        values.append(float(np.sum(-(p + eps) * np.log2(p + eps))))
    return _spectral_series_checks(ctx, entry, values, atol=1e-3)


def ref_spectral_crest(ctx: Context, entry: dict) -> list[dict]:
    frames, _fft, _hop, _x = _features_grid(ctx, entry)
    values: list[float] = []
    for frame in frames:
        power = np.abs(frame) ** 2
        mean = float(power.mean()) if len(power) else 0.0
        if mean < 1e-20:
            values.append(0.0)
        else:
            values.append(float(power.max() / mean))
    return _spectral_series_checks(ctx, entry, values, atol=1e-3, rtol=5e-3)

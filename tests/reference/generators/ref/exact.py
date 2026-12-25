"""Exact-tier references: analytic definitions over the fixture samples."""

from __future__ import annotations

import math

import numpy as np

from .common import (
    DB_FLOOR,
    MAX_ENVELOPE,
    MAX_SPATIAL_FRAMES,
    Context,
    _amplitude_magnitudes,
    _db,
    _frame_grid,
    _pad_to_fft,
    _round_half_away,
    ak,
    ck,
    exact_times,
    lk,
    sk,
    window_start_check,
)


def ref_levels(ctx: Context, entry: dict) -> list[dict]:
    x = ctx.selected_mono(entry["params"])
    peak = float(np.max(np.abs(x))) if len(x) else 0.0
    rms = float(np.sqrt(np.mean(x * x))) if len(x) else 0.0
    peak_db, rms_db = _db(peak), _db(rms)
    duration = len(x) / ctx.sr
    checks = [
        ck("result.frames", len(x), atol=0),
        ck("result.duration", duration, atol=1e-6),
        ck("result.peak", peak, atol=1e-4),
        ck("result.rms", rms, atol=1e-4),
        ck("result.peakDb", peak_db, atol=0.02),
        ck("result.rmsDb", rms_db, atol=0.02),
        ck("result.sampleRate", ctx.sr, atol=0),
        sk("peakDb", peak_db, atol=0.02),
        sk("rmsDb", rms_db, atol=0.02),
        sk("duration", duration, atol=1e-6),
    ]
    return checks


def ref_waveform(ctx: Context, entry: dict) -> list[dict]:
    x = ctx.selected_mono(entry["params"])
    checks = ref_levels(ctx, entry)
    if not len(x):
        return checks
    peak = float(np.max(np.abs(x)))
    rms = float(np.sqrt(np.mean(x * x)))
    step = max(1, math.ceil(len(x) / MAX_ENVELOPE))
    count = math.ceil(len(x) / step)
    clipped = 0
    for start in range(0, len(x), step):
        chunk = x[start : start + step]
        if float(np.max(chunk)) >= 1.0 or float(np.min(chunk)) <= -1.0:
            clipped += 1
    checks += [
        ck("result.peak", peak, atol=1e-4),
        ck("result.rms", rms, atol=1e-4),
        ck("result.peakDb", _db(peak), atol=0.02),
        ck("result.rmsDb", _db(rms), atol=0.02),
        ck("result.clippedBuckets", clipped, atol=0),
        lk("result.min", count),
        lk("result.max", count),
        lk("result.bucketRms", count),
    ]
    checks += window_start_check(ctx)
    return checks


def ref_zero_crossing_rate(ctx: Context, entry: dict) -> list[dict]:
    x = ctx.selected_mono(entry["params"])
    fft, hop = _frame_grid(x, entry["params"])
    padded = _pad_to_fft(x, fft)
    frames = (len(padded) - fft) // hop + 1 if len(padded) >= fft else 0
    values: list[float] = []
    for index in range(frames):
        start = index * hop
        frame = padded[start : start + fft]
        if len(frame) < 2:
            values.append(0.0)
            continue
        signs = frame >= 0.0
        crossings = int(np.sum(signs[:-1] != signs[1:]))
        values.append(crossings / len(frame))
    return [
        ck("result.frames", frames, atol=0),
        ck("result.hopSize", hop, atol=0),
        ak("result.values", values, atol=1e-6),
        sk("frames", frames, atol=0),
    ] + window_start_check(ctx)


def ref_spectrum(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    x = ctx.selected_mono(params)
    fft, hop = _frame_grid(x, params)
    mags = _amplitude_magnitudes(x, fft, hop, params.get("windowFn", "hann"))
    frequencies = np.arange(fft // 2 + 1) * ctx.sr / fft
    low, high = ctx.band(params)
    kept = [k for k in range(fft // 2 + 1) if low <= frequencies[k] <= high]
    checks: list[dict] = [
        ck("result.fftSize", fft, atol=0),
        ck("result.hopSize", hop, atol=0),
        ck("result.frames", len(mags), atol=0),
        sk("fftSize", fft, atol=0),
        sk("hopSize", hop, atol=0),
        sk("frames", len(mags), atol=0),
        lk("result.freqs", len(kept)),
        lk("result.magDb", len(kept)),
    ]
    if len(mags) == 0 or not kept:
        return checks
    mean = mags[:, kept].mean(axis=0)
    mag_db = np.array([_db(float(value)) for value in np.maximum(mean, 1e-10)])
    peak_index = 0
    peak_db = DB_FLOOR
    for index, value in enumerate(mag_db):
        if value > peak_db:
            peak_db = float(value)
            peak_index = index
    peak_hz = float(frequencies[kept[peak_index]])
    checks += [
        ck("result.peakHz", peak_hz, atol=0.1),
        ck("result.peakDb", peak_db, atol=0.05),
        ck(f"result.magDb[{peak_index}]", peak_db, atol=0.05),
        ck("result.magDb[0]", mag_db[0], atol=0.05),
        sk("peakHz", peak_hz, atol=0.1),
        sk("peakDb", peak_db, atol=0.05),
    ]
    return checks


def _correlation(left: np.ndarray, right: np.ndarray) -> float | None:
    lr = float(np.sum(left * right))
    ll = float(np.sum(left * left))
    rr = float(np.sum(right * right))
    if ll <= np.finfo(float).eps and rr <= np.finfo(float).eps:
        return None
    denom = math.sqrt(ll * rr)
    if denom <= np.finfo(float).eps:
        return 0.0
    return max(-1.0, min(1.0, lr / denom))


def ref_spatial(ctx: Context, entry: dict) -> list[dict]:
    if ctx.channels < 2:
        raise ValueError(f"{ctx.fixture['name']}: spatial requires stereo")
    # Spatial is the documented channel exception: read L/R before channel selection,
    # filter each side independently, resample each side, and ignore the `channel` param.
    left, right = ctx.spatial_pair()
    frame = max(2, _round_half_away(0.020 * ctx.sr))
    requested_hop = max(1, _round_half_away(0.010 * ctx.sr))
    hop = max(requested_hop, max(1, math.ceil(len(left) / MAX_SPATIAL_FRAMES)))
    values: list[float | None] = []
    start = 0
    while start < len(left):
        end = min(start + frame, len(left))
        values.append(_correlation(left[start:end], right[start:end]))
        if end >= len(left):
            break
        start += hop
    mid = (left + right) / 2.0
    side = (left - right) / 2.0
    mid_db = _db(float(np.sqrt(np.mean(mid * mid))))
    side_db = _db(float(np.sqrt(np.mean(side * side))))
    present = [value for value in values if value is not None]
    minimum = min(present) if present else 0.0
    maximum = max(present) if present else 0.0
    return [
        ck("result.sampleRate", ctx.sr, atol=0),
        ck("result.hopSize", hop, atol=0),
        lk("result.values", len(values)),
        ck("result.midDb", mid_db, atol=0.02),
        ck("result.sideDb", side_db, atol=0.02),
        ck("result.minValue", minimum, atol=1e-4),
        ck("result.maxValue", maximum, atol=1e-4),
        ak("result.values", values, atol=1e-4),
        sk("frames", len(values), atol=0),
        sk("midDb", mid_db, atol=0.02),
        sk("sideDb", side_db, atol=0.02),
        sk("min", minimum, atol=1e-4),
        sk("max", maximum, atol=1e-4),
        exact_times(
            "result.times",
            [ctx.start_time + index * hop / ctx.sr for index in range(len(values))],
            atol_seconds=1e-4,
        ),
    ] + window_start_check(ctx)

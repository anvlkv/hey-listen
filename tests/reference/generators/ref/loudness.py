"""Cross-check references for the EBU R128 loudness tools."""

from __future__ import annotations

import math

import numpy as np

from .common import Context, ak, ck, sk, window_start_check


def _k_weight(x: np.ndarray, sr: int) -> np.ndarray:
    from scipy.signal import lfilter

    if sr == 48000:
        b1 = [1.5351249, -2.6916962, 1.1983929]
        a1 = [1.0, -1.6906593, 0.73248077]
        b2 = [1.0, -2.0, 1.0]
        a2 = [1.0, -1.9900475, 0.99007225]
    else:
        # Approximate filters are not needed for the 48 kHz fixtures; fail loudly.
        raise NotImplementedError(f"K-weighting reference is only defined at 48 kHz (got {sr})")
    stage1 = lfilter(b1, a1, x)
    return lfilter(b2, a2, stage1)


def _momentary_blocks(x: np.ndarray, sr: int) -> list[float]:
    weighted = _k_weight(x, sr)
    block = int(0.4 * sr)
    hop = int(0.1 * sr)
    if block == 0 or hop == 0 or len(weighted) < block:
        return []
    count = (len(weighted) - block) // hop + 1
    values: list[float] = []
    for index in range(count):
        start = index * hop
        end = min(start + block, len(weighted))
        chunk = weighted[start:end]
        mean_sq = float(np.mean(chunk * chunk)) if len(chunk) else 0.0
        if mean_sq < 1e-12:
            values.append(float("-inf"))
        else:
            values.append(-0.691 + 10.0 * math.log10(mean_sq))
    return values


def ref_loudness_integrated(ctx: Context, entry: dict) -> list[dict]:
    import pyloudnorm as pyln

    x = ctx.selected_mono(entry["params"])
    # The DeMan filter class uses the ITU-R BS.1770 coefficients rather than
    # pyloudnorm's default RBJ approximation.
    meter = pyln.Meter(ctx.sr, filter_class="DeMan")
    lufs = float(meter.integrated_loudness(x[:, None]))
    return [
        sk("lufs", lufs, atol=0.25),
        ck("result.lufs", lufs, atol=0.25),
    ] + window_start_check(ctx)


def ref_loudness_momentary(ctx: Context, entry: dict) -> list[dict]:
    x = ctx.selected_mono(entry["params"])
    blocks = _momentary_blocks(x, ctx.sr)
    values = [None if not math.isfinite(v) else v for v in blocks]
    return [
        ak("result.values", values, atol=0.25),
        ck("result.hopSize", max(1, ctx.sr // 10), atol=0),
        sk("frames", len(values), atol=0),
    ] + window_start_check(ctx)


def ref_loudness_range(ctx: Context, entry: dict) -> list[dict]:
    x = ctx.selected_mono(entry["params"])
    blocks = _momentary_blocks(x, ctx.sr)
    gated_abs = [v for v in blocks if math.isfinite(v) and v > -70.0]
    lra = 0.0
    if len(gated_abs) >= 2:
        ungated_power = sum(10.0 ** (v / 10.0) for v in gated_abs) / len(gated_abs)
        if ungated_power > 0.0:
            ungated_lufs = -0.691 + 10.0 * math.log10(ungated_power)
            threshold = ungated_lufs - 20.0
            gated_rel = sorted(v for v in gated_abs if v > threshold)
            if len(gated_rel) >= 2:
                n = len(gated_rel)
                idx10 = min(int(n * 0.10), n - 1)
                idx95 = min(int(n * 0.95), n - 1)
                lra = max(0.0, gated_rel[idx95] - gated_rel[idx10])
    return [
        sk("lra", lra, atol=0.25),
        ck("result.lra", lra, atol=0.25),
    ] + window_start_check(ctx)

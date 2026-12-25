"""Independent time-grid and resampling helpers (M50.B).

Nothing here reads the Rust engine: the window slice uses the documented half-open
source-interval rule and resampling uses `scipy.signal.resample_poly` as the declared
reference resampler.
"""

from __future__ import annotations

import math
from math import gcd

import numpy as np
from scipy import signal


def window_bounds(sr: int, full_frames: int, window: dict | None) -> tuple[int, int]:
    """The independent half-open slice bounds for a source-seconds window."""
    if window is None:
        return 0, full_frames
    start = float(window.get("start", 0.0))
    end = (
        float(window["end"])
        if window.get("end") is not None
        else full_frames / sr
    )
    first = max(0, min(full_frames, math.ceil(start * sr)))
    last = max(0, min(full_frames, math.ceil(end * sr)))
    if last < first:
        last = first
    return first, last


def expected_window_start(sr: int, full_frames: int, window: dict | None) -> float:
    """First-sample source time of the window under the `ceil(start * sr)` rule."""
    first, _ = window_bounds(sr, full_frames, window)
    return first / sr


def resample_reference(samples: np.ndarray, from_rate: int, to_rate: int) -> np.ndarray:
    """The declared reference resampler: `scipy.signal.resample_poly` per channel."""
    if from_rate == to_rate or samples.size == 0:
        return samples
    divisor = gcd(int(from_rate), int(to_rate))
    up = int(to_rate) // divisor
    down = int(from_rate) // divisor
    if samples.ndim == 1:
        return signal.resample_poly(samples, up, down)
    return np.stack(
        [
            signal.resample_poly(samples[:, channel], up, down)
            for channel in range(samples.shape[1])
        ],
        axis=1,
    )


def hann_window(n: int) -> np.ndarray:
    """A periodic-free symmetric Hann window of `n` samples (endpoints zero)."""
    if n <= 0:
        return np.zeros(0, dtype=np.float64)
    if n == 1:
        return np.ones(1, dtype=np.float64)
    x = 2.0 * np.pi * np.arange(n, dtype=np.float64) / (n - 1)
    return 0.5 - 0.5 * np.cos(x)


def closest_containing_frame(
    pulse_time: float,
    window_start: float,
    frame_duration: float,
    hop_duration: float,
    *,
    centred_weight: bool = True,
    frame_count: int | None = None,
) -> tuple[int, float]:
    """The frame whose support contains `pulse_time` with the largest Hann weight.

    Frame `i` covers `[window_start + i*hop, window_start + i*hop + frame)` and is
    reported by its start time (or its centre when `centred_weight` names the
    frameRms convention). Returns `(index, start_time)`.
    """
    first = int(math.floor((pulse_time - window_start - frame_duration) / hop_duration)) - 1
    last = int(math.floor((pulse_time - window_start) / hop_duration)) + 1
    best = None
    best_weight = -1.0
    for index in range(max(0, first), last + 1):
        if frame_count is not None and index >= frame_count:
            break
        start = window_start + index * hop_duration
        offset = pulse_time - start
        if offset < -1e-12 or offset >= frame_duration - 1e-12:
            continue
        if centred_weight:
            # The Hann weight at the impulse's sample offset inside the frame.
            position = offset / frame_duration
            weight = 0.5 - 0.5 * math.cos(2.0 * math.pi * position) if 0.0 < position < 1.0 else 0.0
        else:
            weight = 1.0
        if weight > best_weight:
            best_weight = weight
            best = (index, start)
    if best is None:
        return 0, window_start
    return best

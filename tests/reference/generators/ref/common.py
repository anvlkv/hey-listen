"""Shared reference helpers: tolerance constructors, the fixture context and STFT grid.

Every `ref/*.py` module builds checks with these constructors, so the tolerance is
always stored beside the expected value. Nothing here reads the Rust engine.
"""

from __future__ import annotations

import math
from pathlib import Path
from typing import Any

import numpy as np
import soundfile as sf

# Engine constants the reference must match to compare the same definition.
DB_FLOOR = -120.0
MAX_ENVELOPE = 2048
MAX_FRAME_RMS_FRAMES = 8192
MAX_PITCH_FRAMES = 512
MAX_RHYTHM_FRAMES = 4096
MAX_STFT_CELLS = 8_000_000
MAX_SPEC_BINS = 512
MAX_SPEC_FRAMES = 512
MAX_SPATIAL_FRAMES = 4096
MIN_RELIABLE_VOICED_FRAMES = 8


def _num(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, (np.floating, float)):
        value = float(value)
        return value if math.isfinite(value) else None
    if isinstance(value, (np.integer, int)):
        return int(value)
    if isinstance(value, (np.bool_, bool)):
        return bool(value)
    if isinstance(value, np.ndarray):
        return [_num(item) for item in value.tolist()]
    if isinstance(value, (list, tuple)):
        return [_num(item) for item in value]
    return value


def ck(path: str, value: Any, atol: float = 0.0, rtol: float = 0.0) -> dict:
    check: dict[str, Any] = {"path": path, "value": _num(value), "atol": float(atol)}
    if rtol:
        check["rtol"] = float(rtol)
    return check


def sk(key: str, value: Any, atol: float = 0.0, rtol: float = 0.0) -> dict:
    check: dict[str, Any] = {"summaryKey": key, "value": _num(value), "atol": float(atol)}
    if rtol:
        check["rtol"] = float(rtol)
    return check


def ak(path: str, values: Any, atol: float = 0.0, rtol: float = 0.0) -> dict:
    check: dict[str, Any] = {"path": path, "values": _num(values), "atol": float(atol)}
    if rtol:
        check["rtol"] = float(rtol)
    return check


def lk(path: str, length: int) -> dict:
    return {"path": path, "length": int(length)}


def tk(path: str, times: Any, jitter_hops: float = 1.0, atol_seconds: float = 0.0) -> dict:
    check: dict[str, Any] = {
        "path": path,
        "times": _num(times),
        "jitterHops": float(jitter_hops),
    }
    if atol_seconds:
        check["atolSeconds"] = float(atol_seconds)
    return check


def _round_half_away(value: float) -> int:
    return int(math.floor(value + 0.5)) if value >= 0 else int(math.ceil(value - 0.5))


def _db(value: float) -> float:
    if value > 0.0 and math.isfinite(value):
        return max(20.0 * math.log10(value), DB_FLOOR)
    return DB_FLOOR


class Context:
    def __init__(self, fixture: dict, root: Path):
        self.fixture = fixture
        self.params_spec = fixture["parameters"]
        self.sr = int(fixture["sampleRate"])
        self.path = root / fixture["file"]
        data, sr = sf.read(str(self.path), dtype="float32", always_2d=True)
        if int(sr) != self.sr:
            raise AssertionError(f"{fixture['name']}: sample rate {sr} != {self.sr}")
        self.raw = data.astype(np.float64)
        self.sr = int(sr)
        self.channels = int(data.shape[1])

    @property
    def mono(self) -> np.ndarray:
        return self.raw[:, 0] if self.channels == 1 else self.raw.mean(axis=1)

    def selected_mono(self, params: dict) -> np.ndarray:
        channel = params.get("channel")
        if channel is None or int(channel) >= self.channels:
            return self.mono
        return self.raw[:, int(channel)]

    def band(self, params: dict) -> tuple[float, float]:
        nyquist = self.sr / 2.0
        low = max(float(params.get("freqMinHz", 0.0) or 0.0), 0.0)
        high_raw = float(params.get("freqMaxHz", 0.0) or 0.0)
        high = min(high_raw, nyquist) if high_raw > 0.0 else nyquist
        return low, max(high, low)


def _fft(params: dict) -> int:
    return int(max(64, min(32768, int(params["fftSize"]))))


def _hop(fft: int, params: dict) -> int:
    hop = float(params.get("hop", 0.25))
    if not math.isfinite(hop):
        hop = 0.25
    hop = max(0.01, min(1.0, hop))
    return max(1, _round_half_away(fft * hop))


def _effective_hop(fft: int, length: int, requested: int) -> int:
    requested = max(1, requested)
    if length <= fft:
        return requested
    bins = fft // 2 + 1
    max_frames = max(MAX_STFT_CELLS // bins, 1)
    needed = math.ceil((length - fft) / max(1, max_frames - 1))
    return max(requested, needed)


def _frame_grid(mono: np.ndarray, params: dict) -> tuple[int, int]:
    fft = _fft(params)
    hop = _effective_hop(fft, len(mono), _hop(fft, params))
    return fft, hop


def _pitch_grid(mono: np.ndarray, params: dict) -> tuple[int, int]:
    fft, hop = _frame_grid(mono, params)
    min_hop = max(1, math.ceil(len(mono) / MAX_PITCH_FRAMES))
    return fft, max(hop, min_hop)


def _pad_to_fft(mono: np.ndarray, fft: int) -> np.ndarray:
    if len(mono) >= fft:
        return mono
    out = np.zeros(fft, dtype=np.float64)
    out[: len(mono)] = mono
    return out


def _window(kind: str, n: int) -> np.ndarray:
    if n <= 0:
        return np.zeros(0, dtype=np.float64)
    if n == 1:
        return np.ones(1, dtype=np.float64)
    x = 2.0 * np.pi * np.arange(n, dtype=np.float64) / (n - 1)
    if kind == "rectangular":
        return np.ones(n, dtype=np.float64)
    if kind == "hann":
        return 0.5 - 0.5 * np.cos(x)
    if kind == "hamming":
        return 0.54 - 0.46 * np.cos(x)
    if kind == "blackman":
        return 0.42 - 0.5 * np.cos(x) + 0.08 * np.cos(2.0 * x)
    raise ValueError(f"unknown window function: {kind}")


def _stft_rfft(signal: np.ndarray, fft: int, hop: int, kind: str) -> np.ndarray:
    """Raw one-sided complex STFT frames (no normalization), matching oxifft's grid."""
    if fft <= 0 or hop <= 0 or len(signal) < fft:
        return np.zeros((0, fft // 2 + 1), dtype=np.complex128)
    w = _window(kind, fft)
    frames = (len(signal) - fft) // hop + 1
    out = np.empty((frames, fft // 2 + 1), dtype=np.complex128)
    for index in range(frames):
        start = index * hop
        out[index] = np.fft.rfft(signal[start : start + fft] * w)
    return out


def _amplitude_magnitudes(signal: np.ndarray, fft: int, hop: int, kind: str) -> np.ndarray:
    w = _window(kind, fft)
    gain = 1.0 / float(np.sum(w)) if float(np.sum(w)) != 0.0 else 1.0
    raw = np.abs(_stft_rfft(signal, fft, hop, kind))
    factors = np.full(fft // 2 + 1, 2.0)
    factors[0] = 1.0
    if fft % 2 == 0:
        factors[fft // 2] = 1.0
    return raw * gain * factors

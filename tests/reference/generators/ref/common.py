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

from .conditioning import apply_graph
from .timegrid import resample_reference, window_bounds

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


def exact_times(path: str, times: Any, atol_seconds: float = 0.0) -> dict:
    """An exact time array (no hop-jitter allowance unless requested)."""
    check: dict[str, Any] = {"path": path, "exactTimes": _num(times)}
    if atol_seconds:
        check["atolSeconds"] = float(atol_seconds)
    return check


def cross_match(path: str, other: str, *, rebase: float = 0.0, atol: float = 0.0) -> dict:
    """Assert `path[i] == other[i] + rebase` within `atol` inside one envelope."""
    return {
        "path": path,
        "matchesPath": {"other": other, "rebase": float(rebase), "atol": float(atol)},
    }


def window_start_check(ctx: "Context", path: str = "result.windowStart", atol: float = 1e-6) -> list[dict]:
    """The result's window origin must equal the independent slice's first-sample time."""
    if ctx.window is None:
        return []
    return [ck(path, ctx.start_time, atol=atol)]


def grid_checks(
    ctx: "Context",
    *,
    hop: int | None = None,
    frame: int | None = None,
    sample_rate: bool = True,
) -> list[dict]:
    """Convenience assertions for the time-grid fields the harness checks by name."""
    checks: list[dict] = []
    if sample_rate:
        checks.append(ck("result.sampleRate", ctx.sr, atol=0))
    if hop is not None:
        checks.append(ck("result.hopSize", hop, atol=0))
    if frame is not None:
        checks.append(ck("result.frameSize", frame, atol=0))
    checks += window_start_check(ctx)
    return checks


def _round_half_away(value: float) -> int:
    return int(math.floor(value + 0.5)) if value >= 0 else int(math.ceil(value - 0.5))


def _db(value: float) -> float:
    if value > 0.0 and math.isfinite(value):
        return max(20.0 * math.log10(value), DB_FLOOR)
    return DB_FLOOR


class Context:
    """The fixture samples a reference measures, sliced and conditioned.

    The window rule is the independent half-open source interval: include samples whose
    timestamps satisfy `start <= n / sr < end`, i.e. `first = ceil(start * sr)`,
    `last = ceil(end * sr)` and `raw = raw[first:last]`. That is deliberately not the
    engine's slice rule; a disagreement at a boundary is a finding, not a copy.

    Conditioning follows the declared product order: slice, channel selection/filter
    graph (the graph's `input` nodes pick the source channel; the analysis `channel`
    param picks an `output` channel or averages outputs), then resample. Without a
    filter, `channel` selects a source channel and an out-of-range pick falls back to
    the downmix. `spatial` reads L/R before channel selection, filters and resamples
    each side independently, and ignores `channel`.
    """

    def __init__(
        self,
        fixture: dict,
        root: Path,
        window: dict | None = None,
        filter: str | None = None,
        resample_to: int | None = None,
    ):
        self.fixture = fixture
        self.params_spec = fixture["parameters"]
        self.source_sr = int(fixture["sampleRate"])
        self.sr = self.source_sr
        self.path = root / fixture["file"]
        self.root = root
        self.window = window
        self.filter = filter
        self.resample_to = int(resample_to) if resample_to is not None else None
        data, sr = sf.read(str(self.path), dtype="float32", always_2d=True)
        if int(sr) != self.source_sr:
            raise AssertionError(f"{fixture['name']}: sample rate {sr} != {self.source_sr}")
        self.full_frames = int(data.shape[0])
        first, last = window_bounds(self.source_sr, self.full_frames, window)
        self.start_sample = first
        self.end_sample = last
        self.start_time = first / self.source_sr
        # Windowed interleaved source, before conditioning.
        self.raw = data.astype(np.float64)[first:last]
        self.channels = int(self.raw.shape[1])
        if self.resample_to is not None and self.resample_to != self.source_sr:
            self.sr = self.resample_to
        self._selected_cache: dict[int | None, np.ndarray] = {}
        self._spatial_cache: tuple[np.ndarray, np.ndarray] | None = None

    @property
    def mono(self) -> np.ndarray:
        return self.raw[:, 0] if self.channels == 1 else self.raw.mean(axis=1)

    def _resample(self, samples: np.ndarray) -> np.ndarray:
        if self.resample_to is None or self.resample_to == self.source_sr:
            return samples
        return resample_reference(samples, self.source_sr, self.resample_to)

    def selected_mono(self, params: dict) -> np.ndarray:
        channel = params.get("channel")
        key = None if channel is None else int(channel)
        if key in self._selected_cache:
            return self._selected_cache[key]
        if self.filter:
            mono = apply_graph(
                self.raw, self.filter, self.root, self.source_sr,
                pick=None if key is None else key,
            )
        else:
            channels = self.channels
            if key is not None and 0 <= key < channels:
                mono = self.raw[:, key]
            elif channels == 1:
                mono = self.raw[:, 0]
            else:
                mono = self.raw.mean(axis=1)
        mono = self._resample(mono)
        self._selected_cache[key] = mono
        return mono

    def spatial_pair(self) -> tuple[np.ndarray, np.ndarray]:
        """Stereo L/R conditioned the spatial way: filter each side, then resample."""
        if self.channels < 2:
            raise ValueError(f"{self.fixture['name']}: spatial requires stereo")
        if self._spatial_cache is not None:
            return self._spatial_cache
        sides = []
        for channel in (0, 1):
            side = self.raw[:, channel]
            if self.filter:
                side = apply_graph(
                    side[:, None], self.filter, self.root, self.source_sr, pick=None
                )
            sides.append(self._resample(side))
        self._spatial_cache = (sides[0], sides[1])
        return self._spatial_cache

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

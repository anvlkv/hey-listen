"""Independent time-grid expectations and helpers for the M50.B tests.

Every expectation is derived from the fixture's manifest parameters and the product's
documented conventions (`times` in source seconds, frame support, `windowStart`), never
from engine formulas.
"""

from __future__ import annotations

import math

from generators.ref.timegrid import expected_window_start, hann_window, window_bounds
from harness.findings import known_finding

# Windows used by the time-grid tests (source seconds).
ALIGNED = {"start": 0.125, "end": 0.875}
UNALIGNED = {"start": 0.12345, "end": 0.87345}
MIDDLE = {"start": 0.25, "end": 0.75}
NEAR_START = {"start": 0.49, "end": 0.9}
NEAR_END = {"start": 0.1, "end": 0.51}
PAIR_A = {"start": 0.0, "end": 0.5}
PAIR_B = {"start": 0.5, "end": 1.0}
BURST_ALIGNED = {"start": 0.5, "end": 1.5}
BURST_UNALIGNED = {"start": 0.12345, "end": 1.87345}

# Predeclared tolerances.
TIME_ATOL = 1e-5  # seconds; f32 time axes are ~1e-7 s at 2 s
WINDOW_START_ATOL = 1e-6  # the stated first-sample rule (M50.A)
LOCALISATION_HOPS = 1.0


def check_or_xfail(failures: list[str], fixture: str, key: str) -> None:
    """Fail loudly on a discrepancy unless it is a recorded finding."""
    if not failures:
        return
    finding = known_finding(fixture, key)
    if finding:
        import pytest

        pytest.xfail(f"{finding}: {failures[0]}")
    raise AssertionError("time-grid mismatch:\n  " + "\n  ".join(failures[:40]))


def window_id(window: dict | None) -> str:
    if window is None:
        return "full"
    return f"{window.get('start', 0.0)}-{window.get('end')}"


def fixture_frames(fixture: dict) -> int:
    return int(round(fixture["sampleRate"] * fixture["duration"]))


def impulse_samples(fixture: dict, side: str = "left") -> list[int]:
    params = fixture["parameters"]
    if fixture["channels"] == 1:
        return [int(sample) for sample in params.get("samples", [])]
    key = "leftSamples" if side == "left" else "rightSamples"
    return [int(sample) for sample in params.get(key, [])]


def impulse_times(fixture: dict, side: str = "left") -> list[float]:
    return [sample / fixture["sampleRate"] for sample in impulse_samples(fixture, side)]


def burst_support(fixture: dict) -> tuple[float, float]:
    params = fixture["parameters"]
    return float(params["startSecs"]), float(params["endSecs"])


def window_start(fixture: dict, window: dict | None) -> float:
    sr = fixture["sampleRate"]
    return expected_window_start(sr, fixture_frames(fixture), window)


def window_bounds_samples(fixture: dict, window: dict | None) -> tuple[int, int]:
    return window_bounds(fixture["sampleRate"], fixture_frames(fixture), window)


def window_length(fixture: dict, window: dict | None) -> int:
    first, last = window_bounds_samples(fixture, window)
    return last - first


def stft_frame_count(n_samples: int, fft: int, hop: int) -> int:
    if n_samples < fft:
        return 1
    return (n_samples - fft) // hop + 1


def expected_frame_rms_times(
    n_samples: int, frame: int, hop: int, start: float, sr: int
) -> list[float]:
    """Frame-centre times of the documented frame support over the sliced window."""
    times: list[float] = []
    begin = 0
    while begin < n_samples:
        end = min(begin + frame, n_samples)
        times.append(start + (begin + (end - begin) / 2.0) / sr)
        if end >= n_samples:
            break
        begin += hop
    return times


def expected_stft_times(frames: int, hop: int, start: float, sr: int) -> list[float]:
    return [start + index * hop / sr for index in range(frames)]


def peak_index(values: list) -> tuple[int, float | None]:
    best = -1
    best_value: float | None = None
    for index, value in enumerate(values):
        if value is None:
            continue
        number = float(value)
        if best_value is None or number > best_value:
            best = index
            best_value = number
    return best, best_value


def frame_peak_indices(values: list, bins: int) -> list[float]:
    """Per-frame maximum magnitude for a frame-major `frames * bins` matrix."""
    peaks: list[float] = []
    for frame in range(len(values) // bins):
        row = values[frame * bins : (frame + 1) * bins]
        peaks.append(max(float(value) for value in row))
    return peaks


def hann_peak_frame(
    pulse_sample: int, first_sample: int, fft: int, hop: int, frames: int
) -> int | None:
    """The frame whose Hann window puts the largest weight on `pulse_sample`."""
    window = hann_window(fft)
    best: int | None = None
    best_weight = -1.0
    for index in range(frames):
        offset = pulse_sample - first_sample - index * hop
        if 0 <= offset < fft:
            weight = float(window[offset])
            if weight > best_weight:
                best_weight = weight
                best = index
    return best


def series_grid_failures(
    result: dict,
    *,
    expected_start: float,
    sr: int,
    centre_offset: float = 0.0,
    atol: float = TIME_ATOL,
) -> list[str]:
    times = result.get("times")
    if not isinstance(times, list) or not times:
        return [f"missing frame times (result={sorted(result)[:6]})"]
    hop = int(result.get("hopSize", 1))
    failures: list[str] = []
    want_first = expected_start + centre_offset
    if abs(float(times[0]) - want_first) > atol:
        failures.append(
            f"times[0] expected {want_first:.6f}, got {float(times[0]):.6f} (tolerance {atol:g} s)"
        )
    for index, time in enumerate(times):
        want = want_first + index * hop / sr
        if abs(float(time) - want) > atol:
            failures.append(
                f"times[{index}] expected {want:.6f}, got {float(time):.6f} "
                f"(tolerance {atol:g} s)"
            )
            break
    return failures


def window_start_failures(
    result: dict, *, expected_start: float, atol: float = WINDOW_START_ATOL, path: str = "windowStart"
) -> list[str]:
    if "windowStart" not in result:
        return []
    actual = float(result["windowStart"])
    if abs(actual - expected_start) > atol:
        return [
            f"{path} expected {expected_start:.9f}, got {actual:.9f} (tolerance {atol:g} s)"
        ]
    return []


def frame_rms_failures(
    result: dict,
    *,
    fixture: dict,
    window: dict | None,
    atol: float = TIME_ATOL,
) -> list[str]:
    sr = fixture["sampleRate"]
    n_samples = window_length(fixture, window)
    frame = int(result["frameSize"])
    hop = int(result["hopSize"])
    expected = expected_frame_rms_times(
        n_samples, frame, hop, window_start(fixture, window), sr
    )
    times = result.get("times", [])
    failures: list[str] = []
    if len(times) != len(expected):
        failures.append(
            f"frame count expected {len(expected)} for {n_samples} samples, got {len(times)}"
        )
        return failures
    if int(result.get("frames", len(times))) != len(times):
        failures.append(f"frames field {result.get('frames')} != times length {len(times)}")
    if len(result.get("values", [])) != len(times):
        failures.append(
            f"values length {len(result.get('values', []))} != times length {len(times)}"
        )
    for index, (actual, want) in enumerate(zip(times, expected)):
        if abs(float(actual) - want) > atol:
            failures.append(
                f"times[{index}] expected {want:.6f}, got {float(actual):.6f} "
                f"(tolerance {atol:g} s)"
            )
            break
    return failures


def array_close_failures(
    first: list,
    second: list,
    *,
    atol: float,
    rtol: float = 0.0,
    label: str = "values",
) -> list[str]:
    if len(first) != len(second):
        return [f"{label}: length {len(first)} != {len(second)}"]
    failures: list[str] = []
    for index, (a, b) in enumerate(zip(first, second)):
        if a is None or b is None:
            if a != b:
                failures.append(f"{label}[{index}]: {a!r} != {b!r}")
            continue
        if not math.isclose(float(a), float(b), rel_tol=rtol, abs_tol=atol):
            failures.append(
                f"{label}[{index}]: {float(a):.6g} != {float(b):.6g} "
                f"(tolerance atol={atol:g}, rtol={rtol:g})"
            )
        if len(failures) >= 5:
            break
    return failures


def events_within_window_failures(
    events: list,
    *,
    window_start_time: float,
    window_end_time: float,
    label: str,
) -> list[str]:
    failures: list[str] = []
    for index, event in enumerate(events):
        value = float(event)
        if value < window_start_time - 1e-5 or value > window_end_time + 1e-5:
            failures.append(
                f"{label}[{index}]={value:.6f} outside source window "
                f"[{window_start_time:.6f}, {window_end_time:.6f}]"
            )
    return failures

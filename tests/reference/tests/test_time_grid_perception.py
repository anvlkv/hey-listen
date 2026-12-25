"""Perception warm-up and burst time-alignment checks (M50.B)."""

from __future__ import annotations

import statistics

import pytest

from generators.manifest import params as make_params
from harness.timegrid import (
    BURST_ALIGNED,
    TIME_ATOL,
    burst_support,
    check_or_xfail,
    series_grid_failures,
    window_start,
    window_start_failures,
)

CALIBRATED = {"calibrationDbSpl": 94.0}


def _near(result: dict, time_secs: float, key: str = "values") -> float | None:
    times = result["times"]
    index = min(range(len(times)), key=lambda i: abs(times[i] - time_secs))
    return result[key][index]


@pytest.mark.parametrize(
    "fixture_name,tool",
    [
        ("pulse_am_70hz", "roughness"),
        ("pulse_am_4hz", "fluctuationStrength"),
        ("pulse_am_70hz", "fluctuationStrength"),
        ("pulse_am_4hz", "roughness"),
    ],
)
def test_modulation_values_are_concentrated_inside_the_burst(
    analyze, fixture_map, fixture_name, tool
):
    fixture = fixture_map[fixture_name]
    start, end = burst_support(fixture)
    result = analyze(fixture_name, tool, options=CALIBRATED)["result"]
    failures = series_grid_failures(
        result, expected_start=0.0, sr=fixture["sampleRate"]
    )
    failures += window_start_failures(result, expected_start=0.0)
    inside: list[float] = []
    outside: list[float] = []
    for time, value in zip(result["times"], result["values"]):
        if value is None:
            continue
        if start <= float(time) <= end:
            inside.append(float(value))
        else:
            outside.append(float(value))
    if not inside:
        failures.append("no measured frames inside the burst support")
    else:
        largest = max(inside)
        if largest <= 0.0:
            failures.append("burst frames carry no value")
        else:
            stray = [value for value in outside if value > 0.25 * largest]
            if stray:
                failures.append(
                    f"{len(stray)} frame(s) outside the burst [{start}, {end}] s "
                    f"exceed 25% of the in-burst level {largest:.4g} "
                    f"(largest outside {max(stray):.4g})"
                )
    check_or_xfail(failures, fixture_name, f"{tool}@burst")


@pytest.mark.parametrize(
    "fixture_name,tool",
    [("pulse_am_70hz", "roughness"), ("pulse_am_4hz", "fluctuationStrength")],
)
def test_perception_burst_window_does_not_change_the_settled_frame_values(
    analyze, fixture_map, fixture_name, tool
):
    fixture = fixture_map[fixture_name]
    start, end = burst_support(fixture)
    full = analyze(fixture_name, tool, options=CALIBRATED)["result"]
    shifted = analyze(
        fixture_name, tool, options=CALIBRATED, window=BURST_ALIGNED
    )["result"]
    failures = window_start_failures(
        shifted, expected_start=window_start(fixture, BURST_ALIGNED)
    )
    # The first 200 ms after the non-zero window opens must not read a different
    # settling position than the same absolute content in a zero-start window.
    for time in (start + 0.05, start + 0.1, start + 0.15, start + 0.2):
        first = _near(full, time)
        second = _near(shifted, time)
        if first is None and second is None:
            continue
        if first is None or second is None:
            failures.append(
                f"t={time:.2f}s: zero-start value {first!r} vs shifted {second!r}"
            )
            continue
        difference = abs(float(first) - float(second))
        allowed = 0.25 * max(abs(float(first)), abs(float(second))) + 0.05
        if difference > allowed:
            failures.append(
                f"t={time:.2f}s: zero-start {float(first):.4g} vs shifted "
                f"{float(second):.4g} (difference {difference:.4g}, "
                f"allowed {allowed:.4g})"
            )
    check_or_xfail(failures, fixture_name, f"{tool}@warm-up")


def _support_overlaps(time: float, frame_duration: float, start: float, end: float) -> bool:
    return time < end and time + frame_duration > start


def _support_inside(time: float, frame_duration: float, start: float, end: float) -> bool:
    return time >= start - TIME_ATOL and time + frame_duration <= end + TIME_ATOL


@pytest.mark.parametrize(
    "tool,key,floor",
    [
        ("loudness", "loudnessSone", 1e-3),
        ("sharpness", "values", 1e-3),
        ("tonality", "values", 0.5),
    ],
)
def test_perception_series_raise_values_in_frames_overlapping_the_burst(
    analyze, fixture_map, tool, key, floor
):
    fixture = fixture_map["pulse_am_4hz"]
    start, end = burst_support(fixture)
    sr = fixture["sampleRate"]
    params = make_params()
    fft = int(params["fftSize"])
    frame_duration = fft / sr
    result = analyze("pulse_am_4hz", tool, options=CALIBRATED)["result"]
    failures = series_grid_failures(result, expected_start=0.0, sr=sr)
    failures += window_start_failures(result, expected_start=0.0)
    inside_values: list[float] = []
    for time, value in zip(result["times"], result[key]):
        time = float(time)
        if _support_inside(time, frame_duration, start, end):
            if value is not None:
                inside_values.append(float(value))
        elif not _support_overlaps(time, frame_duration, start, end):
            if value is not None and abs(float(value)) > floor:
                failures.append(
                    f"t={time:.4f}s: frame outside burst has {tool}={value!r}, "
                    f"expected baseline <= {floor}"
                )
                break
    if not inside_values:
        failures.append("no measurable frame support lay inside the burst")
    elif statistics.median(inside_values) < floor:
        failures.append(
            f"median in-burst {tool} is {statistics.median(inside_values):.4g}, "
            f"expected >= {floor}"
        )
    check_or_xfail(failures, "pulse_am_4hz", f"{tool}@burst-support")


def test_masking_tone_burst_raises_the_carrier_bin(analyze, fixture_map):
    fixture = fixture_map["pulse_am_4hz"]
    silence_window = {"start": 0.0, "end": 0.4}
    burst_window = {"start": 0.5, "end": 1.5}
    silence = analyze(
        "pulse_am_4hz", "masking", options=CALIBRATED, window=silence_window
    )["result"]
    burst = analyze(
        "pulse_am_4hz", "masking", options=CALIBRATED, window=burst_window
    )["result"]
    failures = window_start_failures(
        silence, expected_start=window_start(fixture, silence_window)
    )
    failures += window_start_failures(
        burst, expected_start=window_start(fixture, burst_window)
    )
    if int(burst["frames"]) <= 0:
        failures.append("burst masking result has no STFT frames")
    peak_index = max(range(len(burst["freqs"])), key=lambda i: burst["spectrumDb"][i])
    peak_hz = float(burst["freqs"][peak_index])
    bin_hz = fixture["sampleRate"] / int(burst["fftSize"])
    if abs(peak_hz - 1000.0) > bin_hz * 1.5:
        failures.append(
            f"burst spectrum peak {peak_hz:.1f} Hz is not the 1000 Hz carrier "
            f"(bin width {bin_hz:.1f} Hz)"
        )
    carrier_bin = min(
        range(len(burst["freqs"])), key=lambda i: abs(burst["freqs"][i] - 1000.0)
    )
    if burst["spectrumDb"][carrier_bin] - silence["spectrumDb"][carrier_bin] < 30.0:
        failures.append(
            f"burst 1 kHz level {burst['spectrumDb'][carrier_bin]:.1f} dBFS is not "
            f"30 dB above the silence window {silence['spectrumDb'][carrier_bin]:.1f} dBFS"
        )
    check_or_xfail(failures, "pulse_am_4hz", "masking@burst")


def test_modulation_reports_the_burst_support_and_am_rate(analyze, fixture_map):
    fixture = fixture_map["pulse_am_4hz"]
    start, end = burst_support(fixture)
    result = analyze("pulse_am_4hz", "modulation")["result"]
    failures = window_start_failures(result, expected_start=0.0)
    run_start = result.get("fmRunStartSecs")
    run_end = result.get("fmRunEndSecs")
    if run_start is None or run_end is None:
        failures.append("no FM run support reported")
    else:
        # Pitch-frame resolution: the 40 ms frame plus a 5 ms hop.
        tolerance = 0.05
        if float(run_start) < start - tolerance or float(run_start) > start + tolerance:
            failures.append(
                f"fmRunStartSecs {float(run_start):.4f} is not at the burst start {start}"
            )
        if float(run_end) < end - tolerance or float(run_end) > end + tolerance:
            failures.append(
                f"fmRunEndSecs {float(run_end):.4f} is not at the burst end {end}"
            )
    depth = result.get("amDepth")
    if depth is None or abs(float(depth) - 1.0) > 0.15:
        failures.append(f"amDepth expected ~1.0 for a 100% burst, got {depth!r}")
    rates = [float(peak["rateHz"]) for peak in result.get("amPeaks", [])]
    if not any(abs(rate - 4.0) <= 2.0 for rate in rates):
        failures.append(f"amPeaks {rates} do not include the 4 Hz modulation rate")
    check_or_xfail(failures, "pulse_am_4hz", "modulation@burst")

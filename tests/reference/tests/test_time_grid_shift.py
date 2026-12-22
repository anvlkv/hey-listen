"""Shift invariance, hop/FFT invariance and cross-tool consistency (M50.B)."""

from __future__ import annotations

import pytest

from generators.manifest import params as make_params
from harness.compare import cross_match_failures
from harness.timegrid import (
    BURST_ALIGNED,
    NEAR_END,
    NEAR_START,
    PAIR_A,
    PAIR_B,
    TIME_ATOL,
    array_close_failures,
    check_or_xfail,
    events_within_window_failures,
    frame_peak_indices,
    frame_rms_failures,
    hann_peak_frame,
    impulse_samples,
    peak_index,
    series_grid_failures,
    stft_frame_count,
    window_bounds_samples,
    window_length,
    window_start,
    window_start_failures,
)

# tool -> (arrays compared, atol, rtol) for the pulse_pair shift-invariance check.
SHIFT_CASES = [
    ("frameRms", [("times",), ("values",)], 0.02, 0.0),
    ("spectralCentroid", [("times",), ("values",)], 0.5, 0.0),
    ("spectralFlux", [("times",), ("values",)], 1e-4, 2e-3),
    ("melSpectrogram", [("times",), ("values",)], 0.05, 0.0),
    ("chromagram", [("times",), ("values",)], 1e-4, 0.0),
    ("mfcc", [("times",), ("values",)], 0.1, 0.0),
]


@pytest.mark.parametrize("tool,paths,atol,rtol", SHIFT_CASES)
def test_window_shift_invariance_on_the_pulse_pair(
    analyze, fixture_map, tool, paths, atol, rtol
):
    fixture = fixture_map["pulse_pair_48000"]
    shift = 0.5
    first = analyze("pulse_pair_48000", tool, window=PAIR_A)["result"]
    second = analyze("pulse_pair_48000", tool, window=PAIR_B)["result"]
    failures: list[str] = []
    failures += window_start_failures(first, expected_start=0.0)
    failures += window_start_failures(second, expected_start=shift)
    if "times" in second and "times" in first:
        failures += cross_match_failures(
            second,
            first,
            path="times",
            rebase=shift,
            atol=TIME_ATOL,
            fixture="pulse_pair_48000",
            tool=f"{tool}@shift",
        )
    for (key,) in paths:
        if key == "times":
            continue
        failures += array_close_failures(
            second[key], first[key], atol=atol, rtol=rtol, label=f"{tool}.{key}"
        )
    fixture_window_start = window_start(fixture, PAIR_A)
    if fixture_window_start != 0.0:
        raise AssertionError("PAIR_A should start at zero")
    check_or_xfail(failures, "pulse_pair_48000", f"{tool}@shift")


def test_pulse_pair_spectrogram_shift_invariance(analyze):
    first = analyze("pulse_pair_48000", "spectrogram", window=PAIR_A)["result"]
    second = analyze("pulse_pair_48000", "spectrogram", window=PAIR_B)["result"]
    failures = array_close_failures(
        second["magDb"], first["magDb"], atol=0.05, rtol=0.0, label="spectrogram.magDb"
    )
    if second["frames"] != first["frames"] or second["hopSize"] != first["hopSize"]:
        failures.append("spectrogram frame grid changed between shifted windows")
    check_or_xfail(failures, "pulse_pair_48000", "spectrogram@shift")


@pytest.mark.parametrize("window", [NEAR_START, NEAR_END])
def test_pulse_near_a_window_edge_stays_localised(analyze, fixture_map, window):
    fixture = fixture_map["pulse_interior"]
    sr = fixture["sampleRate"]
    pulse_sample = impulse_samples(fixture)[0]
    pulse_time = pulse_sample / sr
    options = {"frameMs": 10.0, "hopMs": 10.0}
    failures = []
    result = analyze("pulse_interior", "frameRms", options=options, window=window)["result"]
    failures += frame_rms_failures(result, fixture=fixture, window=window)
    if int(result["frames"]) != len(result["times"]):
        failures.append("frameRms frame count mismatch")
    first, _ = window_bounds_samples(fixture, window)
    relative = pulse_sample - first
    hop = int(result["hopSize"])
    index = relative // hop
    if index >= len(result["times"]):
        failures.append("pulse frame index outside the window result")
    else:
        expected = window_start(fixture, window) + (
            index * hop + int(result["frameSize"]) / 2.0
        ) / sr
        if abs(float(result["times"][index]) - expected) > TIME_ATOL:
            failures.append(
                f"frameRms edge peak time expected {expected:.6f}, got "
                f"{float(result['times'][index]):.6f}"
            )
    spec = analyze("pulse_interior", "spectrogram", window=window)["result"]
    failures += window_start_failures(spec, expected_start=window_start(fixture, window))
    bins = int(spec["bins"])
    peak_flat, _ = peak_index(spec["magDb"])
    peak_frame = peak_flat // bins if bins else 0
    expected_frame = hann_peak_frame(
        pulse_sample, first, int(spec["fftSize"]), int(spec["hopSize"]), int(spec["frames"])
    )
    if expected_frame is not None and peak_frame != expected_frame:
        failures.append(
            f"spectrogram edge peak frame expected {expected_frame}, got {peak_frame}"
        )
    centroid = analyze("pulse_interior", "spectralCentroid", window=window)["result"]
    peak, _ = peak_index(centroid["values"])
    if peak >= 0:
        peak_time = float(centroid["times"][peak])
        fft = int(make_params()["fftSize"])
        if not (pulse_time - fft / sr - TIME_ATOL <= peak_time <= pulse_time + TIME_ATOL):
            failures.append(
                f"edge centroid peak time {peak_time:.6f} outside support of "
                f"impulse {pulse_time:.6f}"
            )
    check_or_xfail(failures, "pulse_interior", f"edge@{window['start']}")


def test_hop_and_fft_changes_keep_the_event_time_stable(analyze, fixture_map):
    fixture = fixture_map["pulse_offgrid"]
    sr = fixture["sampleRate"]
    pulse_sample = impulse_samples(fixture)[0]
    pulse_time = pulse_sample / sr
    failures: list[str] = []
    for fft_size in (1024, 2048, 4096):
        params = make_params(fftSize=fft_size, hop=0.25)
        result = analyze("pulse_offgrid", "spectrogram", params=params)["result"]
        failures += window_start_failures(result, expected_start=0.0)
        first, _ = window_bounds_samples(fixture, None)
        bins = int(result["bins"])
        peak_flat, _ = peak_index(result["magDb"])
        peak_frame = peak_flat // bins if bins else 0
        expected = hann_peak_frame(
            pulse_sample, first, int(result["fftSize"]), int(result["hopSize"]), int(result["frames"])
        )
        if expected is not None and peak_frame != expected:
            failures.append(
                f"fft={fft_size}: peak frame expected {expected}, got {peak_frame}"
            )
        peak_start = peak_frame * int(result["hopSize"]) / sr
        centre = peak_start + int(result["fftSize"]) / (2.0 * sr)
        if abs(centre - pulse_time) > int(result["hopSize"]) / sr + 1.0 / sr:
            failures.append(
                f"fft={fft_size}: support centre {centre:.6f} vs impulse {pulse_time:.6f}"
            )
        spectral = analyze(
            "pulse_offgrid", "spectralCentroid", params=params
        )["result"]
        failures += series_grid_failures(spectral, expected_start=0.0, sr=sr)
        failures += window_start_failures(spectral, expected_start=0.0)
        n_samples = window_length(fixture, None)
        expected_frames = stft_frame_count(n_samples, fft_size, int(spectral["hopSize"]))
        if int(spectral.get("frames", len(spectral["times"]))) != expected_frames:
            failures.append(
                f"fft={fft_size}: spectral frames expected {expected_frames}, "
                f"got {spectral.get('frames')}"
            )
    check_or_xfail(failures, "pulse_offgrid", "hop-fft@invariance")


def test_frame_rms_hop_changes_keep_the_pulse_in_its_support(analyze, fixture_map):
    fixture = fixture_map["pulse_offgrid"]
    sr = fixture["sampleRate"]
    pulse_sample = impulse_samples(fixture)[0]
    failures: list[str] = []
    for frame_ms, hop_ms in ((5.0, 5.0), (10.0, 10.0), (20.0, 20.0)):
        options = {"frameMs": frame_ms, "hopMs": hop_ms}
        result = analyze("pulse_offgrid", "frameRms", options=options)["result"]
        failures += frame_rms_failures(result, fixture=fixture, window=None)
        frame = int(result["frameSize"])
        hop = int(result["hopSize"])
        index = pulse_sample // hop
        expected = (index * hop + frame / 2.0) / sr
        peak, _ = peak_index(result["values"])
        if peak != index:
            failures.append(
                f"frame={frame_ms}ms: peak frame expected {index}, got {peak}"
            )
        elif abs(float(result["times"][peak]) - expected) > TIME_ATOL:
            failures.append(
                f"frame={frame_ms}ms: peak time expected {expected:.6f}, got "
                f"{float(result['times'][peak]):.6f}"
            )
    check_or_xfail(failures, "pulse_offgrid", "frameRms@hop-invariance")


def _effective_time(tool: str, result: dict, fixture: dict) -> tuple[float | None, float]:
    sr = fixture["sampleRate"]
    fft = int(make_params()["fftSize"])
    if tool == "frameRms":
        peak, _ = peak_index(result["values"])
        if peak < 0:
            return None, int(result["frameSize"]) / (2.0 * sr)
        return float(result["times"][peak]), int(result["frameSize"]) / (2.0 * sr)
    if tool == "spectrogram":
        bins = int(result["bins"])
        peak_flat, _ = peak_index(result["magDb"])
        frame = peak_flat // bins if bins else 0
        start_time = float(result["windowStart"]) + frame * int(result["hopSize"]) / sr
        return start_time + fft / (2.0 * sr), int(result["hopSize"]) / sr
    if tool in {"melSpectrogram", "mfcc", "chromagram", "spectralContrast"}:
        values = result["values"]
        bins = int(result["bins"])
        peaks = frame_peak_indices(values, bins)
        peak, _ = peak_index(peaks)
        if peak < 0:
            return None, fft / sr
        return float(result["times"][peak]) + fft / (2.0 * sr), fft / sr
    if tool in {"loudness", "sharpness"}:
        key = "loudnessSone" if tool == "loudness" else "values"
        peak, _ = peak_index(result[key])
        if peak < 0:
            return None, fft / sr
        return float(result["times"][peak]) + fft / (2.0 * sr), fft / sr
    peak, _ = peak_index(result["values"])
    if peak < 0:
        return None, fft / sr
    return float(result["times"][peak]) + fft / (2.0 * sr), fft / sr


@pytest.mark.parametrize(
    "tool",
    [
        "frameRms",
        "spectrogram",
        "spectralCentroid",
        "spectralFlux",
        "spectralRolloff",
        "spectralFlatness",
        "spectralBandwidth",
        "spectralEntropy",
        "spectralCrest",
        "melSpectrogram",
        "mfcc",
        "chromagram",
        "loudness",
        "sharpness",
    ],
)
def test_cross_tool_peak_time_agrees_with_the_pulse(analyze, fixture_map, tool):
    fixture = fixture_map["pulse_interior"]
    pulse_time = impulse_samples(fixture)[0] / fixture["sampleRate"]
    options = {}
    if tool in {"frameRms"}:
        options = {"frameMs": 10.0, "hopMs": 10.0}
    elif tool in {"loudness", "sharpness"}:
        options = {"calibrationDbSpl": 94.0}
    result = analyze("pulse_interior", tool, options=options)["result"]
    effective, resolution = _effective_time(tool, result, fixture)
    failures: list[str] = []
    if effective is None:
        failures.append(f"{tool}: no measurable frame peak")
    elif abs(effective - pulse_time) > resolution + TIME_ATOL:
        failures.append(
            f"{tool}: peak support centre {effective:.6f} differs from impulse "
            f"{pulse_time:.6f} by {effective - pulse_time:+.6f} s "
            f"(declared resolution {resolution:.6f} s)"
        )
    check_or_xfail(failures, "pulse_interior", f"{tool}@cross-tool")


@pytest.mark.parametrize("tool", ["onsets", "tempo", "downbeats"])
def test_rhythm_event_times_are_absolute_and_near_the_designed_pulses(
    analyze, fixture_map, tool
):
    fixture = fixture_map["pulse_pair_48000"]
    sr = fixture["sampleRate"]
    fft = int(make_params()["fftSize"])
    pulses = impulse_samples(fixture)
    result = analyze("pulse_pair_48000", tool)["result"]
    failures = series_grid_failures(result, expected_start=0.0, sr=sr)
    failures += window_start_failures(result, expected_start=0.0)
    failures += events_within_window_failures(
        result.get("times", []), window_start_time=0.0,
        window_end_time=fixture["duration"], label="times",
    )
    field = "onsetTimes" if tool == "onsets" else "beatTimes"
    events = result.get(field, [])
    failures += events_within_window_failures(
        events, window_start_time=0.0, window_end_time=fixture["duration"], label=field
    )
    resolution = fft / sr
    for event in events:
        nearest = min(abs(float(event) - sample / sr) for sample in pulses)
        if nearest > resolution:
            failures.append(
                f"{field} event {float(event):.6f} is {nearest:.6f} s from the "
                f"nearest pulse (tolerance {resolution:.6f} s)"
            )
    if tool == "downbeats":
        failures += events_within_window_failures(
            result.get("downbeatTimes", []), window_start_time=0.0,
            window_end_time=fixture["duration"], label="downbeatTimes",
        )
    check_or_xfail(failures, "pulse_pair_48000", f"{tool}@events")


@pytest.mark.parametrize("tool", ["pitchYin", "pitchPyin", "pitchAutocorr"])
def test_pitch_trackers_share_the_timestamp_convention(analyze, tool):
    window = BURST_ALIGNED
    reference = analyze("pulse_am_4hz", "pitchYin", window=window)["result"]
    result = analyze("pulse_am_4hz", tool, window=window)["result"]
    failures: list[str] = []
    failures += array_close_failures(
        result["times"],
        reference["times"],
        atol=TIME_ATOL,
        label=f"{tool}.times vs pitchYin.times",
    )
    if int(result["hopSize"]) != int(reference["hopSize"]):
        failures.append(f"{tool} hopSize differs from pitchYin")
    check_or_xfail(failures, "pulse_am_4hz", f"{tool}@pitch-times")

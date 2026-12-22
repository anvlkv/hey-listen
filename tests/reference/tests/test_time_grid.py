"""Known-pulse timestamp localisation and support semantics (M50.B)."""

from __future__ import annotations

import math

import pytest

from generators.manifest import params as make_params
from harness.timegrid import (
    MIDDLE,
    NEAR_END,
    NEAR_START,
    TIME_ATOL,
    UNALIGNED,
    check_or_xfail,
    expected_stft_times,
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

START_SERIES = [
    "spectralCentroid",
    "spectralFlux",
    "spectralRolloff",
    "spectralFlatness",
    "spectralBandwidth",
    "spectralEntropy",
    "spectralCrest",
]
MATRIX_TOOLS = [
    "melSpectrogram",
    "mfcc",
    "chromagram",
    "spectralContrast",
    "criticalBands",
    "specificLoudness",
]


def _result(analyze, fixture, tool, **kwargs) -> dict:
    return analyze(fixture, tool, **kwargs)["result"]


@pytest.mark.parametrize("tool", START_SERIES + MATRIX_TOOLS)
@pytest.mark.parametrize("window", [None, MIDDLE])
def test_frame_series_and_matrices_report_a_start_based_grid(
    analyze, fixture_map, tool, window
):
    result = _result(analyze, "pulse_interior", tool, window=window)
    fixture = fixture_map["pulse_interior"]
    expected_start = window_start(fixture, window)
    failures = series_grid_failures(
        result, expected_start=expected_start, sr=fixture["sampleRate"]
    )
    failures += window_start_failures(result, expected_start=expected_start)
    check_or_xfail(failures, "pulse_interior", f"{tool}@grid")


def test_frame_rms_times_are_frame_centres_of_the_documented_support(
    analyze, fixture_map
):
    fixture = fixture_map["pulse_interior"]
    pulse_sample = impulse_samples(fixture)[0]
    options = {"frameMs": 10.0, "hopMs": 10.0}
    for window in (None, MIDDLE, NEAR_START, NEAR_END):
        result = _result(
            analyze, "pulse_interior", "frameRms", options=options, window=window
        )
        failures = frame_rms_failures(result, fixture=fixture, window=window)
        failures += window_start_failures(
            result, expected_start=window_start(fixture, window)
        )
        # The frame support is [i*hop, i*hop + frame); the peak frame is the one
        # containing the impulse and its time is that support's centre.
        first, _ = window_bounds_samples(fixture, window)
        frame = int(result["frameSize"])
        hop = int(result["hopSize"])
        relative = pulse_sample - first
        index = relative // hop
        expected_time = window_start(fixture, window) + (
            index * hop + frame / 2.0
        ) / fixture["sampleRate"]
        peak, _ = peak_index(result["values"])
        if peak != index:
            failures.append(f"peak frame expected {index}, got {peak}")
        elif abs(float(result["times"][peak]) - expected_time) > TIME_ATOL:
            failures.append(
                f"peak time expected {expected_time:.6f}, got "
                f"{float(result['times'][peak]):.6f}"
            )
        check_or_xfail(failures, "pulse_interior", f"frameRms@{window}")


@pytest.mark.parametrize("fft_size", [2048, 1024, 4096])
def test_spectrogram_has_no_silent_time_rebase_and_peaks_at_the_impulse_support(
    analyze, fixture_map, fft_size
):
    fixture = fixture_map["pulse_interior"]
    pulse_sample = impulse_samples(fixture)[0]
    window = MIDDLE
    params = make_params(fftSize=fft_size, hop=0.25)
    result = _result(analyze, "pulse_interior", "spectrogram", params=params, window=window)
    failures = window_start_failures(result, expected_start=window_start(fixture, window))
    first, _ = window_bounds_samples(fixture, window)
    n_samples = window_length(fixture, window)
    fft = int(result["fftSize"])
    hop = int(result["hopSize"])
    frames = int(result["frames"])
    expected_frames = stft_frame_count(n_samples, fft, hop)
    if frames != expected_frames:
        failures.append(f"frames expected {expected_frames}, got {frames}")
    bins = int(result["bins"])
    peak_flat, _ = peak_index(result["magDb"])
    peak_frame = peak_flat // bins if bins else 0
    expected_frame = hann_peak_frame(pulse_sample, first, fft, hop, frames)
    if expected_frame is not None and peak_frame != expected_frame:
        failures.append(
            f"peak frame expected {expected_frame} (Hann peak), got {peak_frame}"
        )
    # The reported frame grid is start-based; the Hann peak frame's support centre
    # must sit on the impulse within one hop.
    peak_start = window_start(fixture, window) + peak_frame * hop / fixture["sampleRate"]
    support_centre = peak_start + fft / (2.0 * fixture["sampleRate"])
    pulse_time = pulse_sample / fixture["sampleRate"]
    if abs(support_centre - pulse_time) > hop / fixture["sampleRate"] + 1.0 / 48000:
        failures.append(
            f"support centre {support_centre:.6f} far from impulse {pulse_time:.6f} "
            f"(tolerance {hop / fixture['sampleRate']:.6f} s)"
        )
    check_or_xfail(failures, "pulse_interior", f"spectrogram@{fft_size}")


@pytest.mark.parametrize("tool", START_SERIES)
def test_spectral_series_peak_frame_support_contains_the_impulse(
    analyze, fixture_map, tool
):
    fixture = fixture_map["pulse_interior"]
    window = None
    result = _result(analyze, "pulse_interior", tool, window=window)
    params = make_params()
    fft = int(params["fftSize"])
    sr = fixture["sampleRate"]
    peak, _ = peak_index(result["values"])
    failures = series_grid_failures(result, expected_start=0.0, sr=sr)
    if peak >= 0:
        peak_time = float(result["times"][peak])
        pulse_time = impulse_samples(fixture)[0] / sr
        low = pulse_time - fft / sr - TIME_ATOL
        high = pulse_time + TIME_ATOL
        if not (low <= peak_time <= high):
            failures.append(
                f"peak time {peak_time:.6f} outside the impulse frame support "
                f"[{low:.6f}, {high:.6f}]"
            )
    check_or_xfail(failures, "pulse_interior", f"{tool}@support")


@pytest.mark.parametrize(
    "tool,fixture", [("frameRms", "pulse_interior"), ("spectralCentroid", "pulse_interior"),
                     ("melSpectrogram", "pulse_interior"), ("loudness", "pulse_am_4hz")]
)
def test_unaligned_window_start_uses_the_first_sample_rule(
    analyze, fixture_map, tool, fixture
):
    window = UNALIGNED
    options = {"calibrationDbSpl": 94.0} if tool == "loudness" else None
    result = _result(analyze, fixture, tool, window=window, options=options)
    expected_start = window_start(fixture_map[fixture], window)
    failures = window_start_failures(result, expected_start=expected_start)
    check_or_xfail(failures, fixture, f"{tool}@unaligned-window")


def test_window_boundary_is_half_open_at_the_end(analyze, fixture_map):
    fixture = fixture_map["pulse_interior"]
    # The impulse sits at sample 24000 = 0.5 s; the half-open window [0.25, 0.5)
    # excludes it (timestamps satisfy start <= n/sr < end).
    window = {"start": 0.25, "end": 0.5}
    result = _result(analyze, "pulse_interior", "levels", window=window)
    assert int(result["frames"]) == window_length(fixture, window)
    assert float(result["peak"]) <= 1e-6, (
        f"impulse at the exclusive end must be excluded, got peak {result['peak']}"
    )
    # Window 0 includes the boundary sample: pulse_at_zero is included.
    first = _result(analyze, "pulse_at_zero", "levels")
    assert float(first["peak"]) == pytest.approx(0.8, abs=1e-3)


def test_pulse_pre_window_is_excluded_by_the_independent_window_rule(
    analyze, fixture_map
):
    fixture = fixture_map["pulse_pre_window"]
    window = UNALIGNED
    result = _result(analyze, "pulse_pre_window", "levels", window=window)
    failures = []
    if float(result["peak"]) > 1e-6:
        failures.append(
            f"impulse at sample 5925 lies before ceil(0.12345*48000)=5926 so the "
            f"window must exclude it; peak={result['peak']}"
        )
    if int(result["frames"]) != window_length(fixture, window):
        failures.append(
            f"frames expected {window_length(fixture, window)}, got {result['frames']}"
        )
    check_or_xfail(failures, "pulse_pre_window", "levels_pre_window@rule")


def test_expected_stft_times_helper_is_start_based():
    times = expected_stft_times(3, 512, 0.5, 48000)
    assert times[0] == 0.5
    assert math.isclose(times[2], 0.5 + 2 * 512 / 48000)

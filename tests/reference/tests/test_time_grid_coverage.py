"""Every live analyzer has at least one known-pulse/burst time-grid case (M50.B)."""

from __future__ import annotations

import math

import pytest

from generators.manifest import params as make_params
from harness import cli as cli_driver
from harness.timegrid import (
    BURST_ALIGNED,
    MIDDLE,
    burst_support,
    check_or_xfail,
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

CALIBRATED = {"calibrationDbSpl": 94.0}


def _inventory() -> list[str]:
    return [item["id"] for item in cli_driver.list_analyzers(cli_driver.find_cli())]


def _check_grid(analyze, fixture_map, fixture_name, tool, window, options=None):
    fixture = fixture_map[fixture_name]
    result = analyze(fixture_name, tool, options=options, window=window)["result"]
    expected_start = window_start(fixture, window)
    failures = series_grid_failures(
        result, expected_start=expected_start, sr=fixture["sampleRate"]
    )
    failures += window_start_failures(result, expected_start=expected_start)
    check_or_xfail(failures, fixture_name, f"{tool}@coverage")
    return result


def _start_series(analyze, fixture_map, fixture_name, tool, window=None):
    _check_grid(analyze, fixture_map, fixture_name, tool, window)


def _matrix(analyze, fixture_map, tool):
    _check_grid(analyze, fixture_map, "pulse_am_4hz", tool, BURST_ALIGNED)


def _pitch(analyze, fixture_map, tool):
    fixture = fixture_map["pulse_am_4hz"]
    result = analyze("pulse_am_4hz", tool, window=BURST_ALIGNED)["result"]
    expected_start = window_start(fixture, BURST_ALIGNED)
    fft = int(make_params()["fftSize"])
    failures = series_grid_failures(
        result,
        expected_start=expected_start,
        sr=fixture["sampleRate"],
        centre_offset=fft / (2.0 * fixture["sampleRate"]),
    )
    failures += window_start_failures(result, expected_start=expected_start)
    check_or_xfail(failures, "pulse_am_4hz", f"{tool}@coverage")


def _spectral_series(analyze, fixture_map, tool):
    _check_grid(analyze, fixture_map, "pulse_interior", tool, MIDDLE)


def _frame_rms(analyze, fixture_map):
    fixture = fixture_map["pulse_interior"]
    options = {"frameMs": 10.0, "hopMs": 10.0}
    result = analyze(
        "pulse_interior", "frameRms", options=options, window=MIDDLE
    )["result"]
    failures = frame_rms_failures(result, fixture=fixture, window=MIDDLE)
    failures += window_start_failures(
        result, expected_start=window_start(fixture, MIDDLE)
    )
    check_or_xfail(failures, "pulse_interior", "frameRms@coverage")


def _spectrogram(analyze, fixture_map):
    fixture = fixture_map["pulse_interior"]
    window = MIDDLE
    result = analyze("pulse_interior", "spectrogram", window=window)["result"]
    failures = window_start_failures(
        result, expected_start=window_start(fixture, window)
    )
    first, _ = window_bounds_samples(fixture, window)
    fft = int(result["fftSize"])
    hop = int(result["hopSize"])
    frames = int(result["frames"])
    expected_frames = stft_frame_count(window_length(fixture, window), fft, hop)
    if frames != expected_frames:
        failures.append(f"frames expected {expected_frames}, got {frames}")
    pulse_sample = impulse_samples(fixture)[0]
    bins = int(result["bins"])
    peak_flat, _ = peak_index(result["magDb"])
    peak_frame = peak_flat // bins if bins else 0
    expected = hann_peak_frame(pulse_sample, first, fft, hop, frames)
    if expected is not None and peak_frame != expected:
        failures.append(f"peak frame expected {expected}, got {peak_frame}")
    check_or_xfail(failures, "pulse_interior", "spectrogram@coverage")


def _rhythm(analyze, fixture_map, tool):
    fixture = fixture_map["pulse_pair_48000"]
    result = analyze("pulse_pair_48000", tool)["result"]
    failures = series_grid_failures(
        result, expected_start=0.0, sr=fixture["sampleRate"]
    )
    failures += window_start_failures(result, expected_start=0.0)
    for field in ("times", "onsetTimes", "beatTimes", "downbeatTimes"):
        for event in result.get(field, []):
            value = float(event)
            if value < -1e-5 or value > fixture["duration"] + 1e-5:
                failures.append(f"{field} event {value:.6f} outside the source")
                break
    check_or_xfail(failures, "pulse_pair_48000", f"{tool}@coverage")


def _spatial(analyze, fixture_map):
    fixture = fixture_map["pulse_stereo"]
    window = MIDDLE
    result = analyze("pulse_stereo", "spatial", window=window)["result"]
    failures = series_grid_failures(
        result, expected_start=window_start(fixture, window), sr=fixture["sampleRate"]
    )
    failures += window_start_failures(
        result, expected_start=window_start(fixture, window)
    )
    pulse_time = impulse_samples(fixture)[0] / fixture["sampleRate"]
    frame = max(2, round(0.020 * fixture["sampleRate"]))
    supporting = []
    for time, value in zip(result["times"], result["values"]):
        start = float(time)
        if start - 1e-9 <= pulse_time < start + frame / fixture["sampleRate"] - 1e-12:
            supporting.append(value)
    if not supporting or all(value is None for value in supporting):
        failures.append("no correlation frame covers the stereo pulse support")
    check_or_xfail(failures, "pulse_stereo", "spatial@coverage")


def _masking(analyze, fixture_map):
    fixture = fixture_map["pulse_am_4hz"]
    window = BURST_ALIGNED
    result = analyze("pulse_am_4hz", "masking", window=window)["result"]
    failures = window_start_failures(
        result, expected_start=window_start(fixture, window)
    )
    if int(result.get("frames", 0)) <= 0:
        failures.append("masking returned no STFT frames")
    check_or_xfail(failures, "pulse_am_4hz", "masking@coverage")


def _levels(analyze, fixture_map):
    fixture = fixture_map["pulse_interior"]
    result = analyze("pulse_interior", "levels", window=MIDDLE)["result"]
    failures = []
    if int(result["frames"]) != window_length(fixture, MIDDLE):
        failures.append(f"frames expected {window_length(fixture, MIDDLE)}")
    if abs(float(result["peak"]) - 0.8) > 1e-3:
        failures.append(f"windowed pulse peak expected ~0.8, got {result['peak']}")
    empty = analyze("pulse_at_zero", "levels", window={
        "start": 0.125, "end": 0.875
    })["result"]
    if float(empty["peak"]) > 1e-6:
        failures.append("window excluding pulse_at_zero still reports a peak")
    check_or_xfail(failures, "pulse_interior", "levels@coverage")


def _waveform(analyze, fixture_map):
    fixture = fixture_map["pulse_interior"]
    result = analyze("pulse_interior", "waveform", window=MIDDLE)["result"]
    failures = window_start_failures(
        result, expected_start=window_start(fixture, MIDDLE)
    )
    if int(result["frames"]) != window_length(fixture, MIDDLE):
        failures.append(f"frames expected {window_length(fixture, MIDDLE)}")
    check_or_xfail(failures, "pulse_interior", "waveform@coverage")


def _spectrum(analyze, fixture_map):
    fixture = fixture_map["pulse_am_4hz"]
    window = BURST_ALIGNED
    result = analyze("pulse_am_4hz", "spectrum", window=window)["result"]
    failures = []
    if int(result["frames"]) <= 0:
        failures.append("spectrum returned no frames")
    peak_index_ = max(range(len(result["magDb"])), key=lambda i: result["magDb"][i])
    bin_hz = fixture["sampleRate"] / int(result["fftSize"])
    if abs(float(result["freqs"][peak_index_]) - 1000.0) > bin_hz * 1.5:
        failures.append(
            f"spectrum peak {result['freqs'][peak_index_]} Hz is not the 1000 Hz tone"
        )
    check_or_xfail(failures, "pulse_am_4hz", "spectrum@coverage")


def _raw_samples(analyze, fixture_map):
    fixture = fixture_map["pulse_interior"]
    target = 24000
    params = make_params(resampleTo=target)
    result = analyze(
        "pulse_interior", "rawSamples", params=params, window=MIDDLE
    )["result"]
    failures = series_grid_failures(
        result, expected_start=window_start(fixture, MIDDLE), sr=target
    )
    failures += window_start_failures(
        result, expected_start=window_start(fixture, MIDDLE)
    )
    if int(result["sampleRate"]) != target or int(result["hopSize"]) != 1:
        failures.append("rawSamples did not report the target rate at hop 1")
    check_or_xfail(failures, "pulse_interior", "rawSamples@coverage")


def _scalar_window(analyze, fixture_map, tool):
    fixture = fixture_map["pulse_am_4hz"]
    window = BURST_ALIGNED
    result = analyze("pulse_am_4hz", tool, window=window)["result"]
    failures = []
    key = "lufs" if tool == "loudnessIntegrated" else "lra"
    if not math.isfinite(float(result[key])):
        failures.append(f"{tool} returned a non-finite {key}")
    silence = analyze(
        "pulse_am_4hz", tool, window={"start": 0.0, "end": 0.4}
    )["result"]
    if tool == "loudnessIntegrated" and float(result["lufs"]) <= float(silence["lufs"]):
        failures.append("burst window is not louder than the silence window")
    check_or_xfail(failures, "pulse_am_4hz", f"{tool}@coverage")


def _modulation(analyze, fixture_map):
    fixture = fixture_map["pulse_am_4hz"]
    start, end = burst_support(fixture)
    result = analyze("pulse_am_4hz", "modulation")["result"]
    failures = window_start_failures(result, expected_start=0.0)
    run_start = result.get("fmRunStartSecs")
    run_end = result.get("fmRunEndSecs")
    if run_start is None or run_end is None:
        failures.append("modulation did not report an FM run support")
    else:
        if abs(float(run_start) - start) > 0.05 or abs(float(run_end) - end) > 0.05:
            failures.append(
                f"FM run [{float(run_start):.4f}, {float(run_end):.4f}] outside the "
                f"burst support [{start}, {end}]"
            )
    rates = [float(peak["rateHz"]) for peak in result.get("amPeaks", [])]
    if not any(abs(rate - 4.0) <= 2.0 for rate in rates):
        failures.append(f"amPeaks {rates} miss the 4 Hz modulation rate")
    check_or_xfail(failures, "pulse_am_4hz", "modulation@coverage")


def _notes(analyze, fixture_map):
    fixture = fixture_map["pulse_am_4hz"]
    start, end = burst_support(fixture)
    result = analyze("pulse_am_4hz", "noteMetrics")["result"]
    failures = window_start_failures(result, expected_start=0.0)
    if int(result["noteCount"]) < 1:
        failures.append("noteMetrics found no note in the burst")
    else:
        note = result["notes"][0]
        if abs(float(note["startSecs"]) - start) > 0.02:
            failures.append(
                f"first note starts {note['startSecs']:.4f}, expected {start} +/- 0.02"
            )
        if abs(float(note["endSecs"]) - end) > 0.02:
            failures.append(
                f"first note ends {note['endSecs']:.4f}, expected {end} +/- 0.02"
            )
    check_or_xfail(failures, "pulse_am_4hz", "noteMetrics@coverage")


def _loudness(analyze, fixture_map):
    _check_grid(
        analyze, fixture_map, "pulse_am_4hz", "loudness", BURST_ALIGNED, CALIBRATED
    )


def _tonality(analyze, fixture_map):
    fixture = fixture_map["pulse_am_4hz"]
    result = _check_grid(
        analyze, fixture_map, "pulse_am_4hz", "tonality", BURST_ALIGNED, CALIBRATED
    )
    present = [float(v) for v in result["values"] if v is not None]
    failures = []
    if not present or max(present) < 0.5:
        failures.append("tonality did not read tonal > 0.5 inside the tone burst")
    check_or_xfail(failures, "pulse_am_4hz", "tonality@coverage")


def _calibrated(analyze, fixture_map, tool, fixture_name):
    _check_grid(analyze, fixture_map, fixture_name, tool, BURST_ALIGNED, CALIBRATED)


HANDLERS = {
    "waveform": _waveform,
    "levels": _levels,
    "frameRms": _frame_rms,
    "rawSamples": _raw_samples,
    "spectrum": _spectrum,
    "spectrogram": _spectrogram,
    "melSpectrogram": lambda a, f: _matrix(a, f, "melSpectrogram"),
    "mfcc": lambda a, f: _matrix(a, f, "mfcc"),
    "chromagram": lambda a, f: _matrix(a, f, "chromagram"),
    "spectralContrast": lambda a, f: _matrix(a, f, "spectralContrast"),
    "spectralCentroid": lambda a, f: _spectral_series(a, f, "spectralCentroid"),
    "spectralFlux": lambda a, f: _spectral_series(a, f, "spectralFlux"),
    "spectralRolloff": lambda a, f: _spectral_series(a, f, "spectralRolloff"),
    "spectralFlatness": lambda a, f: _spectral_series(a, f, "spectralFlatness"),
    "spectralBandwidth": lambda a, f: _spectral_series(a, f, "spectralBandwidth"),
    "spectralEntropy": lambda a, f: _spectral_series(a, f, "spectralEntropy"),
    "spectralCrest": lambda a, f: _spectral_series(a, f, "spectralCrest"),
    "harmonicRatio": lambda a, f: _start_series(a, f, "pulse_interior", "harmonicRatio", MIDDLE),
    "zeroCrossingRate": lambda a, f: _start_series(a, f, "pulse_interior", "zeroCrossingRate", MIDDLE),
    "modulation": _modulation,
    "pitchPyin": lambda a, f: _pitch(a, f, "pitchPyin"),
    "pitchYin": lambda a, f: _pitch(a, f, "pitchYin"),
    "pitchAutocorr": lambda a, f: _pitch(a, f, "pitchAutocorr"),
    "noteMetrics": _notes,
    "tempo": lambda a, f: _rhythm(a, f, "tempo"),
    "onsets": lambda a, f: _rhythm(a, f, "onsets"),
    "downbeats": lambda a, f: _rhythm(a, f, "downbeats"),
    "loudnessIntegrated": lambda a, f: _scalar_window(a, f, "loudnessIntegrated"),
    "loudnessMomentary": lambda a, f: _start_series(
        a, f, "pulse_am_4hz", "loudnessMomentary", BURST_ALIGNED
    ),
    "loudnessRange": lambda a, f: _scalar_window(a, f, "loudnessRange"),
    "criticalBands": lambda a, f: _matrix(a, f, "criticalBands"),
    "loudness": _loudness,
    "specificLoudness": lambda a, f: _matrix(a, f, "specificLoudness"),
    "sharpness": lambda a, f: _calibrated(a, f, "sharpness", "pulse_am_4hz"),
    "roughness": lambda a, f: _calibrated(a, f, "roughness", "pulse_am_70hz"),
    "fluctuationStrength": lambda a, f: _calibrated(
        a, f, "fluctuationStrength", "pulse_am_4hz"
    ),
    "masking": _masking,
    "tonality": _tonality,
    "spatial": _spatial,
}


def test_every_analyzer_has_a_time_grid_handler():
    inventory = _inventory()
    assert set(HANDLERS) == set(inventory), (
        f"time-grid handlers differ from the live inventory: "
        f"missing {sorted(set(inventory) - set(HANDLERS))}, "
        f"extra {sorted(set(HANDLERS) - set(inventory))}"
    )


@pytest.mark.parametrize("tool", sorted(HANDLERS))
def test_known_pulse_or_burst_time_grid_case(tool: str, analyze, fixture_map):
    HANDLERS[tool](analyze, fixture_map)

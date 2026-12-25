"""Resampling time preservation and reference comparison (M50.B)."""

from __future__ import annotations

import math

import numpy as np
import pytest
import soundfile as sf

from generators.manifest import params as make_params
from generators.ref.timegrid import resample_reference
from harness.timegrid import (
    ALIGNED,
    MIDDLE,
    UNALIGNED,
    burst_support,
    check_or_xfail,
    impulse_samples,
    series_grid_failures,
    window_bounds_samples,
    window_id,
    window_length,
    window_start,
    window_start_failures,
)

RATES = [24000, 44100, 22050]


def _raw(analyze, fixture_name, target, window):
    params = make_params(resampleTo=target)
    return analyze(fixture_name, "rawSamples", params=params, window=window)["result"]


def _centroid_time(result: dict) -> float:
    values = np.array([float(v) for v in result["values"]], dtype=np.float64)
    times = np.array([float(t) for t in result["times"]], dtype=np.float64)
    weights = values * values
    total = float(weights.sum())
    if total <= 0.0:
        raise AssertionError("resampled pulse has no energy")
    return float((times * weights).sum() / total)


def _source(fixture: dict, reference_root) -> np.ndarray:
    data, _ = sf.read(
        str(reference_root / fixture["file"]), dtype="float64", always_2d=True
    )
    return data[:, 0]


def _reference_slice(fixture: dict, reference_root, window) -> np.ndarray:
    source = _source(fixture, reference_root)
    first, last = window_bounds_samples(fixture, window)
    return source[first:last]


@pytest.mark.parametrize("target", RATES)
def test_raw_samples_grid_at_the_target_rate(analyze, fixture_map, target):
    fixture = fixture_map["pulse_interior"]
    result = _raw(analyze, "pulse_interior", target, MIDDLE)
    failures = []
    if int(result["sampleRate"]) != target:
        failures.append(f"sampleRate expected {target}, got {result['sampleRate']}")
    if int(result["hopSize"]) != 1:
        failures.append(f"hopSize expected 1, got {result['hopSize']}")
    expected_start = window_start(fixture, MIDDLE)
    failures += series_grid_failures(result, expected_start=expected_start, sr=target)
    failures += window_start_failures(result, expected_start=expected_start)
    expected_frames = window_length(fixture, MIDDLE)
    expected_frames = math.ceil(expected_frames * target / fixture["sampleRate"])
    if int(result["frames"]) != expected_frames:
        failures.append(
            f"frames expected {expected_frames}, got {result['frames']}"
        )
    check_or_xfail(failures, "pulse_interior", f"rawSamples@{target}@grid")


@pytest.mark.parametrize("target", RATES)
@pytest.mark.parametrize("window", [None, ALIGNED, MIDDLE, UNALIGNED])
def test_pulse_time_is_independent_of_window_start_and_rate(
    analyze, fixture_map, reference_root, target, window
):
    fixture = fixture_map["pulse_interior"]
    pulse_time = impulse_samples(fixture)[0] / fixture["sampleRate"]
    result = _raw(analyze, "pulse_interior", target, window)
    got = _centroid_time(result)
    reference = resample_reference(
        _reference_slice(fixture, reference_root, window),
        fixture["sampleRate"],
        target,
    )
    reference_times = window_start(fixture, window) + np.arange(len(reference)) / target
    weights = reference * reference
    reference_centroid = float(
        (reference_times * weights).sum() / weights.sum()
    )
    tolerance = 1.0 / fixture["sampleRate"] + 1e-6
    failures: list[str] = []
    if abs(got - pulse_time) > tolerance:
        failures.append(
            f"resampled pulse {got:.7f} s differs from source {pulse_time:.7f} s "
            f"(tolerance {tolerance:.7f} s)"
        )
    if abs(got - reference_centroid) > tolerance:
        failures.append(
            f"resampled pulse {got:.7f} s differs from scipy reference "
            f"{reference_centroid:.7f} s (tolerance {tolerance:.7f} s)"
        )
    check_or_xfail(failures, "pulse_interior", f"rawSamples@{target}@{window_id(window)}")


@pytest.mark.parametrize("target", RATES)
@pytest.mark.parametrize("window", [None, ALIGNED, MIDDLE, UNALIGNED])
def test_resampled_length_matches_the_declared_reference(
    analyze, fixture_map, reference_root, target, window
):
    fixture = fixture_map["pulse_interior"]
    result = _raw(analyze, "pulse_interior", target, window)
    reference = resample_reference(
        _reference_slice(fixture, reference_root, window),
        fixture["sampleRate"],
        target,
    )
    failures = []
    if len(result["values"]) != len(reference):
        failures.append(
            f"length expected {len(reference)} (scipy.resample_poly of the src window), "
            f"got {len(result['values'])}"
        )
    check_or_xfail(
        failures, "pulse_interior", f"rawSamples@{target}@{window_id(window)}@length"
    )


@pytest.mark.parametrize("target", RATES)
def test_passband_amplitude_matches_the_declared_reference(
    analyze, fixture_map, reference_root, target
):
    fixture = fixture_map["pulse_am_4hz"]
    start, end = burst_support(fixture)
    result = _raw(analyze, "pulse_am_4hz", target, None)
    reference = resample_reference(
        _source(fixture, reference_root), fixture["sampleRate"], target
    )
    first = int((start + 0.1) * target)
    last = int((end - 0.1) * target)
    engine = np.array([float(v) for v in result["values"]])
    failures = []
    if len(engine) != len(reference):
        failures.append(f"length expected {len(reference)}, got {len(engine)}")
    else:
        engine_rms = float(np.sqrt(np.mean(engine[first:last] ** 2)))
        reference_rms = float(np.sqrt(np.mean(reference[first:last] ** 2)))
        relative = abs(engine_rms - reference_rms) / max(reference_rms, 1e-12)
        if relative > 0.05:
            failures.append(
                f"1 kHz burst RMS {engine_rms:.6f} vs scipy reference "
                f"{reference_rms:.6f} (relative difference {relative:.3%}, allowed 5%)"
            )
    check_or_xfail(failures, "pulse_am_4hz", f"rawSamples@{target}@passband")


@pytest.mark.parametrize("target", RATES)
def test_out_of_band_impulse_energy_is_rejected_like_the_declared_reference(
    analyze, fixture_map, reference_root, target
):
    fixture = fixture_map["pulse_interior"]
    amplitude = float(fixture["parameters"]["amplitude"])
    result = _raw(analyze, "pulse_interior", target, None)
    reference = resample_reference(
        _source(fixture, reference_root), fixture["sampleRate"], target
    )
    engine = np.array([float(v) for v in result["values"]])
    engine_peak = float(np.max(np.abs(engine)))
    reference_peak = float(np.max(np.abs(reference)))
    failures = []
    relative = abs(engine_peak - reference_peak) / max(reference_peak, 1e-12)
    if relative > 0.15:
        failures.append(
            f"resampled impulse peak {engine_peak:.4f} vs band-limited scipy "
            f"reference {reference_peak:.4f} (relative difference {relative:.2%}, "
            f"allowed 15%)"
        )
    if engine_peak >= amplitude:
        failures.append(
            f"out-of-band impulse energy was not attenuated: peak {engine_peak:.4f} "
            f">= source amplitude {amplitude:.4f}"
        )
    check_or_xfail(failures, "pulse_interior", f"rawSamples@{target}@out-of-band")

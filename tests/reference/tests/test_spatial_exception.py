"""Spatial exception: pre-channel-selection L/R, conditioning parity, windows (M50.C)."""

from __future__ import annotations

import math
import subprocess

from generators.manifest import params as make_params
from generators.ref import build_checks
from generators.spec import (
    FILTER_GAIN_HALF,
    FILTER_LOWPOLE_1K,
    FILTER_LOWPOLE_LEFT,
)
from harness import cli as cli_driver
from harness.compare import evaluate_checks
from harness.timegrid import (
    check_or_xfail,
    series_grid_failures,
    window_bounds_samples,
    window_start,
    window_start_failures,
)

MIDDLE = {"start": 0.25, "end": 0.75}
DB_FLOOR = -120.0


def _reference_failures(fixture, reference_root, tool, envelope, params, options=None):
    entry = {"id": tool, "tool": tool, "params": params, "options": options or {}}
    checks = build_checks(fixture, entry, reference_root)
    return evaluate_checks(
        checks,
        envelope,
        fixture=fixture["name"],
        tool=tool,
        sample_rate=fixture["sampleRate"],
    )


def _arrays_close(first, second, atol: float, label: str) -> list[str]:
    if len(first) != len(second):
        return [f"{label} length {len(first)} != {len(second)}"]
    for index, (a, b) in enumerate(zip(first, second)):
        if a is None or b is None:
            if a != b:
                return [f"{label}[{index}] {a!r} != {b!r}"]
        elif abs(float(a) - float(b)) > atol:
            return [
                f"{label}[{index}] {float(a):.6g} != {float(b):.6g} "
                f"(atol {atol:g})"
            ]
    return []


def test_spatial_reads_stereo_before_channel_selection(
    analyze, fixture_map, reference_root
):
    fixture = fixture_map["stereo_tones"]
    baseline = analyze(
        "stereo_tones", "spatial", params=make_params(channel=None)
    )["result"]
    failures: list[str] = []
    for channel in (0, 1, 2, 9):
        params = make_params(channel=channel)
        envelope = analyze("stereo_tones", "spatial", params=params)
        result = envelope["result"]
        for key in ("midDb", "sideDb", "minValue", "maxValue", "hopSize", "sampleRate"):
            if abs(float(result[key]) - float(baseline[key])) > 1e-4:
                failures.append(
                    f"spatial changed {key} with channel={channel}: "
                    f"{result[key]} vs {baseline[key]} (the documented exception)"
                )
        failures += _arrays_close(
            result["values"], baseline["values"], 1e-5, f"values@channel={channel}"
        )
        failures += _arrays_close(
            result["times"], baseline["times"], 1e-6, f"times@channel={channel}"
        )
        failures += _reference_failures(
            fixture, reference_root, "spatial", envelope, params
        )
    check_or_xfail(failures, "stereo_tones", "spatial@channel-exception")


def test_spatial_exact_references_and_analytic_separation(
    analyze, fixture_map, reference_root
):
    fixtures = [
        "stereo_in_phase",
        "stereo_out_of_phase",
        "stereo_unequal",
        "stereo_antiphase",
        "pulse_stereo",
        "pulse_stereo_shifted",
        "pulse_stereo_left",
        "pulse_stereo_unequal",
        "pulse_stereo_antiphase",
    ]
    for name in fixtures:
        fixture = fixture_map[name]
        envelope = analyze(name, "spatial", params=make_params())
        failures = _reference_failures(
            fixture, reference_root, "spatial", envelope, make_params()
        )
        check_or_xfail(failures, name, "spatial@exact")


def test_spatial_endpoints_and_mid_side_levels(analyze, fixture_map):
    in_phase = analyze("stereo_in_phase", "spatial")["result"]
    antiphase = analyze("stereo_antiphase", "spatial")["result"]
    unequal = analyze("stereo_unequal", "spatial")["result"]
    left_pulse = analyze("pulse_stereo_left", "spatial")["result"]
    unequal_pulse = analyze("pulse_stereo_unequal", "spatial")["result"]
    tone_left = analyze(
        "stereo_unequal", "levels", params=make_params(channel=0)
    )["result"]
    failures: list[str] = []
    if float(in_phase["minValue"]) <= 0.99:
        failures.append(f"in-phase min correlation {in_phase['minValue']} <= 0.99")
    if abs(float(in_phase["sideDb"]) - DB_FLOOR) > 0.01:
        failures.append(f"in-phase sideDb {in_phase['sideDb']} is not the floor")
    if abs(float(in_phase["midDb"]) - float(tone_left["rmsDb"])) > 0.05:
        failures.append(
            f"in-phase midDb {in_phase['midDb']} != channel RMS {tone_left['rmsDb']}"
        )
    if float(antiphase["maxValue"]) >= -0.99:
        failures.append(f"antiphase max correlation {antiphase['maxValue']} >= -0.99")
    # 16-bit PCM quantises the two channels independently (±0.5 LSB), so an exactly
    # opposing sine pair cancels only down to the 16-bit quantization floor (~-96 dBFS),
    # not the engine's -120 dBFS floor.
    if float(antiphase["midDb"]) > -90.0:
        failures.append(
            f"antiphase midDb {antiphase['midDb']} is above the 16-bit quantization floor"
        )
    if abs(float(antiphase["sideDb"]) - float(tone_left["rmsDb"])) > 0.05:
        failures.append(
            f"antiphase sideDb {antiphase['sideDb']} != channel RMS {tone_left['rmsDb']}"
        )
    expected_split = 20.0 * math.log10(3.0)
    for name, result, ratio_db in (
        ("stereo_unequal", unequal, expected_split),
        ("pulse_stereo_unequal", unequal_pulse, expected_split),
    ):
        split = float(result["midDb"]) - float(result["sideDb"])
        if abs(split - ratio_db) > 0.1:
            failures.append(
                f"{name} mid-side split expected {ratio_db:.4f} dB, got {split:.4f} dB"
            )
        if float(result["minValue"]) <= 0.99:
            failures.append(f"{name} min correlation {result['minValue']} <= 0.99")
    for value in left_pulse["values"]:
        if value is not None and abs(float(value)) > 1e-4:
            failures.append(
                f"one-sided pulse correlation expected 0, got {value} (one silent channel)"
            )
            break
    if abs(float(left_pulse["midDb"]) - float(left_pulse["sideDb"])) > 0.02:
        failures.append(
            f"one-sided pulse mid {left_pulse['midDb']} != side {left_pulse['sideDb']}"
        )
    check_or_xfail(failures, "stereo_unequal", "spatial@analytic")


def test_spatial_dual_mono_conditioning_matches_the_normal_path(
    analyze, fixture_map
):
    fixtures = ["stereo_in_phase", "pulse_stereo"]
    combos = [
        (window, filt, resample)
        for window in (None, MIDDLE)
        for filt in (None, FILTER_GAIN_HALF, FILTER_LOWPOLE_1K)
        for resample in (None, 24000)
    ]
    for name in fixtures:
        fixture = fixture_map[name]
        failures: list[str] = []
        for window, filt, resample in combos:
            params = make_params(resampleTo=resample)
            spatial = analyze(
                name, "spatial", params=params, window=window, filter=filt
            )["result"]
            levels = analyze(
                name, "levels", params=params, window=window, filter=filt
            )["result"]
            label = f"{name}@window={window},filter={filt},resample={resample}"
            expected_rate = int(resample) if resample else fixture["sampleRate"]
            if int(spatial["sampleRate"]) != expected_rate:
                failures.append(f"{label}: sampleRate {spatial['sampleRate']} != {expected_rate}")
            if abs(float(spatial["midDb"]) - float(levels["rmsDb"])) > 0.05:
                failures.append(
                    f"{label}: spatial midDb {spatial['midDb']} != levels rmsDb "
                    f"{levels['rmsDb']} (tolerance 0.05 dB)"
                )
            if float(spatial["sideDb"]) > DB_FLOOR + 0.01:
                failures.append(
                    f"{label}: dual-mono sideDb {spatial['sideDb']} is not the floor"
                )
            expected_start = window_start(fixture, window)
            failures += window_start_failures(
                spatial, expected_start=expected_start
            )
            failures += series_grid_failures(
                spatial, expected_start=expected_start, sr=expected_rate
            )
            if name == "stereo_in_phase" and float(spatial["minValue"]) <= 0.99:
                failures.append(
                    f"{label}: dual-mono min correlation {spatial['minValue']} <= 0.99"
                )
            if name == "pulse_stereo" and float(spatial["maxValue"]) <= 0.99:
                failures.append(
                    f"{label}: dual-mono pulse max correlation {spatial['maxValue']} <= 0.99"
                )
        check_or_xfail(failures, name, "spatial@dual-mono-parity")


def test_filtered_resampled_spatial_at_zero_and_nonzero_windows(analyze, fixture_map):
    fixture = fixture_map["pulse_stereo_antiphase"]
    for window in (None, MIDDLE):
        for filt in (None, FILTER_LOWPOLE_1K):
            for resample in (None, 24000):
                params = make_params(resampleTo=resample)
                spatial = analyze(
                    "pulse_stereo_antiphase",
                    "spatial",
                    params=params,
                    window=window,
                    filter=filt,
                )["result"]
                levels_filter = (
                    FILTER_LOWPOLE_LEFT if filt == FILTER_LOWPOLE_1K else None
                )
                levels = analyze(
                    "pulse_stereo_antiphase",
                    "levels",
                    params=make_params(channel=0, resampleTo=resample),
                    window=window,
                    filter=levels_filter,
                )["result"]
                rate = int(resample) if resample else fixture["sampleRate"]
                expected_start = window_start(fixture, window)
                failures = window_start_failures(
                    spatial, expected_start=expected_start
                )
                failures += series_grid_failures(
                    spatial, expected_start=expected_start, sr=rate
                )
                if int(spatial["hopSize"]) != max(1, round(0.010 * rate)):
                    failures.append(
                        f"hopSize expected {round(0.010 * rate)}, got {spatial['hopSize']}"
                    )
                if float(spatial["maxValue"]) >= -0.99:
                    failures.append(
                        f"antiphase max correlation {spatial['maxValue']} >= -0.99"
                    )
                if abs(float(spatial["midDb"]) - DB_FLOOR) > 0.05:
                    failures.append(
                        f"antiphase midDb {spatial['midDb']} is not the floor"
                    )
                if abs(float(spatial["sideDb"]) - float(levels["rmsDb"])) > 0.05:
                    failures.append(
                        f"antiphase sideDb {spatial['sideDb']} != conditioned channel "
                        f"RMS {levels['rmsDb']} (tolerance 0.05 dB)"
                    )
                check_or_xfail(
                    failures,
                    "pulse_stereo_antiphase",
                    f"spatial@window={window},filter={filt},resample={resample}",
                )


def test_spatial_frame_times_are_absolute_and_follow_the_lr_delay(
    analyze, fixture_map
):
    fixture = fixture_map["pulse_stereo_shifted"]
    sr = fixture["sampleRate"]
    left_sample = int(fixture["parameters"]["leftSamples"][0])
    right_sample = int(fixture["parameters"]["rightSamples"][0])
    delay_samples = right_sample - left_sample
    for window in (None, MIDDLE):
        result = analyze(
            "pulse_stereo_shifted",
            "spatial",
            params=make_params(),
            window=window,
        )["result"]
        expected_start = window_start(fixture, window)
        failures = window_start_failures(result, expected_start=expected_start)
        failures += series_grid_failures(
            result, expected_start=expected_start, sr=sr
        )
        hop = int(result["hopSize"])
        frame = round(0.020 * sr)
        first, _ = window_bounds_samples(fixture, window)
        left_index = (left_sample - first) // hop
        right_index = (right_sample - first) // hop
        if (right_index - left_index) * hop != delay_samples:
            failures.append(
                f"frame index difference missing the known L/R delay "
                f"({delay_samples} samples): indices {left_index}, {right_index}, hop {hop}"
            )
        for index, sample in ((left_index, left_sample), (right_index, right_sample)):
            t = float(result["times"][index])
            if not (t <= sample / sr < t + frame / sr):
                failures.append(
                    f"frame {index} support [{t:.6f}, {t + frame / sr:.6f}) "
                    f"does not contain pulse at {sample / sr:.6f} s"
                )
            value = result["values"][index]
            if value is not None and abs(float(value)) > 1e-4:
                failures.append(
                    f"frame {index} contains one delayed pulse but correlation is {value}"
                )
        check_or_xfail(
            failures, "pulse_stereo_shifted", f"spatial@delay-{window is None}"
        )


def test_spatial_rejects_mono_in_the_cli_path(fixture_map, reference_root):
    cli = cli_driver.find_cli()
    for name in ("sine_440", "pulse_interior"):
        wav = reference_root / fixture_map[name]["file"]
        proc = subprocess.run(
            [str(cli), "analyze", str(wav), "-t", "spatial", "--full"],
            capture_output=True,
            text=True,
            check=False,
        )
        combined = (proc.stdout + proc.stderr).lower()
        failures = []
        if proc.returncode == 0:
            failures.append("spatial on a mono fixture exited successfully")
        if "stereo" not in combined:
            failures.append(
                f"error message does not explain the stereo requirement: {proc.stdout!r}"
            )
        if '"result"' in proc.stdout:
            failures.append("spatial returned a result object for a mono source")
        check_or_xfail(failures, name, "spatial@mono-rejection")

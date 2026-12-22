"""Filter conditioning: gain, one-pole low-pass, order and time preservation (M50.C)."""

from __future__ import annotations

import math
from pathlib import Path

import numpy as np
import pytest

from generators.manifest import params as make_params
from generators.ref.common import Context
from generators.ref.conditioning import (
    apply_graph,
    one_pole_lowpass,
    one_pole_magnitude,
    parse_graph,
)
from generators.ref.timegrid import resample_reference
from generators.spec import FILTER_GAIN_HALF, FILTER_LOWPOLE_1K, FILTER_STEREO_SPLIT
from harness.timegrid import check_or_xfail, window_bounds_samples, window_length

CUTOFF_HZ = 1000.0
SAMPLE_RATE = 48000
AMPLITUDE = 0.8


def _relative_rms(actual: np.ndarray, expected: np.ndarray) -> float:
    n = min(len(actual), len(expected))
    diff = actual[:n] - expected[:n]
    denom = float(np.sqrt(np.mean(expected[:n] ** 2)))
    return float(np.sqrt(np.mean(diff ** 2))) / max(denom, 1e-12)


def test_gain_half_scales_peak_and_rms_by_minus_6_0206_db(
    analyze, fixture_map, reference_root
):
    fixture = fixture_map["sine_440"]
    params = make_params()
    plain = analyze("sine_440", "levels", params=params)["result"]
    filtered = analyze(
        "sine_440", "levels", params=params, filter=FILTER_GAIN_HALF
    )["result"]
    ctx = Context(fixture, reference_root, filter=FILTER_GAIN_HALF)
    source = ctx.selected_mono(params)
    expected_peak = float(np.max(np.abs(source)))
    expected_rms = float(np.sqrt(np.mean(source * source)))
    failures: list[str] = []
    expected_db = 20.0 * math.log10(0.5)
    for key in ("peak", "rms"):
        ratio = float(filtered[key]) / float(plain[key])
        if abs(ratio - 0.5) > 1e-4:
            failures.append(
                f"{key} ratio expected 0.5 (gain 0.5), got {ratio:.6f} "
                "(tolerance 1e-4)"
            )
    delta_peak = float(filtered["peakDb"]) - float(plain["peakDb"])
    delta_rms = float(filtered["rmsDb"]) - float(plain["rmsDb"])
    if abs(delta_peak - expected_db) > 0.02:
        failures.append(
            f"peakDb change expected {expected_db:.4f}, got {delta_peak:.4f} "
            "(tolerance 0.02 dB)"
        )
    if abs(delta_rms - expected_db) > 0.02:
        failures.append(
            f"rmsDb change expected {expected_db:.4f}, got {delta_rms:.4f} "
            "(tolerance 0.02 dB)"
        )
    if abs(float(filtered["peak"]) - expected_peak) > 1e-4:
        failures.append(
            f"peak expected {expected_peak:.6f}, got {filtered['peak']} (atol 1e-4)"
        )
    if abs(float(filtered["rms"]) - expected_rms) > 1e-4:
        failures.append(
            f"rms expected {expected_rms:.6f}, got {filtered['rms']} (atol 1e-4)"
        )
    check_or_xfail(failures, "sine_440", "levels_gain_half@analytic")


def test_one_pole_impulse_response_matches_the_analytic_definition(
    analyze, fixture_map, reference_root
):
    fixture = fixture_map["pulse_interior"]
    window = {"start": 0.49, "end": 0.51}
    result = analyze(
        "pulse_interior",
        "rawSamples",
        params=make_params(),
        window=window,
        filter=FILTER_LOWPOLE_1K,
    )["result"]
    values = np.array([float(v) for v in result["values"]], dtype=np.float64)
    first, _ = window_bounds_samples(fixture, window)
    impulse = int(fixture["parameters"]["samples"][0]) - first
    a = math.exp(-2.0 * math.pi * CUTOFF_HZ / SAMPLE_RATE)
    expected = np.zeros(len(values), dtype=np.float64)
    decay = np.arange(len(values) - impulse, dtype=np.float64)
    expected[impulse:] = AMPLITUDE * (1.0 - a) * (a ** decay)
    failures: list[str] = []
    if len(values) != window_length(fixture, window):
        failures.append(
            f"frame count expected {window_length(fixture, window)}, got {len(values)}"
        )
    if float(np.max(np.abs(values[:impulse]))) > 1e-7:
        failures.append("filter produced output before the impulse (zero initial state)")
    mismatch = float(np.max(np.abs(values - expected)))
    if mismatch > 1e-4:
        idx = int(np.argmax(np.abs(values - expected)))
        failures.append(
            f"impulse response differs from y[n]=(1-a)x[n]+a y[n-1] by {mismatch:.6f} "
            f"at sample {idx} (got {values[idx]:.6f}, expected {expected[idx]:.6f}; "
            "atol 1e-4)"
        )
    check_or_xfail(failures, "pulse_interior", "rawSamples_lowpole@impulse")


def test_one_pole_magnitude_matches_the_analytic_response(analyze, fixture_map):
    window = {"start": 0.25, "end": 0.30}
    params = make_params()
    plain = analyze(
        "sine_440", "rawSamples", params=params, window=window
    )["result"]
    filtered = analyze(
        "sine_440",
        "rawSamples",
        params=params,
        window=window,
        filter=FILTER_LOWPOLE_1K,
    )["result"]
    x = np.array([float(v) for v in plain["values"]], dtype=np.float64)
    y = np.array([float(v) for v in filtered["values"]], dtype=np.float64)
    # Skip the one-pole settling transient (~5 time constants ≈ 0.8 ms = 38 samples).
    skip = 240
    t = np.arange(skip, len(x), dtype=np.float64) / SAMPLE_RATE
    w = 2.0 * np.pi * 440.0
    basis = np.stack([np.cos(w * t), np.sin(w * t)], axis=1)
    in_coeffs, *_ = np.linalg.lstsq(basis, x[skip:], rcond=None)
    out_coeffs, *_ = np.linalg.lstsq(basis, y[skip:], rcond=None)
    input_amp = float(np.hypot(*in_coeffs))
    output_amp = float(np.hypot(*out_coeffs))
    measured = output_amp / max(input_amp, 1e-12)
    expected = one_pole_magnitude(440.0, CUTOFF_HZ, SAMPLE_RATE)
    failures: list[str] = []
    if abs(measured - expected) > 5e-4:
        failures.append(
            f"|H(440 Hz)| expected {expected:.6f}, measured {measured:.6f} "
            "(tolerance 5e-4)"
        )
    check_or_xfail(failures, "sine_440", "rawSamples_lowpole@magnitude")


def test_filter_applies_to_the_sliced_window_not_the_full_source(
    analyze, fixture_map, reference_root
):
    window = {"start": 0.25, "end": 0.2505}
    fixture = fixture_map["sine_440"]
    source_slice = Context(fixture, reference_root, window=window).raw[:, 0]
    full_source = Context(fixture, reference_root).raw[:, 0]
    first, _ = window_bounds_samples(fixture, window)
    result = analyze(
        "sine_440",
        "rawSamples",
        params=make_params(),
        window=window,
        filter=FILTER_LOWPOLE_1K,
    )["result"]
    actual = np.array([float(v) for v in result["values"]], dtype=np.float64)
    slice_first = one_pole_lowpass(source_slice, CUTOFF_HZ, SAMPLE_RATE)
    full_first = one_pole_lowpass(full_source, CUTOFF_HZ, SAMPLE_RATE)[first : first + len(actual)]
    failures: list[str] = []
    n = min(len(actual), len(slice_first))
    mismatch = float(np.max(np.abs(actual[:n] - slice_first[:n])))
    if mismatch > 1e-5:
        failures.append(
            f"slice-then-filter differs from the declared order by {mismatch:.6f} "
            "(atol 1e-5)"
        )
    separation = float(np.max(np.abs(slice_first[:n] - full_first[:n])))
    if separation < 0.05:
        failures.append(
            f"fixture does not distinguish slice-then-filter from filter-then-slice "
            f"(max difference {separation:.4f})"
        )
    check_or_xfail(failures, "sine_440", "lowpole@window-order")


def test_filter_before_resample_matches_the_declared_order(
    analyze, fixture_map, reference_root
):
    fixture = fixture_map["sine_1500_bin"]
    window = {"start": 0.25, "end": 0.26}
    target = 24000
    source_slice = Context(fixture, reference_root, window=window).raw[:, 0]
    result = analyze(
        "sine_1500_bin",
        "rawSamples",
        params=make_params(resampleTo=target),
        window=window,
        filter=FILTER_LOWPOLE_1K,
    )["result"]
    actual = np.array([float(v) for v in result["values"]], dtype=np.float64)
    correct = resample_reference(
        one_pole_lowpass(source_slice, CUTOFF_HZ, SAMPLE_RATE), SAMPLE_RATE, target
    )
    wrong_order = one_pole_lowpass(
        resample_reference(source_slice, SAMPLE_RATE, target), CUTOFF_HZ, target
    )
    correct_error = _relative_rms(actual, correct)
    wrong_error = _relative_rms(actual, wrong_order)
    failures: list[str] = []
    # The declared reference resampler is scipy.resample_poly; the engine's linear
    # resampler is the recorded F-3 discrepancy, bounded at 3% on this passband tone.
    if correct_error > 0.03:
        failures.append(
            f"filter-then-resample relative RMS error {correct_error:.3%} exceeds 3% "
            f"(swapped order error {wrong_error:.3%})"
        )
    if wrong_error <= correct_error:
        failures.append(
            f"swapped filter/resample order fits at least as well "
            f"({wrong_error:.3%} vs {correct_error:.3%})"
        )
    check_or_xfail(failures, "sine_1500_bin", "lowpole_resample@order")


def test_filtering_does_not_change_reported_times(analyze, fixture_map):
    fixture = fixture_map["sine_440"]
    window = {"start": 0.25, "end": 0.75}
    options = {"frameMs": 10.0, "hopMs": 10.0}
    plain = analyze(
        "sine_440", "frameRms", params=make_params(), options=options, window=window
    )["result"]
    filtered = analyze(
        "sine_440",
        "frameRms",
        params=make_params(),
        options=options,
        window=window,
        filter=FILTER_LOWPOLE_1K,
    )["result"]
    failures: list[str] = []
    if len(plain["times"]) != len(filtered["times"]):
        failures.append(
            f"frame count changed with a filter: {len(plain['times'])} -> {len(filtered['times'])}"
        )
    else:
        diff = max(abs(float(a) - float(b)) for a, b in zip(plain["times"], filtered["times"]))
        if diff > 1e-6:
            failures.append(f"times changed with a filter by {diff:.3g} s (atol 1e-6)")
    if int(plain["hopSize"]) != int(filtered["hopSize"]):
        failures.append("hopSize changed with a filter")
    if int(plain["sampleRate"]) != int(filtered["sampleRate"]):
        failures.append("sampleRate changed with a filter")
    check_or_xfail(failures, "sine_440", "frameRms_lowpole@times")


def test_independent_graph_model_routes_inputs_outputs_and_averages():
    raw = np.stack(
        [
            np.array([1.0, 2.0, 3.0]),
            np.array([0.0, -2.0, 4.0]),
        ],
        axis=1,
    )
    root = Path(".")
    nodes, edges = parse_graph(FILTER_STEREO_SPLIT, root)
    assert set(nodes) == {"left", "right", "mono", "out_l", "out_r", "out_m"}
    assert len(edges) == 3
    left = apply_graph(raw, FILTER_STEREO_SPLIT, root, SAMPLE_RATE, pick=0)
    right = apply_graph(raw, FILTER_STEREO_SPLIT, root, SAMPLE_RATE, pick=1)
    downmix = apply_graph(raw, FILTER_STEREO_SPLIT, root, SAMPLE_RATE, pick=2)
    average = apply_graph(raw, FILTER_STEREO_SPLIT, root, SAMPLE_RATE, pick=None)
    assert np.allclose(left, raw[:, 0])
    assert np.allclose(right, raw[:, 1])
    assert np.allclose(downmix, raw.mean(axis=1))
    assert np.allclose(average, raw.mean(axis=1))


def test_independent_graph_model_rejects_unknown_nodes_and_bad_dot():
    root = Path(".")
    with pytest.raises(NotImplementedError):
        parse_graph(
            'digraph { node [shape=record]; i [kind="input"]; '
            'x [kind="not_a_real_node"]; o [kind="output"]; i -> x; x -> o; }',
            root,
        )
    with pytest.raises(NotImplementedError):
        apply_graph(
            np.zeros((4, 2)),
            'digraph { node [shape=record]; i [kind="input"]; o [kind="output"]; }',
            root,
            SAMPLE_RATE,
        )
    with pytest.raises(NotImplementedError):
        apply_graph(
            np.zeros((4, 2)),
            'digraph { node [shape=record]; i [kind="input"]; o [kind="output"]; o -> i; }',
            root,
            SAMPLE_RATE,
        )

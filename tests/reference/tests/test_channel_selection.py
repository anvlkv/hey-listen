"""Channel selection, downmix fallback and multi-output filter graphs (M50.C)."""

from __future__ import annotations

import math

from generators.manifest import params as make_params
from generators.ref import build_checks
from generators.spec import FILTER_GAIN_HALF, FILTER_STEREO_SPLIT
from harness.compare import evaluate_checks
from harness.timegrid import check_or_xfail


def _reference_failures(
    fixture, reference_root, tool, envelope, params, options=None, filter_spec=None
):
    entry = {
        "id": tool,
        "tool": tool,
        "params": params,
        "options": options or {},
        "filter": filter_spec,
    }
    checks = build_checks(fixture, entry, reference_root)
    return evaluate_checks(
        checks,
        envelope,
        fixture=fixture["name"],
        tool=tool,
        sample_rate=fixture["sampleRate"],
    )


def _run(analyze, fixture_map, reference_root, tool, *, channel=None, filter=None, **overrides):
    params = make_params(channel=channel, **overrides)
    envelope = analyze(
        fixture_map["stereo_tones"]["name"],
        tool,
        params=params,
        window=None,
        filter=filter,
    )
    failures = _reference_failures(
        fixture_map["stereo_tones"], reference_root, tool, envelope, params,
        filter_spec=filter,
    )
    check_or_xfail(failures, "stereo_tones", f"{tool}@channel-{channel}")
    return envelope["result"]


def test_channel_selection_matches_independent_references(
    analyze, fixture_map, reference_root
):
    for tool in ("levels", "waveform", "frameRms", "spectrum"):
        for channel in (None, 0, 1, 9):
            _run(analyze, fixture_map, reference_root, tool, channel=channel)


def test_default_and_out_of_range_channels_are_the_downmix_not_channel_zero(
    analyze, fixture_map, reference_root
):
    downmix = _run(analyze, fixture_map, reference_root, "levels", channel=None)
    left = _run(analyze, fixture_map, reference_root, "levels", channel=0)
    right = _run(analyze, fixture_map, reference_root, "levels", channel=1)
    failures: list[str] = []
    for out_of_range in (2, 9):
        result = _run(
            analyze, fixture_map, reference_root, "levels", channel=out_of_range
        )
        for key in ("peak", "rms", "peakDb", "rmsDb"):
            if abs(float(result[key]) - float(downmix[key])) > 1e-6:
                failures.append(
                    f"channel={out_of_range} {key} {result[key]} != downmix "
                    f"{downmix[key]} (the documented out-of-range fallback)"
                )
        if abs(float(result["rms"]) - float(left["rms"])) < 0.05:
            failures.append(
                f"fixture does not distinguish channel 0 from the downmix "
                f"(rms {left['rms']:.4f} vs {downmix['rms']:.4f})"
            )
    check_or_xfail(failures, "stereo_tones", "levels@channel-fallback")


def test_channel_0_and_1_spectra_peak_at_their_own_tones(
    analyze, fixture_map, reference_root
):
    bin_hz = fixture_map["stereo_tones"]["sampleRate"] / 2048.0
    left = _run(analyze, fixture_map, reference_root, "spectrum", channel=0)
    right = _run(analyze, fixture_map, reference_root, "spectrum", channel=1)
    downmix = _run(analyze, fixture_map, reference_root, "spectrum", channel=None)
    failures: list[str] = []
    if abs(float(left["peakHz"]) - 440.0) > bin_hz:
        failures.append(f"channel=0 peak {left['peakHz']:.3f} Hz is not the 440 Hz tone")
    if abs(float(right["peakHz"]) - 660.0) > bin_hz:
        failures.append(f"channel=1 peak {right['peakHz']:.3f} Hz is not the 660 Hz tone")
    # The downmix averages two tones of amplitude 0.4 to 0.2 each: ~6.02 dB below a
    # single channel's peak.
    if abs((float(downmix["peakDb"]) - float(left["peakDb"])) + 20.0 * math.log10(2.0)) > 0.5:
        failures.append(
            f"downmix peak {downmix['peakDb']:.3f} dB is not ~6.02 dB below "
            f"channel 0 {left['peakDb']:.3f} dB"
        )
    check_or_xfail(failures, "stereo_tones", "spectrum@channel-tones")


def test_multi_output_filter_selects_each_output_and_averages_the_downmix(
    analyze, fixture_map, reference_root
):
    fixture = fixture_map["stereo_tones"]
    plain_left = analyze("stereo_tones", "levels", params=make_params(channel=0))["result"]
    plain_right = analyze("stereo_tones", "levels", params=make_params(channel=1))["result"]
    plain_downmix = analyze("stereo_tones", "levels", params=make_params(channel=None))["result"]
    results = {}
    failures: list[str] = []
    for channel in (0, 1, 2, None, 9):
        params = make_params(channel=channel)
        envelope = analyze(
            "stereo_tones",
            "levels",
            params=params,
            filter=FILTER_STEREO_SPLIT,
        )
        results[channel] = envelope["result"]
        failures += _reference_failures(
            fixture, reference_root, "levels", envelope, params,
            filter_spec=FILTER_STEREO_SPLIT,
        )
    for tool in ("frameRms", "spectrum"):
        for channel in (0, 1, None):
            params = make_params(channel=channel)
            envelope = analyze(
                "stereo_tones", tool, params=params, filter=FILTER_STEREO_SPLIT
            )
            failures += _reference_failures(
                fixture, reference_root, tool, envelope, params,
                filter_spec=FILTER_STEREO_SPLIT,
            )
    for key in ("peak", "rms", "peakDb", "rmsDb"):
        if abs(float(results[0][key]) - float(plain_left[key])) > 1e-4:
            failures.append(f"split output 0 {key} != source left channel")
        if abs(float(results[1][key]) - float(plain_right[key])) > 1e-4:
            failures.append(f"split output 1 {key} != source right channel")
        if abs(float(results[2][key]) - float(plain_downmix[key])) > 1e-4:
            failures.append(f"split output 2 {key} != source downmix")
        if abs(float(results[None][key]) - float(plain_downmix[key])) > 1e-4:
            failures.append(f"split average {key} != source downmix")
        if abs(float(results[9][key]) - float(plain_downmix[key])) > 1e-4:
            failures.append(f"split out-of-range average {key} != source downmix")
    check_or_xfail(failures, "stereo_tones", "levels@split-outputs")


def test_single_output_graph_ignores_channel_pick_for_source_selection(
    analyze, fixture_map, reference_root
):
    fixture = fixture_map["stereo_tones"]
    downmix_filtered = analyze(
        "stereo_tones", "levels", params=make_params(channel=None),
        filter=FILTER_GAIN_HALF,
    )
    picked_filtered = analyze(
        "stereo_tones", "levels", params=make_params(channel=0),
        filter=FILTER_GAIN_HALF,
    )
    left_plain = analyze(
        "stereo_tones", "levels", params=make_params(channel=0)
    )["result"]
    failures = _reference_failures(
        fixture,
        reference_root,
        "levels",
        downmix_filtered,
        make_params(channel=None),
        filter_spec=FILTER_GAIN_HALF,
    )
    failures += _reference_failures(
        fixture,
        reference_root,
        "levels",
        picked_filtered,
        make_params(channel=0),
        filter_spec=FILTER_GAIN_HALF,
    )
    for key in ("peak", "rms"):
        if abs(
            float(picked_filtered["result"][key])
            - float(downmix_filtered["result"][key])
        ) > 1e-6:
            failures.append(
                f"channel=0 on the single-output gain graph changed {key}: "
                "the pick selects a graph output, and the graph's input node still "
                "reads the downmix"
            )
        if (
            abs(
                float(picked_filtered["result"][key])
                - float(left_plain[key]) * 0.5
            ) < 1e-3
        ):
            failures.append(
                f"single-output gain graph with channel=0 behaved like L*0.5"
            )
    check_or_xfail(failures, "stereo_tones", "levels_gain_half@channel-pick")

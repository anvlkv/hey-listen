from __future__ import annotations

import json
from copy import deepcopy

import pytest

from generators.ref.common import cross_match, exact_times
from harness.compare import (
    assert_cross_match,
    cross_match_failures,
    evaluate_checks,
    resolve_path,
)
from harness.mode import stepping_windows


def test_resolve_path_walks_keys_and_indices():
    document = {"result": {"values": [1.0, 2.0, 3.0], "nested": {"x": 4}}}
    assert resolve_path(document, "result.values[1]") == 2.0
    assert resolve_path(document, "result.nested.x") == 4


def test_stepping_windows_covers_the_whole_duration():
    assert stepping_windows(5.0, 2.0, 2.0) == [(0.0, 2.0), (2.0, 4.0), (4.0, 5.0)]
    assert stepping_windows(4.0, 2.0, 2.0) == [(0.0, 2.0), (2.0, 4.0)]
    assert stepping_windows(5.0, 2.0, 1.0) == [(0.0, 2.0), (1.0, 3.0), (2.0, 4.0), (3.0, 5.0)]


def test_scalar_mismatch_reports_expected_actual_and_tolerance():
    envelope = {"result": {"peak": 0.9}}
    failures = evaluate_checks(
        [{"path": "result.peak", "value": 0.5, "atol": 0.01}],
        envelope,
        fixture="sine_440",
        tool="levels",
    )
    assert failures
    report = failures[0]
    assert "sine_440/levels" in report
    assert "result.peak" in report
    assert "expected 0.5" in report
    assert "got 0.9" in report
    assert "atol=0.01" in report


def test_summary_array_length_and_times_checks():
    envelope = {
        "result": {
            "hopSize": 512,
            "values": [1.0, None, 3.0],
            "onsetTimes": [0.1, 0.55],
        },
        "summary": {"items": [{"key": "frames", "value": 3}]},
    }
    failures = evaluate_checks(
        [
            {"summaryKey": "frames", "value": 3, "atol": 0},
            {"path": "result.values", "values": [1.0, None, 2.0], "atol": 0.1},
            {"path": "result.values", "length": 3},
            {"path": "result.onsetTimes", "times": [0.1, 0.54], "jitterHops": 1.0},
        ],
        envelope,
        fixture="probe",
        tool="x",
        sample_rate=48000,
    )
    assert len(failures) == 1
    assert "result.values[2]" in failures[0]
    assert "expected 2.0, got 3.0" in failures[0]


def test_times_jitter_uses_the_result_hop():
    envelope = {"result": {"hopSize": 480, "onsetTimes": [0.507]}}
    ok = evaluate_checks(
        [{"path": "result.onsetTimes", "times": [0.5], "jitterHops": 1.0}],
        envelope,
        fixture="probe",
        tool="onsets",
        sample_rate=48000,
    )
    assert ok == []
    too_far = evaluate_checks(
        [{"path": "result.onsetTimes", "times": [0.5], "jitterHops": 0.5}],
        envelope,
        fixture="probe",
        tool="onsets",
        sample_rate=48000,
    )
    assert too_far and "tolerance 0.005 s" in too_far[0]


def test_exact_times_check_is_zero_tolerance_by_default():
    envelope = {"result": {"times": [0.0, 0.01, 0.02]}}
    assert evaluate_checks(
        [{"path": "result.times", "exactTimes": [0.0, 0.01, 0.02]}],
        envelope,
        fixture="probe",
        tool="frameRms",
    ) == []
    failures = evaluate_checks(
        [{"path": "result.times", "exactTimes": [0.0, 0.011, 0.02]}],
        envelope,
        fixture="probe",
        tool="frameRms",
    )
    assert len(failures) == 1
    assert "result.times[1]" in failures[0]
    assert "expected 0.011" in failures[0]
    assert "got 0.01" in failures[0]
    assert "tolerance 0 s" in failures[0]
    near = evaluate_checks(
        [{"path": "result.times", "exactTimes": [0.0, 0.0105, 0.02], "atolSeconds": 0.001}],
        envelope,
        fixture="probe",
        tool="frameRms",
    )
    assert near == []


def test_matches_path_check_rebases_times():
    envelope = {"result": {"onsetTimes": [0.1, 0.6], "beatTimes": [0.6, 1.1]}}
    check = cross_match(
        "result.beatTimes", "result.onsetTimes", rebase=0.5, atol=0.0
    )
    assert exact_times("result.times", [0.0], atol_seconds=0.0) == {
        "path": "result.times",
        "exactTimes": [0.0],
    }
    assert evaluate_checks(
        [check], envelope, fixture="probe", tool="rhythm"
    ) == []
    broken = deepcopy(check)
    broken["matchesPath"]["rebase"] = 0.4
    failures = evaluate_checks(
        [broken], envelope, fixture="probe", tool="rhythm"
    )
    assert failures
    assert "result.beatTimes[0]" in failures[0]
    assert "expected 0.5" in failures[0]
    assert "got 0.6" in failures[0]
    assert "tolerance 0 s" in failures[0]


def test_window_start_and_grid_path_checks_report_loudly():
    envelope = {
        "result": {
            "windowStart": 0.25,
            "sampleRate": 48000,
            "hopSize": 512,
            "frameSize": 480,
        }
    }
    ok = evaluate_checks(
        [
            {"path": "result.windowStart", "value": 0.25, "atol": 1e-6},
            {"path": "result.sampleRate", "value": 48000, "atol": 0},
            {"path": "result.hopSize", "value": 512, "atol": 0},
            {"path": "result.frameSize", "value": 480, "atol": 0},
        ],
        envelope,
        fixture="probe",
        tool="frameRms",
    )
    assert ok == []
    failures = evaluate_checks(
        [
            {"path": "result.windowStart", "value": 0.2, "atol": 0},
            {"path": "result.hopSize", "value": 240, "atol": 0},
            {"path": "result.frameSize", "value": 960, "atol": 0},
        ],
        envelope,
        fixture="probe",
        tool="frameRms",
    )
    assert len(failures) == 3
    assert all("expected" in failure and "got" in failure and "tolerance" in failure for failure in failures)


def test_assert_cross_match_reports_a_broken_rebase():
    first = {"result": {"times": [0.25, 0.5]}}
    second = {"result": {"times": [0.0, 0.25]}}
    assert cross_match_failures(
        first,
        second,
        path="result.times",
        rebase=0.25,
        atol=1e-9,
        fixture="probe",
        tool="x",
    ) == []
    with pytest.raises(AssertionError) as error:
        assert_cross_match(
            first,
            second,
            path="result.times",
            rebase=0.2,
            atol=0.0,
            fixture="probe",
            tool="x",
        )
    message = str(error.value)
    assert "probe/x result.times[0]" in message
    assert "expected 0.2" in message
    assert "got 0.25" in message
    assert "tolerance 0 s" in message


def test_a_broken_exact_times_golden_fails_loudly(analyze, manifest_data, reference_root):
    fixture = next(item for item in manifest_data["fixtures"] if item["name"] == "sine_440")
    entry = next(item for item in fixture["analyses"] if item["id"] == "frameRms_window")
    envelope = analyze(
        "sine_440",
        entry["tool"],
        params=entry["params"],
        options=entry["options"],
        window=entry.get("window"),
    )
    golden = json.loads(
        (reference_root / "golden" / "sine_440.json").read_text(encoding="utf-8")
    )
    checks = deepcopy(golden["analyses"]["frameRms_window"]["checks"])
    target = next(check for check in checks if check.get("path") == "result.times")
    target["exactTimes"][0] = target["exactTimes"][0] + 0.5
    failures = evaluate_checks(
        checks, envelope, fixture="sine_440", tool="frameRms", sample_rate=fixture["sampleRate"]
    )
    assert failures
    assert any(
        "sine_440/frameRms result.times[0]" in failure
        and "expected" in failure
        and "got" in failure
        and "tolerance" in failure
        for failure in failures
    )


def test_a_broken_golden_value_fails_loudly(analyze, manifest_data, reference_root):
    fixture = next(item for item in manifest_data["fixtures"] if item["name"] == "sine_440")
    entry = next(item for item in fixture["analyses"] if item["id"] == "levels")
    envelope = analyze(
        "sine_440",
        "levels",
        params=entry["params"],
        options=entry["options"],
    )
    golden = json.loads(
        (reference_root / "golden" / "sine_440.json").read_text(encoding="utf-8")
    )
    checks = deepcopy(golden["analyses"]["levels"]["checks"])
    target = next(check for check in checks if check.get("path") == "result.peak")
    target["value"] = target["value"] + 1.0
    failures = evaluate_checks(
        checks, envelope, fixture="sine_440", tool="levels", sample_rate=fixture["sampleRate"]
    )
    assert failures
    assert any(
        "sine_440/levels" in failure
        and "result.peak" in failure
        and "expected" in failure
        and "got" in failure
        and "tolerance" in failure
        for failure in failures
    )

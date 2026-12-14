from __future__ import annotations

import json
from pathlib import Path

import pytest

from harness.compare import assert_matches

ROOT = Path(__file__).resolve().parents[1]


def _recording_cases() -> list:
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    cases = []
    for fixture in manifest["fixtures"]:
        if fixture.get("kind") != "recording":
            continue
        golden = json.loads(
            (ROOT / "golden" / f"{fixture['name']}.json").read_text(encoding="utf-8")
        )
        for entry in fixture["analyses"]:
            checks = golden["analyses"][entry["id"]]["checks"]
            cases.append(
                pytest.param(
                    (fixture["name"], entry, checks),
                    id=f"{fixture['name']}__{entry['id']}",
                )
            )
    return cases


RECORDING_CASES = _recording_cases()


@pytest.mark.parametrize("case", RECORDING_CASES)
def test_recording_regression(analyze_recording, case):
    fixture_name, entry, checks = case
    envelope = analyze_recording(fixture_name, entry["tool"])
    assert_matches(
        checks,
        envelope,
        fixture=fixture_name,
        tool=entry["tool"],
        sample_rate=None,
    )

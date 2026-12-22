from __future__ import annotations

import pytest

from harness.cases import cases
from harness.compare import assert_matches

EXACT_CASES = [
    pytest.param((fixture, entry, checks), id=f"{fixture}__{entry['id']}")
    for fixture, entry, checks in cases("exact")
]


def run_case(analyze, fixture_map, case):
    fixture_name, entry, checks = case
    envelope = analyze(
        fixture_name,
        entry["tool"],
        params=entry["params"],
        options=entry["options"],
        window=entry.get("window"),
        filter=entry.get("filter"),
    )
    assert_matches(
        checks,
        envelope,
        fixture=fixture_name,
        tool=entry["tool"],
        sample_rate=fixture_map[fixture_name]["sampleRate"],
    )
    return envelope


@pytest.mark.parametrize("case", EXACT_CASES)
def test_exact_tier(analyze, fixture_map, case):
    run_case(analyze, fixture_map, case)

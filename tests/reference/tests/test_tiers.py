from __future__ import annotations

import pytest

from generators.manifest import REFERENCE_SOURCE
from harness import tiers

ALL_TIERS = {"exact", "cross-check", "benchmark", "sanity"}
TIERED = {"exact", "cross-check", "benchmark"}


def test_every_analyzer_has_exactly_one_tier(inventory: list[str], tier_map: dict[str, str]):
    assert set(tier_map) == set(inventory), "a live analyzer id has no tier"
    explicit = [tiers.EXACT, tiers.CROSS_CHECK, tiers.BENCHMARK]
    for index, first in enumerate(explicit):
        for second in explicit[index + 1 :]:
            assert not (first & second), "a tool is in two explicit sets"
    assert (tiers.EXACT | tiers.CROSS_CHECK | tiers.BENCHMARK) <= set(inventory), (
        "a tiered id is not live"
    )
    assert all(tier in ALL_TIERS for tier in tier_map.values())
    assert any(tier == "sanity" for tier in tier_map.values())
    assert any(tier == "benchmark" for tier in tier_map.values())


def test_tiers_reject_overlap_and_unknown_ids():
    with pytest.raises(tiers.TierError):
        tiers.tiers_for(["levels"])


def test_every_tiered_analyzer_names_its_reference(tier_map: dict[str, str]):
    tiered = {tool for tool, tier in tier_map.items() if tier in TIERED}
    assert set(REFERENCE_SOURCE) == tiered, (
        f"reference sources differ from the tiered tools: "
        f"missing {sorted(tiered - set(REFERENCE_SOURCE))}, "
        f"extra {sorted(set(REFERENCE_SOURCE) - tiered)}"
    )
    assert all(isinstance(text, str) and text.strip() for text in REFERENCE_SOURCE.values())

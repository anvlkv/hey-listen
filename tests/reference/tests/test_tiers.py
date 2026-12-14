from __future__ import annotations

import pytest

from generators.manifest import REFERENCE_SOURCE
from harness import tiers


def test_every_analyzer_has_exactly_one_tier(inventory: list[str], tier_map: dict[str, str]):
    assert set(tier_map) == set(inventory), "a live analyzer id has no tier"
    assert not (tiers.EXACT & tiers.CROSS_CHECK), "a tool is in both explicit sets"
    assert tiers.EXACT | tiers.CROSS_CHECK <= set(inventory), "a tiered id is not live"
    assert all(tier in {"exact", "cross-check", "sanity"} for tier in tier_map.values())
    assert any(tier == "sanity" for tier in tier_map.values())


def test_tiers_reject_overlap_and_unknown_ids():
    with pytest.raises(tiers.TierError):
        tiers.tiers_for(["levels"])


def test_every_tiered_analyzer_names_its_reference(tier_map: dict[str, str]):
    tiered = {tool for tool, tier in tier_map.items() if tier in {"exact", "cross-check"}}
    assert set(REFERENCE_SOURCE) == tiered, (
        f"reference sources differ from the tiered tools: "
        f"missing {sorted(tiered - set(REFERENCE_SOURCE))}, "
        f"extra {sorted(set(REFERENCE_SOURCE) - tiered)}"
    )
    assert all(isinstance(text, str) and text.strip() for text in REFERENCE_SOURCE.values())

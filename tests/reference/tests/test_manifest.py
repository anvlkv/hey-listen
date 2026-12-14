from __future__ import annotations

import json

import numpy as np

from generators import build, signals
from generators.manifest import DEFAULT_PARAMS


def test_manifest_records_creation_params_and_analyses(
    manifest_data: dict, inventory, tier_map, reference_root
):
    fixtures = manifest_data["fixtures"]
    names = [fixture["name"] for fixture in fixtures]
    assert len(names) == len(set(names))
    manifest_tools: set[str] = set()
    for fixture in fixtures:
        ids = []
        if fixture.get("kind") == "recording":
            assert fixture["file"].startswith("recordings/")
            assert (reference_root / fixture["file"]).is_file()
            duration = float(fixture["duration"])
            assert duration > 0.0
            assert fixture["sampleRate"] > 0
            assert fixture["channels"] in (1, 2)
            for entry in fixture["analyses"]:
                assert entry["tool"] in inventory
                assert entry["tier"] == "regression"
                assert set(entry["params"]) == set(DEFAULT_PARAMS)
                assert isinstance(entry["options"], dict)
                window = entry.get("window")
                assert isinstance(window, dict)
                assert 0.0 <= window["start"] < window["end"] <= duration + 1e-3
                assert window["end"] - window["start"] <= 2.0 + 1e-3
                if duration > 2.0:
                    # The short CI window sits in the middle, not at the start.
                    assert window["start"] > 0.0
                    center = (window["start"] + window["end"]) / 2.0
                    assert abs(center - duration / 2.0) < 0.01
                ids.append(entry["id"])
            assert len(ids) == len(set(ids))
            continue
        assert fixture["generator"] in signals.GENERATORS
        assert fixture["sampleRate"] > 0
        assert fixture["channels"] in (1, 2)
        assert fixture["duration"] > 0
        assert isinstance(fixture["parameters"], dict)
        if "noise" in fixture["generator"]:
            assert isinstance(fixture.get("seed"), int), "noise generators need an explicit seed"
        for entry in fixture["analyses"]:
            assert entry["tool"] in inventory
            assert entry["tier"] == tier_map[entry["tool"]]
            assert entry["tier"] in {"exact", "cross-check"}
            assert set(entry["params"]) == set(DEFAULT_PARAMS)
            assert isinstance(entry["options"], dict)
            ids.append(entry["id"])
            manifest_tools.add(entry["tool"])
        assert len(ids) == len(set(ids))
    tiered_tools = {
        tool for tool, tier in tier_map.items() if tier in {"exact", "cross-check"}
    }
    assert tiered_tools <= manifest_tools, (
        f"tiered analyzers without a manifest analysis: {sorted(tiered_tools - manifest_tools)}"
    )
    assert (
        {entry["tool"] for fixture in fixtures for entry in fixture["analyses"]} <= set(inventory)
    )


def test_every_tiered_analysis_has_a_golden_entry(manifest_data: dict, reference_root):
    for fixture in manifest_data["fixtures"]:
        golden_path = reference_root / "golden" / f"{fixture['name']}.json"
        if not fixture["analyses"]:
            continue
        assert golden_path.is_file(), f"missing golden file for {fixture['name']}"
        golden = json.loads(golden_path.read_text(encoding="utf-8"))
        for entry in fixture["analyses"]:
            assert entry["id"] in golden["analyses"]
            assert golden["analyses"][entry["id"]]["checks"], (
                f"{fixture['name']}/{entry['id']} has no checks"
            )


def test_generators_are_deterministic(manifest_data: dict):
    fixture = next(item for item in manifest_data["fixtures"] if item["name"] == "noise_white")
    spec = build.fixture_spec(fixture)
    first = signals.generate(spec)
    second = signals.generate(spec)
    assert np.array_equal(first, second)

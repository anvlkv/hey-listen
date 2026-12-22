from __future__ import annotations

import json

import numpy as np

from generators import build, signals
from generators.manifest import DEFAULT_PARAMS
from generators.spec import analysis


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
            assert entry["tier"] in {"exact", "cross-check", "benchmark"}
            assert set(entry["params"]) == set(DEFAULT_PARAMS)
            assert isinstance(entry["options"], dict)
            assert isinstance(entry["id"], str) and entry["id"]
            window = entry.get("window")
            if window is not None:
                assert isinstance(window, dict)
                assert isinstance(window.get("start"), (int, float))
                assert isinstance(window.get("end"), (int, float))
                assert 0.0 <= window["start"] < window["end"] <= fixture["duration"] + 1e-3
            filter_spec = entry.get("filter")
            if filter_spec is not None:
                assert isinstance(filter_spec, str) and filter_spec.strip()
                if "digraph" not in filter_spec:
                    path = (reference_root / filter_spec).resolve()
                    assert path.is_file(), f"filter fixture missing: {filter_spec}"
                    assert reference_root.resolve() in path.parents
            ids.append(entry["id"])
            manifest_tools.add(entry["tool"])
        assert len(ids) == len(set(ids))
    tiered_tools = {
        tool
        for tool, tier in tier_map.items()
        if tier in {"exact", "cross-check", "benchmark"}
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
    generated = [
        fixture
        for fixture in manifest_data["fixtures"]
        if fixture.get("kind") != "recording"
    ]
    assert generated, "expected generated fixtures"
    seeded = [
        fixture
        for fixture in generated
        if fixture.get("seed") is not None or "noise" in fixture["generator"]
    ]
    assert seeded, "expected at least one noise-bearing fixture"
    for fixture in generated:
        spec = build.fixture_spec(fixture)
        assert np.array_equal(signals.generate(spec), signals.generate(spec)), (
            f"{fixture['name']}: generator is not deterministic"
        )


def test_analysis_helper_defaults_and_variants():
    base = analysis("levels", "exact")
    assert base["id"] == "levels"
    assert "window" not in base and "filter" not in base
    variant = analysis(
        "levels",
        "exact",
        {"some": 1},
        id="levels_window",
        window={"start": 0.25, "end": 0.75},
        resampleTo=24000,
        windowFn="rectangular",
    )
    assert variant["id"] == "levels_window"
    assert variant["tool"] == "levels"
    assert variant["options"] == {"some": 1}
    assert variant["window"] == {"start": 0.25, "end": 0.75}
    assert variant["params"]["resampleTo"] == 24000
    assert variant["params"]["windowFn"] == "rectangular"
    filtered = analysis("levels", "exact", id="g", filter="filters/gain_half.dot")
    assert filtered["filter"] == "filters/gain_half.dot"

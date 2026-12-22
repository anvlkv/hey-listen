from __future__ import annotations

import math
import statistics

import pytest

from harness import cli as cli_driver
from harness import tiers


def _sanity_ids() -> list[str]:
    inventory = [item["id"] for item in cli_driver.list_analyzers(cli_driver.find_cli())]
    assigned = tiers.tiers_for(inventory)
    return sorted(tool for tool, tier in assigned.items() if tier == "sanity")


SANITY_IDS = _sanity_ids()


def _present(values: list) -> list[float]:
    return [float(value) for value in values if value is not None]


def _median(values: list) -> float:
    present = _present(values)
    assert present, "expected at least one measured frame"
    return float(statistics.median(present))


def _all_finite(values: list) -> None:
    present = _present(values)
    assert all(math.isfinite(value) for value in present)


def _series_values(analyze, fixture: str, tool: str, options: dict | None = None) -> dict:
    return analyze(fixture, tool, options=options or {})


def sanity_harmonic_ratio(analyze) -> None:
    result = _series_values(analyze, "sine_440", "harmonicRatio")["result"]
    values = _present(result["values"])
    assert len(values) == result["frames"]
    assert all(0.0 <= value <= 1.0 for value in values)
    # A steady periodic tone is the high-autocorrelation case; the proxy is 0–1.
    assert _median(result["values"]) > 0.7


def sanity_modulation(analyze) -> None:
    am = _series_values(analyze, "am_tone", "modulation")["result"]
    assert am["amPeaks"], "AM tone should report an AM peak"
    assert abs(float(am["amPeaks"][0]["rateHz"]) - 10.0) < 2.0
    assert am["amDepth"] is not None and abs(float(am["amDepth"]) - 0.5) < 0.15

    steady = _series_values(analyze, "sine_440", "modulation")["result"]
    # The about() text promises a flat (empty) AM spectrum when the envelope is steady.
    assert steady["amDb"] == []

    fm = _series_values(analyze, "fm_tone", "modulation")["result"]
    assert fm["fmReliable"] is True
    assert fm["fmRateHz"] is not None and abs(float(fm["fmRateHz"]) - 6.0) < 2.0
    assert fm["fmPeakToPeakCents"] is not None and float(fm["fmPeakToPeakCents"]) > 0.0


def sanity_note_metrics(analyze) -> None:
    result = _series_values(analyze, "sine_440", "noteMetrics")["result"]
    assert result["noteCount"] >= 1
    assert len(result["notes"]) == result["noteCount"]
    assert len(result["gaps"]) == result["gapCount"]
    assert math.isfinite(float(result["thresholdDb"]))
    positions = result["envelopePositions"]
    for note in result["notes"]:
        assert 0.0 <= float(note["startSecs"]) <= float(note["endSecs"])
        assert float(note["durationSecs"]) > 0.0
        assert math.isfinite(float(note["rmsDb"]))
        assert len(note["envelopeDb"]) == len(positions)
        assert note["rmsDbRelLoudest"] <= 0.0 + 1e-4

    grouped = _series_values(
        analyze, "sine_440", "noteMetrics", {"syllableGapMs": 50.0}
    )["result"]
    assert grouped["syllables"] is not None
    assert len(grouped["syllables"]) <= grouped["noteCount"]
    assert grouped["noteCount"] == result["noteCount"]



def sanity_raw_samples(analyze) -> None:
    result = _series_values(analyze, "sine_440", "rawSamples")["result"]
    # One frame per source sample, with times one sample period apart.
    assert result["sampleRate"] == 48000
    assert result["hopSize"] == 1
    assert result["frames"] == len(result["values"]) == len(result["times"])
    assert result["times"][1] - result["times"][0] == pytest.approx(1.0 / 48000.0)
    assert result["minValue"] <= result["maxValue"]
    _all_finite(result["values"])
    # A 0.5-amplitude sine never exceeds +/-0.5.
    assert result["maxValue"] == pytest.approx(0.5, abs=1e-3)


HANDLERS = {
    "harmonicRatio": sanity_harmonic_ratio,
    "modulation": sanity_modulation,
    "noteMetrics": sanity_note_metrics,
    "rawSamples": sanity_raw_samples,
}


@pytest.mark.parametrize("tool", SANITY_IDS)
def test_sanity_tier_invariants(tool: str, analyze):
    assert tool in HANDLERS, (
        f"{tool} is assigned the sanity tier but has no invariant test — "
        "add one or give it a different tier"
    )
    HANDLERS[tool](analyze)

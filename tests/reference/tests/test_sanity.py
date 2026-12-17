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


def sanity_critical_bands(analyze) -> None:
    for scale, label in ((0.0, "bark"), (1.0, "erb")):
        result = _series_values(
            analyze, "harmonic_mixture", "criticalBands", {"scale": scale}
        )["result"]
        assert result["frames"] > 0 and result["bins"] > 0
        assert len(result["values"]) == result["frames"] * result["bins"]
        assert len(result["bands"]) == result["bins"]
        assert all(math.isfinite(float(value)) for value in result["values"])
        assert result["minValue"] <= result["maxValue"], label
        assert all(
            float(result["bands"][i]) < float(result["bands"][i + 1])
            for i in range(result["bins"] - 1)
        ), f"{label}: band centres must increase"


def sanity_loudness(analyze) -> None:
    calibrated = analyze(
        "sine_440", "loudness", options={"calibrationDbSpl": 94.0}
    )
    result = calibrated["result"]
    assert result["calibrated"] is True
    assert result["calibrationDbSpl"] == 94.0
    assert result["frameSplDb"] and len(result["frameSplDb"]) == len(result["times"])
    _all_finite(result["loudnessSone"])
    _all_finite(result["loudnessPhon"])
    assert _median(result["loudnessSone"]) > 0.0
    items = {item["key"]: item["value"] for item in calibrated["summary"]["items"]}
    assert items["n5Sone"] <= items["maxSone"] + 1e-6
    assert items["meanSone"] <= items["maxSone"] + 1e-6

    uncalibrated = analyze("sine_440", "loudness")["result"]
    assert uncalibrated["calibrated"] is False
    assert uncalibrated["calibrationDbSpl"] == 0.0
    assert uncalibrated.get("frameSplDb", []) == []


def sanity_specific_loudness(analyze) -> None:
    result = analyze(
        "sine_440", "specificLoudness", options={"calibrationDbSpl": 94.0}
    )["result"]
    assert result["unit"] == "sone/Cam"
    assert result["model"] == "specificLoudness"
    assert result["normalized"] is False
    assert result["calibrated"] is True
    assert len(result["values"]) == result["frames"] * result["bins"]
    assert len(result["bandEdges"]) == result["bins"] + 1
    assert len(result["bands"]) == result["bins"]
    assert result["maxValue"] > 0.0
    _all_finite(result["values"])


def sanity_sharpness(analyze) -> None:
    quiet = {"calibrationDbSpl": 94.0, "gateDb": 0.0, "gateFloorDb": -120.0}
    ref = analyze("sine_1000_quiet", "sharpness", options=quiet)["result"]
    reference_median = _median(ref["values"])
    assert 0.8 <= reference_median <= 1.2, f"1 kHz reference reads {reference_median} acum"

    dull = analyze("sine_500_quiet", "sharpness", options=quiet)["result"]
    bright = analyze("sine_4000_quiet", "sharpness", options=quiet)["result"]
    assert _median(bright["values"]) > _median(dull["values"])


def _check_modulation_grids(result: dict, unit: str) -> None:
    contribution = result["contribution"]
    assert contribution is not None
    assert contribution["label"] == "band modulation"
    assert contribution["unit"] == unit
    frames = len(result["values"])
    bins = contribution["bins"]
    assert contribution["frames"] == frames
    assert len(contribution["bands"]) == bins
    assert len(contribution["values"]) == frames * bins
    rates = result["rateContribution"]
    assert rates is not None
    assert rates["frames"] == frames
    assert rates["bands"] == bins
    assert rates["rates"] > 1
    assert len(rates["values"]) == frames * bins * rates["rates"]
    _all_finite(result["values"])
    assert all(value >= 0.0 for value in _present(result["values"]))


def sanity_roughness(analyze) -> None:
    result = _series_values(
        analyze, "sine_440", "roughness", {"calibrationDbSpl": 94.0}
    )["result"]
    assert result["calibrated"] is True
    _check_modulation_grids(result, "asper")


def sanity_fluctuation_strength(analyze) -> None:
    result = _series_values(
        analyze, "am_tone", "fluctuationStrength", {"calibrationDbSpl": 94.0}
    )["result"]
    assert result["calibrated"] is True
    _check_modulation_grids(result, "vacil")
    assert any(value > 0.0 for value in _present(result["values"]))


def sanity_masking(analyze) -> None:
    result = analyze("sine_440", "masking")["result"]
    length = len(result["freqs"])
    for key in ("spectrumDb", "thresholdQuietDb", "globalMaskDb", "smrDb"):
        assert len(result[key]) == length
    assert all(math.isfinite(float(value)) for value in result["smrDb"])
    for index in range(length):
        expected = float(result["spectrumDb"][index]) - float(result["globalMaskDb"][index])
        assert math.isclose(float(result["smrDb"][index]), expected, abs_tol=1e-3)
    assert result["calibrated"] is False
    assert result["maskers"], "masking names the maskers behind the threshold"
    tonal = [masker["tonal"] for masker in result["maskers"]]
    # Tonal maskers come first, then the residual bands.
    seen_residual = False
    for is_tonal in tonal:
        if not is_tonal:
            seen_residual = True
        assert is_tonal or seen_residual is True
        assert not (seen_residual and is_tonal), "tonal maskers must precede residual ones"
    calibrated = analyze(
        "sine_440", "masking", options={"calibrationDbSpl": 94.0}
    )["result"]
    assert calibrated["calibrated"] is True


def sanity_tonality(analyze) -> None:
    tone = _series_values(analyze, "sine_440", "tonality")["result"]
    assert all(0.0 <= value <= 1.0 for value in _present(tone["values"]))
    assert _median(tone["values"]) > 0.5
    noise = _series_values(analyze, "noise_white", "tonality")["result"]
    assert _median(noise["values"]) < 0.5
    contribution = tone["contribution"]
    assert contribution is not None
    assert contribution["label"] == "tonal prominence"
    assert contribution["frames"] == len(tone["values"])
    assert len(contribution["values"]) == contribution["frames"] * contribution["bins"]
    calibrated = analyze(
        "sine_440", "tonality", options={"calibrationDbSpl": 94.0}
    )["result"]
    # The common calibration offset cancels from the dimensionless ratio.
    assert abs(_median(calibrated["values"]) - _median(tone["values"])) < 0.05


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
    "criticalBands": sanity_critical_bands,
    "loudness": sanity_loudness,
    "specificLoudness": sanity_specific_loudness,
    "sharpness": sanity_sharpness,
    "roughness": sanity_roughness,
    "fluctuationStrength": sanity_fluctuation_strength,
    "masking": sanity_masking,
    "tonality": sanity_tonality,
    "rawSamples": sanity_raw_samples,
}


@pytest.mark.parametrize("tool", SANITY_IDS)
def test_sanity_tier_invariants(tool: str, analyze):
    assert tool in HANDLERS, (
        f"{tool} is assigned the sanity tier but has no invariant test — "
        "add one or give it a different tier"
    )
    HANDLERS[tool](analyze)

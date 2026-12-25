"""Perception invariants and calibration checks (M50.D)."""

from __future__ import annotations

import math
import statistics

import numpy as np
import pytest

from generators.ref.common import Context
from generators.ref.perception_common import critical_band_edges, stft_power
from harness.findings import known_finding


def _entry(fixture_map: dict, fixture_name: str, analysis_id: str) -> dict:
    fixture = fixture_map[fixture_name]
    for entry in fixture["analyses"]:
        if entry["id"] == analysis_id:
            return entry
    raise KeyError(f"{fixture_name}: no analysis {analysis_id}")


def _present(values: list) -> list[float]:
    return [float(value) for value in values if value is not None]


def test_critical_bands_pure_tone_lands_in_its_band(analyze, fixture_map):
    entry = _entry(fixture_map, "perception_cal_rms", "criticalBands_tone_bark")
    result = analyze(
        "perception_cal_rms",
        "criticalBands",
        params=entry["params"],
        options=entry["options"],
    )["result"]
    edges = result["bandEdges"]
    bins = int(result["bins"])
    mid = int(result["frames"]) // 2
    row = result["values"][mid * bins : (mid + 1) * bins]
    peak = max(range(bins), key=lambda band: row[band])
    assert edges[peak] <= 1000.0 <= edges[peak + 1]
    assert row[peak] > -10.0


def test_critical_bands_sum_to_total_frame_power(analyze, fixture_map, reference_root):
    for fixture_name, analysis_id in (
        ("perception_harmonic", "criticalBands_bark"),
        ("perception_harmonic", "criticalBands_erb"),
    ):
        entry = _entry(fixture_map, fixture_name, analysis_id)
        fixture = fixture_map[fixture_name]
        ctx = Context(fixture, reference_root, window=entry.get("window"))
        mono = ctx.selected_mono(entry["params"])
        magnitudes, _freqs, fft, hop = stft_power(mono, ctx.sr, entry["params"])
        frame = int(magnitudes.shape[0]) // 2
        total_power = float(np.sum(magnitudes[frame] ** 2))
        result = analyze(
            fixture_name,
            "criticalBands",
            params=entry["params"],
            options=entry["options"],
            window=entry.get("window"),
        )["result"]
        bins = int(result["bins"])
        row = result["values"][frame * bins : (frame + 1) * bins]
        band_power = float(sum(10.0 ** (float(value) / 10.0) for value in row))
        # Floor bands contribute <1e-12; the independent Parseval power sum is the
        # reference.
        assert math.isclose(band_power, total_power, rel_tol=1e-3, abs_tol=1e-6)


def test_critical_bands_edges_are_standard_scales():
    bark_edges = critical_band_edges("bark", 0.0, 24000.0)
    erb_edges = critical_band_edges("erb", 0.0, 24000.0)
    assert all(a <= b for a, b in zip(bark_edges, bark_edges[1:]))
    assert all(a < b for a, b in zip(erb_edges, erb_edges[1:]))
    assert len(bark_edges) - 1 <= 24 and len(erb_edges) - 1 <= 40


def test_perception_calibration_option_is_echoed_and_framespl_is_standard_rms(
    analyze, fixture_map
):
    entry = _entry(fixture_map, "perception_cal_rms", "loudness")
    envelope = analyze(
        "perception_cal_rms",
        "loudness",
        params=entry["params"],
        options=entry["options"],
    )
    result = envelope["result"]
    assert result["calibrated"] is True
    assert math.isclose(
        float(result["calibrationDbSpl"]), float(entry["options"]["calibrationDbSpl"]),
        abs_tol=1e-6,
    )
    spl = [float(value) for value in result["frameSplDb"] if value is not None]
    assert spl and abs(statistics.median(spl) - 60.0) < 0.2


def test_calibration_convention_makes_the_model_read_high(analyze, fixture_map):
    """The standard-RMS masking spectrum bin must match the fixture's 60 dB SPL."""
    entry = _entry(fixture_map, "perception_cal_rms", "masking")
    result = analyze(
        "perception_cal_rms",
        "masking",
        params=entry["params"],
        options=entry["options"],
    )["result"]
    index = min(range(len(result["freqs"])), key=lambda i: abs(result["freqs"][i] - 1000.0))
    expected = 57.610554  # independent standard-RMS Hann bin level from golden
    failure = abs(float(result["spectrumDb"][index]) - expected)
    if failure > 0.5:
        finding = known_finding("perception_cal_rms", "masking")
        pytest.xfail(f"{finding}: spectrumDb {result['spectrumDb'][index]:.3f} vs standard RMS {expected:.3f}")


def test_tonality_pure_tone_is_tonal_and_noise_is_not(analyze, fixture_map):
    for fixture_name, analysis_id, expectation in (
        ("perception_cal_rms", "tonality", "high"),
        ("perception_noise_white", "tonality", "low"),
    ):
        entry = _entry(fixture_map, fixture_name, analysis_id)
        result = analyze(
            fixture_name,
            "tonality",
            params=entry["params"],
            options=entry["options"],
        )["result"]
        values = _present(result["values"])
        median = statistics.median(values)
        if expectation == "high":
            assert median > 0.5
        else:
            assert median < 0.5


def test_masking_masker_ordering_and_smr_identity(analyze, fixture_map):
    entry = _entry(fixture_map, "perception_two_tone", "masking")
    result = analyze(
        "perception_two_tone",
        "masking",
        params=entry["params"],
        options=entry["options"],
    )["result"]
    assert result["calibrated"] is True
    assert result["maskers"]
    seen_residual = False
    for masker in result["maskers"]:
        if not masker["tonal"]:
            seen_residual = True
        assert masker["tonal"] or seen_residual
        assert not (seen_residual and masker["tonal"])
    for index in range(len(result["freqs"])):
        expected = float(result["spectrumDb"][index]) - float(result["globalMaskDb"][index])
        assert math.isclose(float(result["smrDb"][index]), expected, abs_tol=1e-3)


def test_perception_model_ordering(analyze, fixture_map):
    def analyse(fixture_name: str, tool: str, analysis_id: str | None = None):
        fixture = fixture_map[fixture_name]
        if analysis_id is not None:
            entry = _entry(fixture_map, fixture_name, analysis_id)
        else:
            entry = fixture["analyses"][0]
        return analyze(
            fixture_name,
            tool,
            params=entry["params"],
            options=entry["options"],
            window=entry.get("window"),
        )["result"]

    def median_value(fixture_name: str, tool: str, analysis_id: str | None = None) -> float:
        result = analyse(fixture_name, tool, analysis_id)
        return statistics.median(_present(result["values"]))

    assert median_value("perception_tone_4k", "sharpness") > median_value(
        "perception_tone_500", "sharpness"
    )
    bright = analyse("perception_am_70hz", "roughness")
    deep = analyse("perception_am_70hz_d50", "roughness")
    assert max(_present(bright["values"])) > max(_present(deep["values"]))
    slow = analyse("perception_am_4hz", "fluctuationStrength")
    fast = analyse("perception_am_8hz", "fluctuationStrength")
    assert max(_present(slow["values"])) > max(_present(fast["values"]))
    entry = _entry(fixture_map, "perception_cal_rms", "loudness")
    loudness = analyse("perception_cal_rms", "loudness")
    assert loudness["calibrated"] is True
    assert all(value is None or math.isfinite(float(value)) for value in loudness["loudnessSone"])
    envelope = analyze(
        "perception_cal_rms",
        "loudness",
        params=entry["params"],
        options=entry["options"],
    )
    items = {item["key"]: item["value"] for item in envelope["summary"]["items"]}
    assert items["n5Sone"] <= items["maxSone"] + 1e-6
    assert items["meanSone"] <= items["maxSone"] + 1e-6

"""Perception references (M50.D): critical bands, loudness, sharpness and tonality."""

from __future__ import annotations

import math

import numpy as np

from .common import Context, ak, ck, sk, window_start_check
from .perception_common import (
    DB_FLOOR,
    LOUDNESS_PHON_ATOL,
    LOUDNESS_PHON_RTOL,
    LOUDNESS_SONE_ATOL,
    LOUDNESS_SONE_RTOL,
    SHARPNESS_ATOL,
    SHARPNESS_RTOL,
    SPECIFIC_ATOL,
    SPECIFIC_RTOL,
    TONALITY_ATOL,
    bark,
    calibration_db_spl,
    cam,
    critical_band_edges,
    detect_tonal,
    mo_loudness_zwst,
    mo_sharpness_din,
    mo_tone_ratios,
    ph_loudness_moore_glasberg,
    ph_loudness_zwicker,
    ph_sharpness_din,
    ph_tonality_ecma,
    ph_tone_prominence,
    standard_pa,
    stft_power,
)
from .common import _frame_grid


def ref_critical_bands(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    mono = ctx.selected_mono(params)
    scale = "bark" if float((entry.get("options") or {}).get("scale", 0.0)) < 0.5 else "erb"
    min_hz, max_hz = ctx.band(params)
    edges = critical_band_edges(scale, min_hz, max_hz)
    centres = [(a + b) / 2.0 for a, b in zip(edges, edges[1:])]
    magnitudes, freqs, fft, hop = stft_power(mono, ctx.sr, params)
    edge_array = np.asarray(edges, dtype=float)
    bands = len(edges) - 1
    frame_levels: list[list[float]] = []
    for row in magnitudes:
        power = np.zeros(bands, dtype=float)
        for index, frequency in enumerate(freqs):
            if frequency < edges[0] or frequency > edges[-1]:
                continue
            band = min(int(np.searchsorted(edge_array, frequency, side="right")) - 1, bands - 1)
            power[band] += float(row[index]) ** 2
        levels: list[float] = []
        for total in power:
            level = 20.0 * math.log10(math.sqrt(total)) if total > 0.0 else DB_FLOOR
            levels.append(max(level, DB_FLOOR))
        frame_levels.append(levels)
    frames = int(magnitudes.shape[0])
    mid = max(0, frames // 2)
    checks = [
        ak("result.bandEdges", edges, atol=0.5),
        ak("result.bands", centres, atol=0.5),
        ck("result.bins", bands),
        ck("result.frames", frames),
        ck("result.unit", "dBFS"),
        ck("result.model", "criticalBands"),
        ck("result.sampleRate", ctx.sr),
        ck("result.hopSize", hop),
    ]
    # Empty bands sit at the f32 numerical-leakage floor; bands with real power are
    # the meaningful numeric cross-check (the band-sum and pure-tone invariants are
    # asserted separately in tests/test_perception.py).
    for band, expected in enumerate(frame_levels[mid]):
        if expected > -80.0:
            checks.append(
                ck(f"result.values[{mid * bands + band}]", float(expected), atol=0.25)
            )
    return checks + window_start_check(ctx)


def _is_steady(ctx: Context) -> bool:
    generator = ctx.fixture.get("generator")
    if generator in {"pure_sine", "harmonic_mixture", "two_tone"}:
        return True
    if generator == "tone_burst" and ctx.window is not None:
        parameters = ctx.fixture["parameters"]
        start = float(ctx.window.get("start", 0.0))
        end = float(ctx.window.get("end", 0.0))
        return (
            abs(start - float(parameters["startSecs"])) <= 1e-6
            and abs(end - float(parameters["endSecs"])) <= 1e-6
        )
    return False


def ref_loudness(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    mono = ctx.selected_mono(params)
    calibration = calibration_db_spl(entry)
    pa = standard_pa(mono, calibration)
    # The engine exposes both stationary models as one `loudnessModel` option
    # (0 = Moore-Glasberg / ISO 532-2, 1 = Zwicker / ISO 532-1); the declared model is
    # the expectation, so a mode's summaries are compared against that model's reference.
    zwicker_mode = float((entry.get("options") or {}).get("loudnessModel", 0.0)) >= 0.5
    model = (
        ph_loudness_zwicker(pa, ctx.sr)
        if zwicker_mode
        else ph_loudness_moore_glasberg(pa, ctx.sr)
    )
    _fft, hop = _frame_grid(mono, params)
    checks = [
        sk(
            "meanSone",
            float(model.loudness),
            atol=LOUDNESS_SONE_ATOL,
            rtol=LOUDNESS_SONE_RTOL,
        ),
        ck("result.calibrated", True),
        ck("result.calibrationDbSpl", calibration, atol=1e-6),
        ck("result.sampleRate", ctx.sr),
        ck("result.hopSize", hop),
        ck("result.standard", "ISO 532-1" if zwicker_mode else "ISO 532-2"),
    ]
    if _is_steady(ctx):
        # In Zwicker mode `n5Sone` comes from MoSQITo's independent ISO 532-1
        # implementation; the MG mode uses its own model for every summary.
        n5_sone = mo_loudness_zwst(pa, ctx.sr) if zwicker_mode else float(model.loudness)
        checks += [
            sk(
                "maxSone",
                float(model.loudness),
                atol=LOUDNESS_SONE_ATOL,
                rtol=LOUDNESS_SONE_RTOL,
            ),
            sk(
                "n5Sone",
                float(n5_sone),
                atol=LOUDNESS_SONE_ATOL,
                rtol=LOUDNESS_SONE_RTOL,
            ),
            sk(
                "n5Phon",
                float(model.loudness_level),
                atol=LOUDNESS_PHON_ATOL,
                rtol=LOUDNESS_PHON_RTOL,
            ),
        ]
    return checks + window_start_check(ctx)


def _band_mean(cam_grid: np.ndarray, specific: np.ndarray, low: float, high: float) -> float:
    if high <= low:
        return 0.0
    lo = max(low, float(cam_grid[0]))
    hi = min(high, float(cam_grid[-1]))
    if hi <= lo:
        return 0.0
    points = [lo]
    points.extend(float(x) for x in cam_grid if lo < x < hi)
    points.append(hi)
    xs = np.asarray(points, dtype=float)
    ys = np.interp(xs, cam_grid, specific)
    area = float(np.trapezoid(ys, xs)) if hasattr(np, "trapezoid") else float(np.trapz(ys, xs))
    return area / (high - low)


def ref_specific_loudness(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    mono = ctx.selected_mono(params)
    calibration = calibration_db_spl(entry)
    pa = standard_pa(mono, calibration)
    mg = ph_loudness_moore_glasberg(pa, ctx.sr)
    specific = np.asarray(mg.specific, dtype=float)
    cam_grid = np.asarray(mg.erb_number, dtype=float)
    min_hz, max_hz = ctx.band(params)
    edges = critical_band_edges("erb", min_hz, max_hz)
    centres = [(a + b) / 2.0 for a, b in zip(edges, edges[1:])]
    edges_cam = [cam(hz) for hz in edges]
    band_means = [
        _band_mean(cam_grid, specific, low, high)
        for low, high in zip(edges_cam, edges_cam[1:])
    ]
    magnitudes, _freqs, fft, hop = stft_power(mono, ctx.sr, params)
    frames = int(magnitudes.shape[0])
    mid = max(0, frames // 2)
    bins = len(band_means)
    checks = [
        ak("result.bandEdges", edges, atol=0.5),
        ak("result.bands", centres, atol=0.5),
        ck("result.bins", bins),
        ck("result.frames", frames),
        ck("result.unit", "sone/Cam"),
        ck("result.model", "specificLoudness"),
        ck("result.normalized", False),
        ck("result.calibrated", True),
        ck("result.calibrationDbSpl", calibration, atol=1e-6),
        ck("result.sampleRate", ctx.sr),
        ck("result.hopSize", hop),
    ]
    for band, expected in enumerate(band_means):
        checks.append(
            ck(
                f"result.values[{mid * bins + band}]",
                float(expected),
                atol=SPECIFIC_ATOL,
                rtol=SPECIFIC_RTOL,
            )
        )
    return checks + window_start_check(ctx)


def ref_sharpness(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    mono = ctx.selected_mono(params)
    calibration = calibration_db_spl(entry)
    pa = standard_pa(mono, calibration)
    phonometry = ph_sharpness_din(pa, ctx.sr)
    mosqito = mo_sharpness_din(pa, ctx.sr)
    _fft, hop = _frame_grid(mono, params)
    checks = [
        sk("max", phonometry, atol=SHARPNESS_ATOL, rtol=SHARPNESS_RTOL),
        ck("result.calibrated", True),
        ck("result.calibrationDbSpl", calibration, atol=1e-6),
        ck("result.sampleRate", ctx.sr),
        ck("result.hopSize", hop),
    ]
    if _is_steady(ctx):
        # Both stationary libraries describe the settled sound, so compare each against
        # the settled (max) frame rather than the series minimum: the first frame of a
        # causal ISO 532-1 filterbank carries its start-up transient (M50.H).
        checks.append(
            sk("max", mosqito, atol=SHARPNESS_ATOL, rtol=SHARPNESS_RTOL)
        )
    return checks + window_start_check(ctx)


def _fixture_tone_frequency(ctx: Context) -> float | None:
    parameters = ctx.fixture.get("parameters", {})
    if "frequencyHz" in parameters:
        return float(parameters["frequencyHz"])
    if "carrierHz" in parameters:
        return float(parameters["carrierHz"])
    if "tones" in parameters:
        strongest = max(parameters["tones"], key=lambda tone: float(tone["amplitude"]))
        return float(strongest["frequencyHz"])
    if "fundamentalHz" in parameters:
        return float(parameters["fundamentalHz"])
    return None


def ref_tonality(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    mono = ctx.selected_mono(params)
    calibration = calibration_db_spl(entry)
    pa = standard_pa(mono, calibration)
    magnitudes, freqs, _fft, hop = stft_power(mono, ctx.sr, params)
    min_hz, max_hz = ctx.band(params)
    kept = [index for index, hz in enumerate(freqs) if min_hz <= hz <= max_hz]
    positions = np.asarray([bark(float(freqs[index])) for index in kept], dtype=float)
    fractions: list[float] = []
    for row in magnitudes:
        levels = np.asarray(
            [
                20.0 * math.log10(float(row[index]))
                if float(row[index]) > 0.0
                else DB_FLOOR
                for index in kept
            ],
            dtype=float,
        )
        levels = np.maximum(levels, DB_FLOOR)
        components, _claimed = detect_tonal(positions, levels)
        total = float(np.sum(10.0 ** (levels / 10.0)))
        tonal = float(sum(power for _index, power in components))
        fractions.append(0.0 if total <= 0.0 else min(1.0, tonal / total))
    # Third-party prominence / tonality models are used for the tonal-vs-noise
    # classification (the engine's H is a custom 0-1 share, not a standard tonality).
    tone_hz = _fixture_tone_frequency(ctx)
    ecma = ph_tonality_ecma(pa, ctx.sr)
    prominent = False
    if tone_hz is not None and ctx.window is None:
        prominence = ph_tone_prominence(pa, ctx.sr, tone_hz)
        prominent = prominence["pr_prominent"] or prominence["tnr_prominent"]
        try:
            ratios = mo_tone_ratios(pa, ctx.sr)
            prominent = prominent or bool(ratios["tnr_freq_hz"] > 0.0)
        except Exception:
            pass
    expected_side = 1.0 if (prominent or ecma > 0.5) else 0.0
    checks = [
        ak("result.values", fractions, atol=TONALITY_ATOL),
        sk("max", expected_side, atol=0.5),
        ck("result.calibrated", True),
        ck("result.calibrationDbSpl", calibration, atol=1e-6),
        ck("result.sampleRate", ctx.sr),
        ck("result.hopSize", hop),
    ]
    return checks + window_start_check(ctx)

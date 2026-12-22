"""Independent masking-model reference (M50.D).

Implements the ISO/IEC 11172-3-style masking layer from the standard equations on an
independently computed Parseval STFT spectrum, and reads the ISO 226 threshold in quiet
from phonometry's table contour. The engine documents a codec-style MPEG masking
estimate without a conformance claim, so this is a model benchmark.
"""

from __future__ import annotations

import math

import numpy as np

from .common import Context, ck, window_start_check
from .perception_common import (
    DB_FLOOR,
    MASKING_MODEL_ATOL,
    MASKING_SPECTRUM_ATOL,
    MASKING_TQ_ATOL,
    bark,
    calibration_db_spl,
    detect_tonal,
    iso226_threshold_db,
    ph_tone_prominence,
    standard_pa,
    stft_power,
)

STANDARD_CHECK_FREQUENCIES = (500.0, 1000.0, 2000.0, 4000.0)


def _masking_index(z: float, tonal: bool) -> float:
    if tonal:
        return -1.525 - 0.275 * z - 4.5
    return -1.525 - 0.175 * z - 0.5


def _spreading(dz: float, level: float) -> float:
    if -3.0 <= dz < -1.0:
        return 17.0 * (dz + 1.0) - (0.4 * level + 6.0)
    if -1.0 <= dz < 0.0:
        return (0.4 * level + 6.0) * dz
    if 0.0 <= dz < 1.0:
        return -17.0 * dz
    if 1.0 <= dz < 8.0:
        return -(dz - 1.0) * (17.0 - 0.15 * level) - 17.0
    return -math.inf


def _masking_model(freqs: np.ndarray, levels: np.ndarray, threshold_quiet: np.ndarray):
    positions = np.asarray([bark(float(hz)) for hz in freqs], dtype=float)
    components, claimed = detect_tonal(positions, levels)
    maskers: list[tuple[float, float, float]] = []
    for index, summed in components:
        level = 10.0 * math.log10(summed) if summed > 0.0 else float(levels[index])
        z = float(positions[index])
        maskers.append((z, _masking_index(z, True), level))
    residual: dict[int, list[float]] = {}
    for index, z in enumerate(positions):
        if claimed[index]:
            continue
        power = 10.0 ** (float(levels[index]) / 10.0)
        if power <= 0.0:
            continue
        band = int(math.floor(float(z) / 0.5))
        entry = residual.setdefault(band, [0.0, 0.0])
        entry[0] += power
        entry[1] += power * float(z)
    for power, weighted in residual.values():
        if power <= 0.0:
            continue
        z = weighted / power
        maskers.append((z, _masking_index(z, False), 10.0 * math.log10(power)))
    global_threshold = np.empty(len(freqs), dtype=float)
    smr = np.empty(len(freqs), dtype=float)
    for index, z in enumerate(positions):
        terms = [10.0 ** (float(threshold_quiet[index]) / 10.0)]
        for masker_z, av, level in maskers:
            vf = _spreading(float(z) - masker_z, level)
            if math.isfinite(vf):
                terms.append(10.0 ** ((level + av + vf) / 10.0))
        tg = 10.0 * math.log10(max(sum(terms), 10.0 ** (DB_FLOOR / 10.0)))
        global_threshold[index] = tg
        smr[index] = float(levels[index]) - tg
    return global_threshold, smr


def _target_frequencies(ctx: Context) -> list[float]:
    parameters = ctx.fixture.get("parameters", {})
    targets = list(STANDARD_CHECK_FREQUENCIES)
    for key in ("frequencyHz", "carrierHz"):
        if key in parameters:
            targets.append(float(parameters[key]))
    for tone in parameters.get("tones", []):
        targets.append(float(tone["frequencyHz"]))
    unique: list[float] = []
    for value in targets:
        if all(abs(value - other) > 1e-6 for other in unique):
            unique.append(value)
    return unique


def _has_tonal_masker(ctx: Context) -> float | None:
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


def ref_masking(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    mono = ctx.selected_mono(params)
    calibration = calibration_db_spl(entry)
    pa = standard_pa(mono, calibration)
    magnitudes, freqs, fft, _hop = stft_power(mono, ctx.sr, params)
    min_hz, max_hz = ctx.band(params)
    kept = [index for index, hz in enumerate(freqs) if min_hz <= hz <= max_hz]
    freqs = freqs[kept]
    band_magnitudes = magnitudes[:, kept]
    mean_power = np.mean(band_magnitudes ** 2, axis=0) if band_magnitudes.size else np.zeros(0)
    with np.errstate(divide="ignore"):
        levels = np.where(
            mean_power > 0.0,
            10.0 * np.log10(np.maximum(mean_power, 1e-300)) + calibration,
            DB_FLOOR + calibration,
        )
    threshold_quiet = iso226_threshold_db(freqs)
    global_mask, smr = _masking_model(freqs, levels, threshold_quiet)
    checks = [
        ck("result.calibrated", True),
        ck("result.calibrationDbSpl", calibration, atol=1e-6),
        ck("result.frames", int(band_magnitudes.shape[0])),
        ck("result.fftSize", fft),
        ck("result.sampleRate", ctx.sr),
    ]
    for target in _target_frequencies(ctx):
        index = int(np.argmin(np.abs(freqs - target)))
        if abs(float(freqs[index]) - target) > ctx.sr / fft:
            continue
        checks += [
            ck(
                f"result.spectrumDb[{index}]",
                float(levels[index]),
                atol=MASKING_SPECTRUM_ATOL,
            ),
            ck(
                f"result.thresholdQuietDb[{index}]",
                float(threshold_quiet[index]),
                atol=MASKING_TQ_ATOL,
            ),
            ck(
                f"result.globalMaskDb[{index}]",
                float(global_mask[index]),
                atol=MASKING_MODEL_ATOL,
            ),
            ck(
                f"result.smrDb[{index}]",
                float(smr[index]),
                atol=MASKING_MODEL_ATOL,
            ),
        ]
    tonal_hz = _has_tonal_masker(ctx)
    if tonal_hz is not None:
        # phonometry's ECMA-418-1 TNR/PR decides whether the fixture has a prominent
        # discrete tone; when it does, the strongest masker must be that tonal line.
        prominence = ph_tone_prominence(pa, ctx.sr, tonal_hz)
        if prominence["pr_prominent"] or prominence["tnr_prominent"]:
            checks += [
                ck("result.maskers[0].tonal", True),
                ck("result.maskers[0].hz", tonal_hz, atol=100.0),
            ]
    return checks + window_start_check(ctx)

"""Shared perception-reference helpers (M50.D).

Physical calibration, lazy library access, independent Parseval STFT power and the
standard Bark/ERB scale helpers used by the perception references. Nothing here reads
the Rust engine.
"""

from __future__ import annotations

import math
import os
import tempfile

import numpy as np

from .common import _frame_grid, _stft_rfft, _window

P_REF = 20e-6
DB_FLOOR = -120.0

# Predeclared tolerances from the libraries' model agreement (phonometry MG/Zwicker
# and MoSQITo Zwicker agree to ~1% on stationary tones; ECMA and Daniel-Weber agree to
# ~2-10%; ECMA and Osses fluctuation strength differ by ~35%). Never tuned on engine
# output.
LOUDNESS_SONE_ATOL = 0.25
LOUDNESS_SONE_RTOL = 0.15
LOUDNESS_PHON_ATOL = 1.0
LOUDNESS_PHON_RTOL = 0.03
SHARPNESS_ATOL = 0.05
SHARPNESS_RTOL = 0.05
SPECIFIC_ATOL = 0.15
SPECIFIC_RTOL = 0.20
ROUGHNESS_ATOL = 0.15
ROUGHNESS_RTOL = 0.25
FLUCTUATION_ATOL = 0.15
FLUCTUATION_RTOL = 0.40
TONALITY_ATOL = 0.20
MASKING_SPECTRUM_ATOL = 0.5
MASKING_TQ_ATOL = 3.0
MASKING_MODEL_ATOL = 5.0


def calibration_db_spl(entry: dict) -> float:
    options = entry.get("options") or {}
    return float(options.get("calibrationDbSpl", 0.0) or 0.0)


def standard_pa(samples: np.ndarray, calibration: float) -> np.ndarray:
    """Standard RMS calibration: digital RMS 1.0 maps to `calibration` dB SPL."""
    if calibration <= 0.0:
        raise ValueError("a physical perception reference needs a positive calibrationDbSpl")
    scale = P_REF * 10.0 ** (calibration / 20.0)
    return samples * scale


def _phonometry():
    from phonometry.psychoacoustics import loudness, quality

    return loudness, quality


def _mosqito():
    os.environ.setdefault("MPLBACKEND", "Agg")
    if "MPLCONFIGDIR" not in os.environ:
        os.environ["MPLCONFIGDIR"] = tempfile.mkdtemp(prefix="hey-listen-mpl-")
    import mosqito

    return mosqito


def ph_loudness_moore_glasberg(pa: np.ndarray, sr: int):
    loudness, _ = _phonometry()
    return loudness.loudness_moore_glasberg(pa, sr)


def ph_loudness_zwicker(pa: np.ndarray, sr: int):
    loudness, _ = _phonometry()
    return loudness.loudness_zwicker(pa, sr, stationary=True)


def mo_loudness_zwst(pa: np.ndarray, sr: int) -> float:
    mosqito = _mosqito()
    value, _specific, _bark = mosqito.sq_metrics.loudness_zwst(pa, sr)
    return float(np.asarray(value).reshape(-1)[0])


def ph_sharpness_din(pa: np.ndarray, sr: int) -> float:
    _, quality = _phonometry()
    return float(quality.sharpness_din(pa, sr))


def mo_sharpness_din(pa: np.ndarray, sr: int) -> float:
    mosqito = _mosqito()
    return float(mosqito.sq_metrics.sharpness_din_st(pa, sr))


def ph_roughness_ecma(pa: np.ndarray, sr: int) -> float:
    _, quality = _phonometry()
    return float(quality.roughness_ecma(pa, sr).roughness)


def mo_roughness_dw(pa: np.ndarray, sr: int) -> float:
    mosqito = _mosqito()
    values, _specific, _bark, _time = mosqito.sq_metrics.roughness_dw(pa, sr)
    return float(np.mean(np.asarray(values, dtype=float)))


def ph_fluctuation_ecma(pa: np.ndarray, sr: int) -> float:
    _, quality = _phonometry()
    return float(quality.fluctuation_strength_ecma(pa, sr).fluctuation_strength)


def ph_fluctuation_osses(pa: np.ndarray, sr: int) -> float:
    _, quality = _phonometry()
    return float(quality.fluctuation_strength(pa, sr).fluctuation_strength)


def ph_tone_prominence(pa: np.ndarray, sr: int, frequency: float) -> dict:
    _, quality = _phonometry()
    ratio = quality.prominence_ratio(pa, sr, tone_frequency=frequency)
    tnr = quality.tone_to_noise_ratio(pa, sr, tone_frequency=frequency)
    return {
        "pr_db": float(ratio.ratio_db),
        "pr_prominent": bool(ratio.prominent),
        "tnr_db": float(tnr.ratio_db),
        "tnr_prominent": bool(tnr.prominent),
    }


def ph_tonality_ecma(pa: np.ndarray, sr: int) -> float:
    _, quality = _phonometry()
    return float(quality.tonality_ecma(pa, sr).tonality)


def mo_tone_ratios(pa: np.ndarray, sr: int) -> dict:
    mosqito = _mosqito()
    tnr, _tnr_values, _tnr_promi, tnr_freqs = mosqito.sq_metrics.tnr_ecma_st(pa, sr)
    pr, _pr_values, _pr_promi, _pr_freqs = mosqito.sq_metrics.pr_ecma_st(pa, sr)
    return {
        "tnr_db": float(np.asarray(tnr, dtype=float).reshape(-1)[0]),
        "tnr_freq_hz": float(np.asarray(tnr_freqs, dtype=float).reshape(-1)[0]),
        "pr_db": float(np.asarray(pr, dtype=float).reshape(-1)[0]),
        "pr_freq_hz": float(np.asarray(pr_freqs, dtype=float).reshape(-1)[0]),
    }


def iso226_threshold_db(frequencies: np.ndarray) -> np.ndarray:
    """ISO 226:2023 threshold in quiet interpolated from phonometry's contour."""
    loudness, _ = _phonometry()
    contour = loudness.hearing_threshold()
    table_f = np.asarray(contour.frequencies, dtype=float)
    table_l = np.asarray(contour.levels, dtype=float)
    f = np.clip(np.asarray(frequencies, dtype=float), table_f[0], table_f[-1])
    return np.interp(np.log10(f), np.log10(table_f), table_l)


def bark(hz: float) -> float:
    """Zwicker critical-band rate (Bark)."""
    f = max(0.0, float(hz))
    return 13.0 * math.atan(0.00076 * f) + 3.5 * math.atan((f / 7500.0) ** 2)


def bark_to_hz(z: float) -> float:
    if not math.isfinite(z) or z <= 0.0:
        return 0.0
    low, high = 0.0, 250_000.0
    for _ in range(60):
        mid = 0.5 * (low + high)
        if bark(mid) < z:
            low = mid
        else:
            high = mid
    return 0.5 * (low + high)


def cam(hz: float) -> float:
    """Moore-Glasberg ERB-rate (Cam)."""
    f = max(0.0, float(hz))
    return 21.4 * math.log10(1.0 + 0.00437 * f)


def cam_to_hz(cam_number: float) -> float:
    return (10.0 ** (max(0.0, float(cam_number)) / 21.4) - 1.0) / 0.00437


def critical_band_edges(scale: str, min_hz: float, max_hz: float) -> list[float]:
    """Documented partition: ~1 scale unit bands, coarsened to 24 Bark / 40 Cam."""
    low_position = max(0.0, bark(min_hz) if scale == "bark" else cam(min_hz))
    high_position = max(low_position, bark(max_hz) if scale == "bark" else cam(max_hz))
    span = high_position - low_position
    cap = 24 if scale == "bark" else 40
    bands = max(1, min(cap, int(math.ceil(span)))) if span > 0.0 else 1
    step = span / bands
    to_hz = bark_to_hz if scale == "bark" else cam_to_hz
    edges = [
        min(max(to_hz(low_position + step * index), min_hz), max_hz)
        for index in range(bands + 1)
    ]
    return edges


def stft_power(mono: np.ndarray, sr: int, params: dict):
    """Independent Parseval-normalized STFT magnitudes `|X| sqrt(factor/(N sum w^2))`."""
    samples = mono
    fft, hop = _frame_grid(mono, params)
    if len(samples) < fft:
        padded = np.zeros(fft, dtype=np.float64)
        padded[: len(samples)] = samples
        samples = padded
    kind = params.get("windowFn", "hann")
    w = _window(kind, fft)
    energy = float(np.sum(w * w)) or float(fft)
    denom = float(fft) * energy
    raw = _stft_rfft(samples, fft, hop, kind)
    bins = fft // 2 + 1
    factors = np.full(bins, 2.0)
    factors[0] = 1.0
    if fft % 2 == 0:
        factors[-1] = 1.0
    magnitudes = np.abs(raw) * np.sqrt(factors / denom)
    freqs = np.arange(bins, dtype=float) * (float(sr) / float(fft))
    return magnitudes, freqs, fft, hop


def detect_tonal(z_positions: np.ndarray, levels: np.ndarray):
    """MPEG-style tonal peaks and their claimed main lobes.

    A tonal line is an interior local maximum standing 7 dB above the lines outside its
    +-2-bin main lobe within +-1 Bark; peaks within 0.5 Bark merge to the stronger one.
    Returns `(components, claimed)` where a component is `(peak_index, summed_power)`.
    """
    count = len(levels)
    candidates: list[int] = []
    for index in range(1, count - 1):
        level = levels[index]
        if not math.isfinite(level):
            continue
        if not (level > levels[index - 1] and level >= levels[index + 1]):
            continue
        neighbourhood = -math.inf
        for other in range(count):
            if abs(other - index) <= 2:
                continue
            if abs(z_positions[other] - z_positions[index]) <= 1.0:
                if math.isfinite(levels[other]):
                    neighbourhood = max(neighbourhood, levels[other])
        if neighbourhood == -math.inf or level >= neighbourhood + 7.0:
            candidates.append(index)
    candidates.sort(key=lambda index: levels[index], reverse=True)
    kept: list[int] = []
    for index in candidates:
        if all(
            abs(z_positions[other] - z_positions[index]) >= 0.5 for other in kept
        ):
            kept.append(index)
    kept.sort(key=lambda index: levels[index], reverse=True)
    claimed = np.zeros(count, dtype=bool)
    components: list[tuple[int, float]] = []
    for index in kept:
        summed = 0.0
        for bin_index in range(max(0, index - 2), min(count - 1, index + 2) + 1):
            if not claimed[bin_index]:
                claimed[bin_index] = True
                summed += 10.0 ** (float(levels[bin_index]) / 10.0)
        components.append((index, summed))
    return components, claimed

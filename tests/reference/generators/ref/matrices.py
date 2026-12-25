"""Cross-check references for the spectral matrices and heatmaps."""

from __future__ import annotations

import math

import numpy as np

from .common import (
    DB_FLOOR,
    MAX_SPEC_BINS,
    MAX_SPEC_FRAMES,
    Context,
    _amplitude_magnitudes,
    _frame_grid,
    _pad_to_fft,
    _round_half_away,
    _stft_rfft,
    ak,
    ck,
    lk,
    sk,
    window_start_check,
)


def ref_spectrogram(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    x = ctx.selected_mono(params)
    fft, hop = _frame_grid(x, params)
    mags = _amplitude_magnitudes(x, fft, hop, params.get("windowFn", "hann"))
    frequencies = np.arange(fft // 2 + 1) * ctx.sr / fft
    low, high = ctx.band(params)
    kept = [k for k in range(fft // 2 + 1) if low <= frequencies[k] <= high]
    bins = len(kept)
    bin_group = max(1, math.ceil(bins / MAX_SPEC_BINS)) if bins else 1
    frames = len(mags)
    frame_group = max(1, math.ceil(frames / MAX_SPEC_FRAMES)) if frames else 1
    freqs = [
        float(np.mean([bin_index * ctx.sr / fft for bin_index in group]))
        for group in [kept[i : i + bin_group] for i in range(0, bins, bin_group)]
    ]
    out_frames = math.ceil(frames / frame_group) if frames else 0
    mag_db: list[float] = []
    minimum = math.inf
    maximum = DB_FLOOR
    for frame_start in range(0, frames, frame_group):
        frame_end = min(frame_start + frame_group, frames)
        for start in range(0, bins, bin_group):
            group = kept[start : start + bin_group]
            sub = mags[frame_start:frame_end, group]
            db = np.maximum(20.0 * np.log10(np.maximum(sub, 1e-10)), DB_FLOOR)
            value = float(np.max(db))
            mag_db.append(value)
            minimum = min(minimum, value)
            maximum = max(maximum, value)
    if not math.isfinite(minimum):
        minimum = DB_FLOOR
    pooled_hop = hop * frame_group
    duration = len(x) / ctx.sr
    checks = [
        ck("result.fftSize", fft, atol=0),
        ck("result.frames", out_frames, atol=0),
        ck("result.bins", len(freqs), atol=0),
        ck("result.hopSize", pooled_hop, atol=0),
        ck("result.duration", duration, atol=1e-6),
        ck("result.minDb", minimum, atol=0.05),
        ck("result.maxDb", maximum, atol=0.05),
        lk("result.freqs", len(freqs)),
        lk("result.magDb", len(mag_db)),
        sk("frames", out_frames, atol=0),
        sk("bins", len(freqs), atol=0),
        sk("hopSize", pooled_hop, atol=0),
        sk("duration", duration, atol=1e-6),
    ]
    if mag_db and freqs:
        peak_index = int(np.argmax(mag_db))
        peak_frame = peak_index // len(freqs)
        peak_bin = peak_index % len(freqs)
        peak_level = mag_db[peak_index]
        peak_time = ctx.start_time + peak_frame * pooled_hop / ctx.sr
        peak_hz = freqs[peak_bin]
        checks += [
            sk("peakTime", peak_time, atol=1e-6),
            sk("peakHz", peak_hz, atol=0.1),
            sk("peakDb", peak_level, atol=0.05),
            ck(f"result.magDb[{peak_index}]", peak_level, atol=0.05),
        ]
    checks += window_start_check(ctx)
    return checks


def _mel_filterbank(fft: int, sr: int, n_mels: int, f_min: float, f_max: float) -> np.ndarray:
    n_bins = fft // 2 + 1
    hz_to_mel = lambda hz: 2595.0 * np.log10(1.0 + hz / 700.0)
    mel_to_hz = lambda mel: 700.0 * (10.0 ** (mel / 2595.0) - 1.0)
    mel_points = np.linspace(hz_to_mel(f_min), hz_to_mel(f_max), n_mels + 2)
    hz_points = mel_to_hz(mel_points)
    bin_indices = np.floor(hz_points * (fft + 1) / sr).astype(int)
    bin_indices = np.clip(bin_indices, 0, n_bins - 1)
    bank = np.zeros((n_mels, n_bins), dtype=np.float64)
    for m in range(n_mels):
        left, center, right = int(bin_indices[m]), int(bin_indices[m + 1]), int(bin_indices[m + 2])
        width = right - left
        if width == 0:
            continue
        if center > left:
            for k in range(left, min(center, n_bins)):
                bank[m, k] = (k - left) / width
        if right > center:
            for k in range(center, min(right, n_bins)):
                bank[m, k] = (right - k) / width
    return bank


def _log_mel(mono: np.ndarray, sr: int, fft: int, hop: int, n_mels: int, f_min: float, f_max: float) -> np.ndarray:
    padded = _pad_to_fft(mono, fft)
    frames = _stft_rfft(padded, fft, hop, "hann")
    power = np.abs(frames) ** 2
    bank = _mel_filterbank(fft, sr, n_mels, f_min, f_max)
    energy = power @ bank.T
    return np.log(np.maximum(energy, 1e-10))


def _matrix_summary_checks(
    ctx: Context,
    entry: dict,
    matrix: np.ndarray,
    columns_are_bands: bool,
    atol: float,
    extra: list[dict] | None = None,
) -> list[dict]:
    frames = int(matrix.shape[0])
    bins = int(matrix.shape[1]) if matrix.ndim == 2 else 0
    flat = matrix.reshape(-1)
    peak_index = int(np.argmax(flat)) if flat.size else 0
    peak_frame = peak_index // bins if bins else 0
    peak_band = peak_index % bins if bins else 0
    peak_value = float(flat[peak_index]) if flat.size else 0.0
    hop = _frame_grid(ctx.selected_mono(entry["params"]), entry["params"])[1]
    duration = frames * max(1, hop) / ctx.sr
    checks = [
        ck("result.frames", frames, atol=0),
        ck("result.bins", bins, atol=0),
        ck("result.hopSize", hop, atol=0),
        ck("result.duration", duration, atol=1e-5),
        ck("result.minValue", float(flat.min()) if flat.size else 0.0, atol=atol),
        ck("result.maxValue", float(flat.max()) if flat.size else 0.0, atol=atol),
        sk("frames", frames, atol=0),
        sk("bands", bins, atol=0),
        sk("hopSize", hop, atol=0),
        sk("duration", duration, atol=1e-5),
        sk("peakFrame", peak_frame, atol=0),
        sk("peakBand", peak_band, atol=0),
        sk("peakValue", peak_value, atol=atol),
    ]
    if extra:
        checks += extra
    checks += window_start_check(ctx)
    return checks


def ref_mel_spectrogram(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    options = entry["options"]
    x = ctx.selected_mono(params)
    fft, hop = _frame_grid(x, params)
    n_mels = int(options.get("nMels", 64))
    low, high = ctx.band(params)
    f_min = max(float(options.get("fMinHz", 0.0) or low), 0.0)
    f_max = max(float(options.get("fMaxHz", 0.0) or high), f_min + 1.0)
    matrix = _log_mel(x, ctx.sr, fft, hop, n_mels, f_min, f_max)
    return _matrix_summary_checks(ctx, entry, matrix, True, atol=0.05)


def ref_mfcc(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    options = entry["options"]
    x = ctx.selected_mono(params)
    fft, hop = _frame_grid(x, params)
    n_mels = int(options.get("nMels", 64))
    n_mfcc = int(options.get("nMfcc", 13))
    mel = _log_mel(x, ctx.sr, fft, hop, n_mels, 0.0, ctx.sr / 2.0)
    log_mels = np.log(np.maximum(mel, 1e-10))
    m_index = np.arange(n_mels, dtype=np.float64) + 0.5
    coeffs = np.zeros((mel.shape[0], n_mfcc), dtype=np.float64)
    for k in range(n_mfcc):
        basis = np.cos(np.pi * k * m_index / n_mels)
        coeffs[:, k] = log_mels @ basis
    return _matrix_summary_checks(
        ctx,
        entry,
        coeffs,
        False,
        atol=0.1,
        extra=[ak("result.values", coeffs.reshape(-1).tolist(), atol=0.1)],
    )


def _chromagram(mono: np.ndarray, sr: int, fft: int, hop: int) -> np.ndarray:
    padded = _pad_to_fft(mono, fft)
    frames = _stft_rfft(padded, fft, hop, "hann")
    bin_hz = sr / fft
    c0_hz = 16.351599
    out = np.zeros((len(frames), 12), dtype=np.float64)
    for index, frame in enumerate(frames):
        chroma = np.zeros(12, dtype=np.float64)
        for k, value in enumerate(frame):
            freq = k * bin_hz
            if freq < c0_hz * 0.5:
                continue
            pitch_class_f = 12.0 * math.log2(freq / c0_hz)
            pc = int(math.floor(pitch_class_f + 0.5)) % 12
            chroma[pc] += float(abs(value) ** 2)
        total = float(chroma.sum())
        if total > 1e-12:
            chroma /= total
        out[index] = chroma
    return out


def ref_chromagram(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    x = ctx.selected_mono(params)
    fft, hop = _frame_grid(x, params)
    matrix = _chromagram(x, ctx.sr, fft, hop)
    return _matrix_summary_checks(
        ctx, entry, matrix, True, atol=1e-4,
        extra=[
            ak("result.values", matrix.reshape(-1).tolist(), atol=1e-4),
            lk("result.bandLabels", 12),
        ],
    )


def _spectral_contrast(mono: np.ndarray, fft: int, hop: int, sr: int, n_bands: int) -> np.ndarray:
    padded = _pad_to_fft(mono, fft)
    frames = _stft_rfft(padded, fft, hop, "hann")
    n_bins = fft // 2 + 1
    edges = [0]
    f = 200.0
    for _ in range(n_bands):
        edges.append(min(int(_round_half_away((f / sr) * fft)), n_bins - 1))
        f *= 2.0
    edges.append(n_bins)
    out = np.zeros((len(frames), n_bands), dtype=np.float64)
    for frame_index, frame in enumerate(frames):
        magnitudes = np.abs(frame[:n_bins])
        for b in range(n_bands):
            lo = edges[b]
            hi = min(edges[b + 1], len(magnitudes))
            if hi <= lo + 1:
                out[frame_index, b] = 0.0
                continue
            band = np.sort(magnitudes[lo:hi])
            n_top = max(len(band) // 5, 1)
            n_bot = max(len(band) // 5, 1)
            valley = float(band[:n_bot].mean())
            peak = float(band[len(band) - n_top :].mean())
            if valley < 1e-10:
                out[frame_index, b] = 0.0
            else:
                out[frame_index, b] = 20.0 * math.log10(peak / valley)
    return out


def ref_spectral_contrast(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    x = ctx.selected_mono(params)
    fft, hop = _frame_grid(x, params)
    n_bands = int(entry["options"].get("nBands", 6))
    matrix = _spectral_contrast(x, fft, hop, ctx.sr, n_bands)
    return _matrix_summary_checks(
        ctx,
        entry,
        matrix,
        True,
        atol=0.75,
        extra=[ak("result.values", matrix.reshape(-1).tolist(), atol=0.75)],
    )

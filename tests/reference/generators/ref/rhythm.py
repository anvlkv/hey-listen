"""Cross-check references for the rhythm tools (onsets, tempo, downbeats)."""

from __future__ import annotations

import math

import numpy as np

from .common import (
    MAX_RHYTHM_FRAMES,
    Context,
    _frame_grid,
    _pad_to_fft,
    _round_half_away,
    _stft_rfft,
    ck,
    lk,
    sk,
    tk,
    window_start_check,
)


def _onset_envelope_l2(x: np.ndarray, fft: int, hop: int, sr: int) -> list[float]:
    padded = _pad_to_fft(x, fft)
    frames = _stft_rfft(padded, fft, hop, "hann")
    values = [0.0] * len(frames)
    for index in range(1, len(frames)):
        diff = np.abs(frames[index]) - np.abs(frames[index - 1])
        values[index] = float(np.sqrt(np.sum(np.maximum(diff, 0.0) ** 2)))
    return values


def _onset_strength_l1(x: np.ndarray, fft: int, hop: int) -> list[float]:
    padded = _pad_to_fft(x, fft)
    frames = _stft_rfft(padded, fft, hop, "hann")
    values: list[float] = []
    prev = np.zeros(fft // 2 + 1, dtype=np.float64)
    for frame in frames:
        mag = np.abs(frame)
        values.append(float(np.sum(np.maximum(mag - prev, 0.0))))
        prev = mag
    return values


def _pick_onset_peaks(values: list[float], adaptive: int, min_inter: int, delta: float) -> list[int]:
    n = len(values)
    if n < 3:
        return []
    half = adaptive // 2
    peaks: list[int] = []
    last = 0
    for i in range(1, n - 1):
        if values[i] <= values[i - 1] or values[i] <= values[i + 1]:
            continue
        if peaks and i - last < min_inter:
            continue
        start = max(0, i - half)
        end = min(n, i + half + 1)
        window = sorted(values[start:end])
        median = window[len(window) // 2]
        if values[i] > median + delta:
            peaks.append(i)
            last = i
    return peaks


def _rhythm_grid(ctx: Context, entry: dict) -> tuple[np.ndarray, int, int, int]:
    x = ctx.selected_mono(entry["params"])
    fft, hop = _frame_grid(x, entry["params"])
    env_hop = max(hop, max(1, math.ceil(len(x) / MAX_RHYTHM_FRAMES)))
    return x, fft, hop, env_hop


def ref_onsets(ctx: Context, entry: dict) -> list[dict]:
    x, fft, hop, env_hop = _rhythm_grid(ctx, entry)
    strength = _onset_strength_l1(x, fft, hop)
    peaks = _pick_onset_peaks(strength, 11, 8, 0.05)
    times = [ctx.start_time + peak * hop / ctx.sr for peak in peaks]
    env = _onset_envelope_l2(x, fft, env_hop, ctx.sr)
    summary_peak = (
        ctx.start_time + float(np.argmax(env)) * env_hop / ctx.sr if env else 0.0
    )
    return [
        tk("result.onsetTimes", times, jitter_hops=1.0, atol_seconds=0.02),
        sk("onsetCount", len(times), atol=0),
        lk("result.onsetStrength", len(env)),
        sk("strongestOnset", summary_peak, atol=env_hop / ctx.sr),
        ck("result.hopSize", env_hop, atol=0),
        ck("result.bpm", 0.0, atol=0),
        ck("result.confidence", 0.0, atol=0),
    ] + window_start_check(ctx)


def ref_tempo(ctx: Context, entry: dict) -> list[dict]:
    import librosa

    x, fft, hop, env_hop = _rhythm_grid(ctx, entry)
    strength = _onset_strength_l1(x, fft, hop)
    onset_frames = _pick_onset_peaks(strength, 11, 8, 0.05)
    beat_times: list[float] = []
    bpm = 0.0
    confidence = 0.0
    if len(onset_frames) >= 2:
        hop_secs = hop / ctx.sr
        iois = [onset_frames[i + 1] - onset_frames[i] for i in range(len(onset_frames) - 1)]
        histogram = np.zeros(201, dtype=np.float64)
        for ioi in iois:
            ioi_secs = ioi * hop_secs
            if ioi_secs < 1e-6:
                continue
            raw_bpm = 60.0 / ioi_secs
            if 40.0 <= raw_bpm <= 240.0:
                histogram[min(int(_round_half_away(raw_bpm - 40.0)), 200)] += 1.0
            for mult in (0.5, 2.0):
                harmonic = raw_bpm * mult
                if 40.0 <= harmonic <= 240.0:
                    histogram[min(int(_round_half_away(harmonic - 40.0)), 200)] += 0.5
        best_bin = int(np.argmax(histogram))
        best_count = float(histogram[best_bin])
        if best_count >= 1.0:
            bpm = 40.0 + best_bin
            total = float(histogram.sum())
            confidence = best_count / total if total > 0 else 0.0
            period_secs = 60.0 / bpm
            period_frames = _round_half_away(period_secs / hop_secs)
            n_frames = len(strength)
            best_phase = 0
            best_score = -math.inf
            if period_frames > 0:
                for phi in range(min(period_frames, n_frames)):
                    score = sum(
                        strength[phi + k * period_frames]
                        for k in range((n_frames - phi + period_frames - 1) // period_frames)
                        if phi + k * period_frames < n_frames
                    )
                    if score > best_score:
                        best_score = score
                        best_phase = phi
                total_dur = n_frames * hop_secs
                k = 0
                while (best_phase + k * period_frames) * hop_secs < total_dur:
                    beat_times.append(
                        ctx.start_time + (best_phase + k * period_frames) * hop_secs
                    )
                    k += 1
    # Independent cross-check of the tempo value with librosa's beat tracker.
    librosa_tempo, _ = librosa.beat.beat_track(y=x, sr=ctx.sr, hop_length=hop)
    librosa_tempo = float(np.atleast_1d(librosa_tempo)[0])
    if librosa_tempo > 0 and abs(librosa_tempo - bpm) > 5.0:
        raise AssertionError(
            f"tempo reference disagrees with librosa on {ctx.fixture['name']}: "
            f"{bpm:.2f} vs {librosa_tempo:.2f}"
        )
    return [
        sk("bpm", bpm, atol=3.0),
        ck("result.bpm", bpm, atol=3.0),
        sk("confidence", confidence * 100.0, atol=10.0),
        sk("beatCount", len(beat_times), atol=0),
        tk("result.beatTimes", beat_times, jitter_hops=1.5),
        ck("result.hopSize", env_hop, atol=0),
        lk("result.onsetStrength", len(_onset_envelope_l2(x, fft, env_hop, ctx.sr))),
    ] + window_start_check(ctx)


def ref_downbeats(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    options = entry["options"]
    x = ctx.selected_mono(params)
    fft, hop = _frame_grid(x, params)
    strength = _onset_strength_l1(x, fft, hop)
    onset_frames = _pick_onset_peaks(strength, 11, 8, 0.05)
    hop_secs = hop / ctx.sr
    beat_times: list[float] = []
    bpm = 0.0
    if len(onset_frames) >= 2:
        iois = [onset_frames[i + 1] - onset_frames[i] for i in range(len(onset_frames) - 1)]
        histogram = np.zeros(201, dtype=np.float64)
        for ioi in iois:
            ioi_secs = ioi * hop_secs
            if ioi_secs < 1e-6:
                continue
            raw_bpm = 60.0 / ioi_secs
            if 40.0 <= raw_bpm <= 240.0:
                histogram[min(int(_round_half_away(raw_bpm - 40.0)), 200)] += 1.0
            for mult in (0.5, 2.0):
                harmonic = raw_bpm * mult
                if 40.0 <= harmonic <= 240.0:
                    histogram[min(int(_round_half_away(harmonic - 40.0)), 200)] += 0.5
        best_bin = int(np.argmax(histogram))
        if float(histogram[best_bin]) >= 1.0:
            bpm = 40.0 + best_bin
            period_frames = _round_half_away((60.0 / bpm) / hop_secs)
            n_frames = len(strength)
            if period_frames > 0:
                best_phase = 0
                best_score = -math.inf
                for phi in range(min(period_frames, n_frames)):
                    score = sum(
                        strength[phi + k * period_frames]
                        for k in range((n_frames - phi + period_frames - 1) // period_frames)
                        if phi + k * period_frames < n_frames
                    )
                    if score > best_score:
                        best_score = score
                        best_phase = phi
                total_dur = n_frames * hop_secs
                k = 0
                while (best_phase + k * period_frames) * hop_secs < total_dur:
                    beat_times.append((best_phase + k * period_frames) * hop_secs)
                    k += 1
    bar_length = int(max(2, min(12, int(options.get("barLength", 4)))))
    candidates = beat_times[::bar_length] if bar_length > 0 else []
    selected: list[float] = []
    if beat_times and bpm > 0 and candidates:
        frame_size = 1 << (max(ctx.sr // 20, 1024) - 1).bit_length()
        half_frame = frame_size // 2
        bass_bins = max(frame_size // 8, 1)
        energies: list[float] = []
        for t_secs in candidates:
            center = int(t_secs * ctx.sr)
            start = max(center - half_frame, 0)
            end = min(start + frame_size, len(x))
            if start >= end:
                energies.append(0.0)
                continue
            actual_bass = min(bass_bins, end - start)
            if actual_bass == 0:
                energies.append(0.0)
                continue
            segment = x[start : start + actual_bass]
            energies.append(float(np.mean(segment * segment)))
        mean_energy = sum(energies) / len(energies) if energies else 0.0
        if mean_energy >= 1e-12:
            selected = [
                t for t, energy in zip(candidates, energies) if energy / mean_energy > 1.0
            ]
    return [
        sk("bpm", bpm, atol=2.0),
        ck("result.bpm", bpm, atol=2.0),
        sk("beatCount", len(beat_times), atol=0),
        tk("result.beatTimes", [t + ctx.start_time for t in beat_times], jitter_hops=1.5),
        tk("result.downbeatTimes", [t + ctx.start_time for t in selected], jitter_hops=1.5),
    ] + window_start_check(ctx)

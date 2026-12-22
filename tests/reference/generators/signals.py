"""Deterministic signal writers for the M47 reference suite.

Each generator takes its creation parameters from the manifest spec and returns a
float array (`(frames,)` or `(frames, channels)`). Everything is seeded or formulaic, so
a regeneration produces byte-identical fixtures (and the committed manifest/golden stay
in sync).
"""

from __future__ import annotations

import numpy as np
import soundfile as sf
from scipy import signal


def _time(sample_rate: int, duration: float) -> np.ndarray:
    return np.arange(int(round(sample_rate * duration)), dtype=np.float64) / sample_rate


def pure_sine(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    t = _time(sr, float(spec["duration"]))
    frequency = float(spec["frequencyHz"])
    amplitude = float(spec["amplitude"])
    phase = float(spec.get("phaseRad", 0.0))
    return amplitude * np.sin(2.0 * np.pi * frequency * t + phase)


def constant(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    duration = float(spec["duration"])
    frames = int(round(sr * duration))
    return np.full(frames, float(spec["level"]), dtype=np.float64)


def linear_chirp(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    duration = float(spec["duration"])
    t = _time(sr, duration)
    f0 = float(spec["startHz"])
    f1 = float(spec["endHz"])
    amplitude = float(spec["amplitude"])
    phase = 2.0 * np.pi * (f0 * t + (f1 - f0) * t * t / (2.0 * duration))
    return amplitude * np.sin(phase)


def log_chirp(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    duration = float(spec["duration"])
    t = _time(sr, duration)
    f0 = float(spec["startHz"])
    f1 = float(spec["endHz"])
    amplitude = float(spec["amplitude"])
    ratio = f1 / f0
    phase = 2.0 * np.pi * f0 * duration / np.log(ratio) * (ratio ** (t / duration) - 1.0)
    return amplitude * np.sin(phase)


def _normalize(samples: np.ndarray, amplitude: float) -> np.ndarray:
    peak = float(np.max(np.abs(samples)))
    if peak == 0.0:
        return samples
    return samples / peak * amplitude


def white_noise(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    frames = int(round(sr * float(spec["duration"])))
    rng = np.random.default_rng(int(spec["seed"]))
    return _normalize(rng.standard_normal(frames), float(spec["amplitude"]))


def band_noise(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    frames = int(round(sr * float(spec["duration"])))
    rng = np.random.default_rng(int(spec["seed"]))
    raw = rng.standard_normal(frames)
    low = float(spec["lowHz"])
    high = float(spec["highHz"])
    sos = signal.butter(
        int(spec.get("order", 4)),
        [low, high],
        btype="bandpass",
        fs=sr,
        output="sos",
    )
    return _normalize(signal.sosfilt(sos, raw), float(spec["amplitude"]))


def am_tone(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    t = _time(sr, float(spec["duration"]))
    carrier = float(spec["carrierHz"])
    rate = float(spec["modRateHz"])
    depth = float(spec["depth"])
    amplitude = float(spec["amplitude"])
    envelope = 1.0 + depth * np.sin(2.0 * np.pi * rate * t)
    return amplitude * envelope * np.sin(2.0 * np.pi * carrier * t)


def fm_tone(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    t = _time(sr, float(spec["duration"]))
    carrier = float(spec["carrierHz"])
    rate = float(spec["modRateHz"])
    deviation = float(spec["deviationHz"])
    amplitude = float(spec["amplitude"])
    phase = 2.0 * np.pi * carrier * t - (deviation / rate) * np.cos(2.0 * np.pi * rate * t)
    return amplitude * np.sin(phase)


def harmonic_mixture(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    t = _time(sr, float(spec["duration"]))
    fundamental = float(spec["fundamentalHz"])
    amplitude = float(spec["amplitude"])
    partials = spec["partials"]
    out = np.zeros_like(t)
    for partial in partials:
        harmonic = int(partial["harmonic"])
        ratio = float(partial["amplitudeRatio"])
        out += ratio * np.sin(2.0 * np.pi * fundamental * harmonic * t)
    return amplitude * out


def _click(sample_rate: int, amplitude: float, duration_ms: float, decay_ms: float, hz: float) -> np.ndarray:
    length = max(1, int(round(sample_rate * duration_ms / 1000.0)))
    t = np.arange(length, dtype=np.float64) / sample_rate
    decay = max(1e-6, decay_ms / 1000.0)
    return amplitude * np.exp(-t / decay) * np.sin(2.0 * np.pi * hz * t)


def click_train(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    duration = float(spec["duration"])
    frames = int(round(sr * duration))
    out = np.zeros(frames, dtype=np.float64)
    click = _click(
        sr,
        float(spec["amplitude"]),
        float(spec.get("clickMs", 2.0)),
        float(spec.get("decayMs", 0.7)),
        float(spec.get("clickHz", 1000.0)),
    )
    interval = float(spec["intervalSecs"])
    index = 0
    while index * interval < duration:
        start = int(round(index * interval * sr))
        end = min(frames, start + len(click))
        if end > start:
            out[start:end] += click[: end - start]
        index += 1
    return out


def click_track(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    duration = float(spec["duration"])
    frames = int(round(sr * duration))
    out = np.zeros(frames, dtype=np.float64)
    bpm = float(spec["bpm"])
    beats_per_bar = int(spec.get("beatsPerBar", 4))
    beat_interval = 60.0 / bpm
    beat_click = _click(
        sr,
        float(spec.get("beatAmplitude", 0.5)),
        float(spec.get("clickMs", 5.0)),
        float(spec.get("decayMs", 1.5)),
        float(spec.get("clickHz", 1000.0)),
    )
    accent_click = _click(
        sr,
        float(spec.get("accentAmplitude", 0.9)),
        float(spec.get("clickMs", 5.0)),
        float(spec.get("decayMs", 1.5)),
        float(spec.get("clickHz", 1000.0)),
    )
    index = 0
    while index * beat_interval < duration:
        click = accent_click if index % beats_per_bar == 0 else beat_click
        start = int(round(index * beat_interval * sr))
        end = min(frames, start + len(click))
        if end > start:
            out[start:end] += click[: end - start]
        index += 1
    return out


def bass_click_track(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    duration = float(spec["duration"])
    frames = int(round(sr * duration))
    t = np.arange(frames, dtype=np.float64) / sr
    out = np.zeros(frames, dtype=np.float64)
    bpm = float(spec["bpm"])
    beats_per_bar = int(spec.get("beatsPerBar", 4))
    bar_secs = beats_per_bar * 60.0 / bpm
    bass_hz = float(spec.get("bassHz", 100.0))
    first_bar = float(spec.get("bassAmplitudeFirstBar", 0.4))
    other_bars = float(spec.get("bassAmplitudeOtherBars", 0.1))
    amplitude = np.where(t < bar_secs, first_bar, other_bars)
    out += amplitude * np.sin(2.0 * np.pi * bass_hz * t)
    beat_interval = 60.0 / bpm
    start_secs = float(spec.get("startSecs", 0.1))
    beat_click = _click(
        sr,
        float(spec.get("beatAmplitude", 0.5)),
        float(spec.get("clickMs", 5.0)),
        float(spec.get("decayMs", 1.5)),
        float(spec.get("clickHz", 1000.0)),
    )
    accent_click = _click(
        sr,
        float(spec.get("accentAmplitude", 0.9)),
        float(spec.get("clickMs", 5.0)),
        float(spec.get("decayMs", 1.5)),
        float(spec.get("clickHz", 1000.0)),
    )
    index = 0
    while start_secs + index * beat_interval < duration:
        click = accent_click if index % beats_per_bar == 0 else beat_click
        start = int(round((start_secs + index * beat_interval) * sr))
        end = min(frames, start + len(click))
        if end > start:
            out[start:end] += click[: end - start]
        index += 1
    return out


def impulse(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    duration = float(spec["duration"])
    frames = int(round(sr * duration))
    amplitude = float(spec.get("amplitude", 1.0))
    channels = int(spec.get("channels", 1))
    if channels == 1:
        out = np.zeros(frames, dtype=np.float64)
        for sample in spec.get("samples", []):
            index = int(sample)
            if 0 <= index < frames:
                out[index] += amplitude
        return out
    if channels == 2:
        left = np.zeros(frames, dtype=np.float64)
        right = np.zeros(frames, dtype=np.float64)
        left_amplitude = float(spec.get("leftAmplitude", amplitude))
        right_amplitude = float(spec.get("rightAmplitude", amplitude))
        for sample in spec.get("leftSamples", []):
            index = int(sample)
            if 0 <= index < frames:
                left[index] += left_amplitude
        for sample in spec.get("rightSamples", []):
            index = int(sample)
            if 0 <= index < frames:
                right[index] += right_amplitude
        return np.stack([left, right], axis=1)
    raise ValueError(f"impulse supports 1 or 2 channels, got {channels}")


def am_burst(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    duration = float(spec["duration"])
    frames = int(round(sr * duration))
    t = np.arange(frames, dtype=np.float64) / sr
    start = float(spec["startSecs"])
    end = float(spec["endSecs"])
    carrier = float(spec["carrierHz"])
    rate = float(spec["modRateHz"])
    depth = float(spec["depth"])
    amplitude = float(spec["amplitude"])
    envelope = 1.0 + depth * np.sin(2.0 * np.pi * rate * t)
    tone = amplitude * envelope * np.sin(2.0 * np.pi * carrier * t)
    return np.where((t >= start) & (t < end), tone, 0.0)


def tone_burst(spec: dict) -> np.ndarray:
    """A steady tone inside a source-seconds interval, silence outside."""
    sr = int(spec["sampleRate"])
    duration = float(spec["duration"])
    frames = int(round(sr * duration))
    t = np.arange(frames, dtype=np.float64) / sr
    carrier = float(spec["carrierHz"])
    amplitude = float(spec["amplitude"])
    start = float(spec["startSecs"])
    end = float(spec["endSecs"])
    tone = amplitude * np.sin(2.0 * np.pi * carrier * t)
    return np.where((t >= start) & (t < end), tone, 0.0)


def two_tone(spec: dict) -> np.ndarray:
    """Sum of explicit sinusoidal components (frequency/amplitude/phase)."""
    sr = int(spec["sampleRate"])
    t = _time(sr, float(spec["duration"]))
    out = np.zeros_like(t)
    for tone in spec["tones"]:
        frequency = float(tone["frequencyHz"])
        amplitude = float(tone["amplitude"])
        phase = float(tone.get("phaseRad", 0.0))
        out += amplitude * np.sin(2.0 * np.pi * frequency * t + phase)
    return out


def stereo_pair(spec: dict) -> np.ndarray:
    sr = int(spec["sampleRate"])
    t = _time(sr, float(spec["duration"]))
    frequency = float(spec["frequencyHz"])
    amplitude = float(spec["amplitude"])
    left = amplitude * np.sin(2.0 * np.pi * frequency * t)
    mode = spec["mode"]
    if mode == "in_phase":
        right = left
    elif mode == "out_of_phase":
        right = -left
    else:
        raise ValueError(f"unknown stereo mode: {mode}")
    return np.stack([left, right], axis=1)


def stereo_channels(spec: dict) -> np.ndarray:
    """Independent per-channel tones (different frequency / amplitude / phase)."""
    sr = int(spec["sampleRate"])
    t = _time(sr, float(spec["duration"]))
    sides = []
    for side in ("left", "right"):
        frequency = float(spec[f"{side}FrequencyHz"])
        amplitude = float(spec[f"{side}Amplitude"])
        phase = float(spec.get(f"{side}PhaseRad", 0.0))
        sides.append(amplitude * np.sin(2.0 * np.pi * frequency * t + phase))
    if spec.get("rightInvert"):
        sides[1] = -sides[0]
    return np.stack(sides, axis=1)


GENERATORS = {
    "pure_sine": pure_sine,
    "constant": constant,
    "linear_chirp": linear_chirp,
    "log_chirp": log_chirp,
    "white_noise": white_noise,
    "band_noise": band_noise,
    "am_tone": am_tone,
    "fm_tone": fm_tone,
    "harmonic_mixture": harmonic_mixture,
    "click_train": click_train,
    "click_track": click_track,
    "bass_click_track": bass_click_track,
    "stereo_pair": stereo_pair,
    "stereo_channels": stereo_channels,
    "impulse": impulse,
    "am_burst": am_burst,
    "tone_burst": tone_burst,
    "two_tone": two_tone,
}


def generate(spec: dict) -> np.ndarray:
    generator = GENERATORS[spec["generator"]]
    return np.asarray(generator(spec), dtype=np.float64)


def write_fixture(path, spec: dict) -> np.ndarray:
    samples = generate(spec)
    path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(path), samples, int(spec["sampleRate"]), subtype="PCM_16")
    return samples

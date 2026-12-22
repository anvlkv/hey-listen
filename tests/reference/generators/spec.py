"""Shared manifest building blocks: the default params and the analysis entry helper.

Kept apart from `manifest.py` and `fixtures.py` so the fixture table can build its
analysis entries without a circular import.
"""

from __future__ import annotations

from copy import deepcopy

# The shared params every analysis records explicitly, so the harness never relies on
# an engine default (window, hop, channel, band).
DEFAULT_PARAMS = {
    "fftSize": 2048,
    "hop": 0.25,
    "randomizedOverlap": False,
    "windowFn": "hann",
    "channel": None,
    "resampleTo": None,
    "freqMinHz": 0.0,
    "freqMaxHz": 0.0,
}


def params(**overrides) -> dict:
    merged = deepcopy(DEFAULT_PARAMS)
    merged.update(overrides)
    return merged


def analysis(
    tool: str,
    tier: str,
    options: dict | None = None,
    *,
    id: str | None = None,
    window: dict | None = None,
    filter: str | None = None,
    **param_overrides,
) -> dict:
    """One manifest analysis entry.

    `id` defaults to the tool so existing golden keys do not move; an explicit id lets
    one fixture carry several window/resample/filter variants of the same tool.
    `window` is a source-seconds `{start, end}` interval; `filter` is either a committed
    graph path (relative to `tests/reference/`) or an inline DOT string.
    """
    entry = {
        "id": id or tool,
        "tool": tool,
        "tier": tier,
        "params": params(**param_overrides),
        "options": options or {},
    }
    if window is not None:
        entry["window"] = dict(window)
    if filter is not None:
        entry["filter"] = filter
    return entry


HARMONIC_PARTIALS = [
    {"harmonic": 1, "amplitudeRatio": 1.0},
    {"harmonic": 2, "amplitudeRatio": 0.5},
    {"harmonic": 3, "amplitudeRatio": 0.25},
    {"harmonic": 4, "amplitudeRatio": 0.125},
    {"harmonic": 5, "amplitudeRatio": 0.0625},
]

QUIET_AMPLITUDE = 10.0 ** (-34.0 / 20.0)

# Committed filter-graph fixtures (one definition each, shared by golden + tests).
FILTER_GAIN_HALF = "filters/gain_half.dot"
FILTER_LOWPOLE_1K = "filters/lowpole_1k.dot"
FILTER_STEREO_SPLIT = "filters/stereo_split.dot"
FILTER_LOWPOLE_LEFT = "filters/lowpole_left.dot"

# What each tiered analyzer's golden values were independently checked against (M47.B).
# Exposed in the manifest so the landing can render "checked against" from the same
# single source; `test_tiers.py` asserts this covers every exact/cross-check analyzer.
REFERENCE_SOURCE = {
    # Exact tier: analytic definitions over the samples.
    "waveform": "Analytic definition (samples)",
    "levels": "Analytic definition (samples)",
    "spectrum": "Analytic definition (FFT bins)",
    "zeroCrossingRate": "Analytic definition (sign changes)",
    "spatial": "Analytic definition (mid/side, correlation)",
    # Cross-check tier: independent implementations.
    "frameRms": "NumPy (RMS per 10 ms frame)",
    "spectralCentroid": "NumPy (magnitude-weighted centroid)",
    "spectralFlux": "NumPy (half-wave spectral flux)",
    "spectralRolloff": "NumPy (cumulative-energy rolloff)",
    "spectralFlatness": "NumPy (geometric/arithmetic mean)",
    "spectralBandwidth": "NumPy (power-weighted std dev)",
    "spectralEntropy": "NumPy (Shannon entropy)",
    "spectralCrest": "NumPy (peak-to-mean power)",
    "spectrogram": "NumPy (STFT magnitude, dB)",
    "melSpectrogram": "NumPy (Mel filterbank + log)",
    "mfcc": "NumPy (DCT of log-Mel energies)",
    "chromagram": "NumPy (pitch-class folding)",
    "spectralContrast": "NumPy (band peak/valley contrast)",
    "pitchYin": "librosa.yin",
    "pitchPyin": "librosa.pyin",
    "pitchAutocorr": "NumPy autocorrelation tracker",
    "tempo": "librosa.beat.beat_track",
    "onsets": "NumPy onset strength + peak picking",
    "downbeats": "NumPy bar-energy heuristic",
    "loudnessIntegrated": "pyloudnorm DeMan (ITU-R BS.1770-4)",
    "loudnessMomentary": "SciPy K-weighted 400 ms blocks",
    "loudnessRange": "SciPy K-weighted blocks + EBU R128 LRA",
}

"""Known-pulse and AM-burst fixture definitions (M50.B).

Kept apart from `fixtures.py` so both modules stay inside the source-size budget.
Every fixture is deterministic and formulaic; the creation parameters are explicit so
the time-grid expectations can be derived from `parameters` alone.
"""

from __future__ import annotations

from .spec import FILTER_GAIN_HALF, FILTER_LOWPOLE_1K, analysis

SR = 48000
ALIGNED = {"start": 0.125, "end": 0.875}
UNALIGNED = {"start": 0.12345, "end": 0.87345}
MIDDLE = {"start": 0.25, "end": 0.75}
NEAR_START = {"start": 0.49, "end": 0.9}
NEAR_END = {"start": 0.1, "end": 0.51}
PAIR_A = {"start": 0.0, "end": 0.5}
PAIR_B = {"start": 0.5, "end": 1.0}
BURST_ALIGNED = {"start": 0.5, "end": 1.5}
BURST_UNALIGNED = {"start": 0.12345, "end": 1.87345}


def _impulse_fixture(name: str, samples: list[int], duration: float = 1.0,
                     analyses: list[dict] | None = None) -> dict:
    return {
        "name": name,
        "generator": "impulse",
        "sampleRate": SR,
        "channels": 1,
        "duration": duration,
        "parameters": {"samples": list(samples), "amplitude": 0.8},
        "analyses": analyses or [],
    }


def _stereo_impulse_fixture(
    name: str, left: list[int], right: list[int], analyses: list[dict] | None = None
) -> dict:
    return {
        "name": name,
        "generator": "impulse",
        "sampleRate": SR,
        "channels": 2,
        "duration": 1.0,
        "parameters": {
            "leftSamples": list(left),
            "rightSamples": list(right),
            "amplitude": 0.8,
        },
        "analyses": analyses or [],
    }


def _burst_fixture(name: str, mod_rate: float, analyses: list[dict] | None = None) -> dict:
    return {
        "name": name,
        "generator": "am_burst",
        "sampleRate": SR,
        "channels": 1,
        "duration": 2.0,
        "parameters": {
            "carrierHz": 1000.0,
            "modRateHz": mod_rate,
            "depth": 1.0,
            "startSecs": 0.5,
            "endSecs": 1.5,
            "amplitude": 0.4,
        },
        "analyses": analyses or [],
    }


PULSE_AT_ZERO = _impulse_fixture(
    "pulse_at_zero",
    [0],
    analyses=[
        analysis("levels", "exact"),
        analysis("waveform", "exact"),
        analysis("zeroCrossingRate", "exact"),
        analysis("frameRms", "cross-check"),
        analysis("spectralCentroid", "cross-check"),
        analysis("levels", "exact", id="levels_window", window=ALIGNED),
        # A window the Timeline's 2-decimal numeric fields can express exactly (0.125
        # rounds to 0.13 in `m:ss.ss`), for the UI windowed-levels E2E case.
        analysis("levels", "exact", id="levels_window_mid", window=MIDDLE),
        analysis("frameRms", "cross-check", id="frameRms_unaligned", window=UNALIGNED),
    ],
)

PULSE_INTERIOR = _impulse_fixture(
    "pulse_interior",
    [24000],
    analyses=[
        analysis("levels", "exact"),
        analysis("waveform", "exact"),
        analysis("zeroCrossingRate", "exact"),
        analysis("frameRms", "cross-check"),
        analysis("frameRms", "cross-check", id="frameRms_window", window=MIDDLE),
        analysis("frameRms", "cross-check", id="frameRms_near_start", window=NEAR_START),
        analysis("frameRms", "cross-check", id="frameRms_near_end", window=NEAR_END),
        analysis("frameRms", "cross-check", id="frameRms_unaligned", window=UNALIGNED),
        analysis(
            "frameRms",
            "cross-check",
            id="frameRms_hop_ms",
            options={"frameMs": 10.0, "hopMs": 10.0},
        ),
        analysis("spectralCentroid", "cross-check"),
        analysis("spectralCentroid", "cross-check", id="spectralCentroid_window", window=MIDDLE),
        analysis("spectralFlux", "cross-check"),
        analysis("spectralFlux", "cross-check", id="spectralFlux_unaligned", window=UNALIGNED),
        analysis("spectralRolloff", "cross-check"),
        analysis("spectralFlatness", "cross-check"),
        analysis("spectralBandwidth", "cross-check"),
        analysis("spectralEntropy", "cross-check"),
        analysis("spectralCrest", "cross-check"),
        analysis("levels", "exact", id="levels_resample_24000", resampleTo=24000),
        analysis("levels", "exact", id="levels_resample_44100", resampleTo=44100),
        analysis("levels", "exact", id="levels_resample_22050", resampleTo=22050),
        analysis(
            "frameRms",
            "cross-check",
            id="frameRms_resample_24000",
            resampleTo=24000,
        ),
        analysis("melSpectrogram", "cross-check"),
        analysis("mfcc", "cross-check"),
        analysis("chromagram", "cross-check"),
    ],
)

PULSE_OFFGRID = _impulse_fixture(
    "pulse_offgrid",
    [24037],
    analyses=[
        analysis("levels", "exact"),
        analysis("waveform", "exact"),
        analysis("zeroCrossingRate", "exact"),
        analysis("frameRms", "cross-check"),
        analysis("frameRms", "cross-check", id="frameRms_window", window=MIDDLE),
        analysis("frameRms", "cross-check", id="frameRms_unaligned", window=UNALIGNED),
        analysis(
            "frameRms",
            "cross-check",
            id="frameRms_hop_ms",
            options={"frameMs": 10.0, "hopMs": 10.0},
        ),
        analysis("spectralCentroid", "cross-check"),
        analysis("spectralCentroid", "cross-check", id="spectralCentroid_fft1024", fftSize=1024),
        analysis("spectralCentroid", "cross-check", id="spectralCentroid_fft4096", fftSize=4096),
        analysis("spectralFlux", "cross-check"),
        analysis("spectralRolloff", "cross-check"),
        analysis("spectralFlatness", "cross-check"),
        analysis("spectralBandwidth", "cross-check"),
        analysis("spectralEntropy", "cross-check"),
        analysis("spectralCrest", "cross-check"),
    ],
)

PULSE_PRE_WINDOW = _impulse_fixture(
    "pulse_pre_window",
    [5925],
    analyses=[
        analysis("levels", "exact", id="levels_pre_window", window=UNALIGNED),
        analysis("waveform", "exact", id="waveform_pre_window", window=UNALIGNED),
        analysis("frameRms", "cross-check", id="frameRms_pre_window", window=UNALIGNED),
        analysis(
            "spectralCentroid", "cross-check", id="spectralCentroid_pre_window", window=UNALIGNED
        ),
    ],
)

PULSE_PAIR = _impulse_fixture(
    "pulse_pair_48000",
    [12000, 36000],
    analyses=[
        analysis("levels", "exact"),
        analysis("waveform", "exact"),
        analysis("zeroCrossingRate", "exact"),
        analysis("frameRms", "cross-check"),
        analysis("frameRms", "cross-check", id="frameRms_pair_a", window=PAIR_A),
        analysis("frameRms", "cross-check", id="frameRms_pair_b", window=PAIR_B),
        analysis("spectralFlux", "cross-check"),
        analysis("onsets", "cross-check"),
    ],
)

PULSE_STEREO = _stereo_impulse_fixture(
    "pulse_stereo",
    [24000],
    [24000],
    analyses=[
        analysis("spatial", "exact"),
        analysis("spatial", "exact", id="spatial_window", window=MIDDLE),
        analysis("levels", "exact"),
        analysis("waveform", "exact"),
        analysis("frameRms", "cross-check"),
    ],
)

PULSE_STEREO_SHIFTED = _stereo_impulse_fixture(
    "pulse_stereo_shifted",
    [24000],
    [24480],
    analyses=[
        analysis("spatial", "exact"),
        analysis("spatial", "exact", id="spatial_window", window=MIDDLE),
        analysis("spatial", "exact", id="spatial_gain_half", filter=FILTER_GAIN_HALF),
        analysis(
            "spatial",
            "exact",
            id="spatial_lowpole_window",
            filter=FILTER_LOWPOLE_1K,
            window=MIDDLE,
        ),
    ],
)

PULSE_STEREO_LEFT = _stereo_impulse_fixture(
    "pulse_stereo_left",
    [24000],
    [],
    analyses=[
        analysis("spatial", "exact"),
        analysis("spatial", "exact", id="spatial_gain_half", filter=FILTER_GAIN_HALF),
        analysis("spatial", "exact", id="spatial_lowpole", filter=FILTER_LOWPOLE_1K),
    ],
)

PULSE_AM_70HZ = _burst_fixture(
    "pulse_am_70hz",
    70.0,
    analyses=[
        analysis("levels", "exact"),
        analysis("waveform", "exact"),
        analysis("zeroCrossingRate", "exact"),
        analysis("spectrum", "exact"),
        analysis("frameRms", "cross-check"),
        analysis("frameRms", "cross-check", id="frameRms_window", window=BURST_ALIGNED),
        analysis("frameRms", "cross-check", id="frameRms_unaligned", window=BURST_UNALIGNED),
        analysis("spectrogram", "cross-check"),
        analysis("spectrogram", "cross-check", id="spectrogram_window", window=BURST_ALIGNED),
        analysis("spectralCentroid", "cross-check"),
        analysis(
            "spectralCentroid", "cross-check", id="spectralCentroid_window", window=BURST_ALIGNED
        ),
        analysis("spectralFlux", "cross-check"),
        analysis("spectralRolloff", "cross-check"),
        analysis("spectralFlatness", "cross-check"),
        analysis("spectralBandwidth", "cross-check"),
        analysis("spectralEntropy", "cross-check"),
        analysis("spectralCrest", "cross-check"),
        analysis("melSpectrogram", "cross-check"),
        analysis("mfcc", "cross-check"),
        analysis("chromagram", "cross-check"),
        analysis("spectralContrast", "cross-check"),
    ],
)

PULSE_AM_4HZ = _burst_fixture(
    "pulse_am_4hz",
    4.0,
    analyses=[
        analysis("levels", "exact"),
        analysis("waveform", "exact"),
        analysis("zeroCrossingRate", "exact"),
        analysis("spectrum", "exact"),
        analysis("frameRms", "cross-check"),
        analysis("frameRms", "cross-check", id="frameRms_window", window=BURST_ALIGNED),
        analysis("frameRms", "cross-check", id="frameRms_unaligned", window=BURST_UNALIGNED),
        analysis("spectrogram", "cross-check"),
        analysis("spectralCentroid", "cross-check"),
        analysis("spectralFlux", "cross-check"),
        analysis("spectralRolloff", "cross-check"),
        analysis("spectralFlatness", "cross-check"),
        analysis("spectralBandwidth", "cross-check"),
        analysis("spectralEntropy", "cross-check"),
        analysis("spectralCrest", "cross-check"),
        analysis("pitchYin", "cross-check"),
        analysis("pitchPyin", "cross-check"),
        analysis("pitchAutocorr", "cross-check"),
        analysis("loudnessIntegrated", "cross-check"),
        analysis("loudnessMomentary", "cross-check"),
        analysis("loudnessRange", "cross-check"),
    ],
)

PULSE_FIXTURES = [
    PULSE_AT_ZERO,
    PULSE_INTERIOR,
    PULSE_OFFGRID,
    PULSE_PRE_WINDOW,
    PULSE_PAIR,
    PULSE_STEREO,
    PULSE_STEREO_SHIFTED,
    PULSE_STEREO_LEFT,
    PULSE_AM_70HZ,
    PULSE_AM_4HZ,
]

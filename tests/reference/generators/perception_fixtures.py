"""Perception benchmark fixture definitions (M50.D).

Every fixture is deterministic and formulaic, with its creation parameters and the
calibration convention explicit so an independent reference can compute the physical
(RMS dB SPL) level from the manifest alone. The first two fixtures are a deliberate
calibration pair for the same 1 kHz tone: `perception_cal_documented` sets
`calibrationDbSpl` under the documented "dB SPL of a full-scale sine" reading and
`perception_cal_rms` under the standard RMS reading (digital RMS 1.0 maps to the
calibration level). Both expose the same 3.01 dB difference between a full-scale
sine's peak and RMS.
"""

from __future__ import annotations

import math

import numpy as np

from .spec import HARMONIC_PARTIALS, analysis

SR = 48000
TARGET_SPL = 60.0
ANALYSIS_WINDOW = {"start": 0.5, "end": 1.5}
MID_WINDOW = {"start": 0.25, "end": 0.75}
BURST_WINDOW = {"start": 0.5, "end": 1.5}
BURST_CONTEXT = {"start": 0.25, "end": 1.75}


def _db(amplitude: float) -> float:
    return 20.0 * math.log10(amplitude)


def _f32(value: float) -> float:
    """Round to the engine's f32 option echo so the manifest request matches it."""
    return float(np.float32(value))


def sine_calibration(amplitude: float, target_spl: float) -> float:
    """`calibrationDbSpl` for a standard-RMS level: digital RMS 1.0 = calibration."""
    return _f32(target_spl - _db(amplitude / math.sqrt(2.0)))


def documented_sine_calibration(amplitude: float, target_spl: float) -> float:
    """The documented full-scale-sine reading: 20 log10(A) + calibration = level."""
    return _f32(target_spl - _db(amplitude))


def am_rms(amplitude: float, depth: float) -> float:
    return amplitude * math.sqrt((1.0 + depth * depth / 2.0) / 2.0)


def am_calibration(amplitude: float, depth: float, target_spl: float) -> float:
    return _f32(target_spl - _db(am_rms(amplitude, depth)))


def _sine_fixture(name: str, frequency: float, calibration: float, *,
                  analyses: list[dict], extra: dict | None = None) -> dict:
    parameters = {
        "frequencyHz": frequency,
        "amplitude": 0.5,
        "phaseRad": 0.0,
        "calibrationDbSpl": calibration,
        "targetRmsDbspl": TARGET_SPL,
    }
    if extra:
        parameters.update(extra)
    return {
        "name": name,
        "generator": "pure_sine",
        "sampleRate": SR,
        "channels": 1,
        "duration": 2.0,
        "parameters": parameters,
        "analyses": analyses,
    }


def _am_fixture(name: str, rate_hz: float, depth: float, *,
                analyses: list[dict]) -> dict:
    amplitude = 0.5
    calibration = am_calibration(amplitude, depth, TARGET_SPL)
    return {
        "name": name,
        "generator": "am_tone",
        "sampleRate": SR,
        "channels": 1,
        "duration": 2.0,
        "parameters": {
            "carrierHz": 1000.0,
            "modRateHz": rate_hz,
            "depth": depth,
            "amplitude": amplitude,
            "calibrationDbSpl": calibration,
            "targetRmsDbspl": TARGET_SPL,
        },
        "analyses": analyses,
    }


def _noise_fixture(name: str, generator: str, parameters: dict,
                   calibration: float, analyses: list[dict]) -> dict:
    params = dict(parameters)
    params.update({"calibrationDbSpl": calibration, "targetRmsDbspl": TARGET_SPL})
    return {
        "name": name,
        "generator": generator,
        "sampleRate": SR,
        "channels": 1,
        "duration": 1.0,
        "seed": int(parameters["seed"]),
        "parameters": params,
        "analyses": analyses,
    }


DOC_CAL = documented_sine_calibration(0.5, TARGET_SPL)
RMS_CAL = sine_calibration(0.5, TARGET_SPL)
NOISE_CAL = sine_calibration(0.3, TARGET_SPL)

# Analyses: benchmark is the model comparison; criticalBands is a standard cross-check.
def _a(tool: str, calibration: float, *, id: str | None = None,
       window: dict | None = None, options: dict | None = None) -> dict:
    tier = "cross-check" if tool == "criticalBands" else "benchmark"
    if tool == "criticalBands":
        return analysis(tool, tier, options or {}, id=id, window=window)
    merged = {"calibrationDbSpl": calibration}
    if options:
        merged.update(options)
    return analysis(tool, tier, merged, id=id, window=window)


def _loudness_set(calibration: float) -> list[dict]:
    return [
        _a("loudness", calibration),
        _a("specificLoudness", calibration),
        _a("sharpness", calibration),
        _a("tonality", calibration),
        _a("masking", calibration),
    ]


PERCEPTION_TONE_CAL_DOC = _sine_fixture(
    "perception_cal_documented",
    1000.0,
    DOC_CAL,
    analyses=_loudness_set(DOC_CAL),
    extra={"calibrationConvention": "documented-full-scale-sine"},
)

PERCEPTION_TONE_CAL_RMS = _sine_fixture(
    "perception_cal_rms",
    1000.0,
    RMS_CAL,
    analyses=[
        _a("loudness", RMS_CAL),
        _a("loudness", RMS_CAL, id="loudness_zwicker", options={"loudnessModel": 1.0}),
        _a("loudness", RMS_CAL, id="loudness_window", window=MID_WINDOW),
        _a("specificLoudness", RMS_CAL),
        _a("sharpness", RMS_CAL),
        _a("sharpness", RMS_CAL, id="sharpness_window", window=MID_WINDOW),
        _a("tonality", RMS_CAL),
        _a("masking", RMS_CAL),
        _a("criticalBands", RMS_CAL, id="criticalBands_tone_bark",
           options={"scale": 0.0}),
    ],
    extra={"calibrationConvention": "standard-rms"},
)

PERCEPTION_TONES = [
    _sine_fixture(
        f"perception_tone_{label}",
        frequency,
        RMS_CAL,
        analyses=[
            _a("loudness", RMS_CAL),
            _a("loudness", RMS_CAL, id="loudness_zwicker", options={"loudnessModel": 1.0}),
            _a("sharpness", RMS_CAL),
        ],
    )
    for label, frequency in (("250", 250.0), ("500", 500.0), ("4k", 4000.0), ("8k", 8000.0))
]

_AM70_CAL = am_calibration(0.5, 1.0, TARGET_SPL)
PERCEPTION_AM_70 = _am_fixture(
    "perception_am_70hz",
    70.0,
    1.0,
    analyses=[
        _a("roughness", _AM70_CAL),
        _a("roughness", _AM70_CAL, id="roughness_window", window=ANALYSIS_WINDOW),
    ],
)

PERCEPTION_AM_70_D50 = _am_fixture(
    "perception_am_70hz_d50",
    70.0,
    0.5,
    analyses=[_a("roughness", am_calibration(0.5, 0.5, TARGET_SPL))],
)

PERCEPTION_AM_30 = _am_fixture(
    "perception_am_30hz",
    30.0,
    1.0,
    analyses=[_a("roughness", _AM70_CAL)],
)

_AM4_CAL = am_calibration(0.5, 1.0, TARGET_SPL)
PERCEPTION_AM_4 = _am_fixture(
    "perception_am_4hz",
    4.0,
    1.0,
    analyses=[
        _a("fluctuationStrength", _AM4_CAL),
        _a("fluctuationStrength", _AM4_CAL, id="fluctuationStrength_window",
           window=ANALYSIS_WINDOW),
    ],
)

PERCEPTION_AM_8 = _am_fixture(
    "perception_am_8hz",
    8.0,
    1.0,
    analyses=[_a("fluctuationStrength", _AM4_CAL)],
)

PERCEPTION_TWO_TONE = {
    "name": "perception_two_tone",
    "generator": "two_tone",
    "sampleRate": SR,
    "channels": 1,
    "duration": 1.0,
    "parameters": {
        "tones": [
            {"frequencyHz": 1000.0, "amplitude": 0.5, "phaseRad": 0.0},
            {"frequencyHz": 1200.0, "amplitude": 0.005, "phaseRad": 0.0},
        ],
        "calibrationDbSpl": RMS_CAL,
        "targetRmsDbspl": TARGET_SPL,
    },
    "analyses": [
        _a("masking", RMS_CAL),
        _a("tonality", RMS_CAL),
    ],
}

PERCEPTION_NOISE_WHITE = _noise_fixture(
    "perception_noise_white",
    "white_noise",
    {"seed": 1234, "amplitude": 0.3},
    NOISE_CAL,
    [
        _a("masking", NOISE_CAL),
        _a("tonality", NOISE_CAL),
        _a("loudness", NOISE_CAL),
    ],
)

PERCEPTION_NOISE_BAND = _noise_fixture(
    "perception_noise_band",
    "band_noise",
    {"seed": 4321, "lowHz": 300.0, "highHz": 3000.0, "amplitude": 0.3},
    NOISE_CAL,
    [
        _a("masking", NOISE_CAL),
        _a("tonality", NOISE_CAL),
        _a("loudness", NOISE_CAL),
    ],
)

PERCEPTION_HARMONIC = {
    "name": "perception_harmonic",
    "generator": "harmonic_mixture",
    "sampleRate": SR,
    "channels": 1,
    "duration": 1.0,
    "parameters": {
        "fundamentalHz": 220.0,
        "amplitude": 0.4,
        "partials": HARMONIC_PARTIALS,
        "calibrationDbSpl": RMS_CAL,
        "targetRmsDbspl": TARGET_SPL,
    },
    "analyses": [
        _a("criticalBands", RMS_CAL, id="criticalBands_bark", options={"scale": 0.0}),
        _a("criticalBands", RMS_CAL, id="criticalBands_erb", options={"scale": 1.0}),
        _a("tonality", RMS_CAL),
        _a("loudness", RMS_CAL),
        _a("loudness", RMS_CAL, id="loudness_zwicker", options={"loudnessModel": 1.0}),
    ],
}

PERCEPTION_BURST = {
    "name": "perception_burst",
    "generator": "tone_burst",
    "sampleRate": SR,
    "channels": 1,
    "duration": 2.0,
    "parameters": {
        "carrierHz": 1000.0,
        "amplitude": 0.5,
        "startSecs": 0.5,
        "endSecs": 1.5,
        "calibrationDbSpl": RMS_CAL,
        "targetRmsDbspl": TARGET_SPL,
    },
    "analyses": [
        _a("loudness", RMS_CAL, id="loudness_burst", window=BURST_WINDOW),
        _a("sharpness", RMS_CAL, id="sharpness_burst", window=BURST_WINDOW),
        _a("tonality", RMS_CAL, id="tonality_burst", window=BURST_WINDOW),
        _a("masking", RMS_CAL, id="masking_burst", window=BURST_WINDOW),
        _a("tonality", RMS_CAL, id="tonality_context", window=BURST_CONTEXT),
    ],
}

PERCEPTION_FIXTURES = [
    PERCEPTION_TONE_CAL_DOC,
    PERCEPTION_TONE_CAL_RMS,
    *PERCEPTION_TONES,
    PERCEPTION_AM_70,
    PERCEPTION_AM_70_D50,
    PERCEPTION_AM_30,
    PERCEPTION_AM_4,
    PERCEPTION_AM_8,
    PERCEPTION_TWO_TONE,
    PERCEPTION_NOISE_WHITE,
    PERCEPTION_NOISE_BAND,
    PERCEPTION_HARMONIC,
    PERCEPTION_BURST,
]

"""Conditioning, channel-selection and spatial fixtures (M50.C)."""

from __future__ import annotations

from .spec import (
    FILTER_GAIN_HALF,
    FILTER_LOWPOLE_1K,
    FILTER_STEREO_SPLIT,
    analysis,
)

SR = 48000
MIDDLE = {"start": 0.25, "end": 0.75}


def _stereo_tone_fixture(
    name: str,
    left_hz: float,
    right_hz: float,
    left_amplitude: float,
    right_amplitude: float,
    *,
    right_phase: float = 0.0,
    right_invert: bool = False,
    analyses: list[dict] | None = None,
) -> dict:
    parameters: dict = {
        "leftFrequencyHz": left_hz,
        "leftAmplitude": left_amplitude,
        "leftPhaseRad": 0.0,
        "rightFrequencyHz": right_hz,
        "rightAmplitude": right_amplitude,
        "rightPhaseRad": right_phase,
    }
    if right_invert:
        parameters["rightInvert"] = True
    return {
        "name": name,
        "generator": "stereo_channels",
        "sampleRate": SR,
        "channels": 2,
        "duration": 1.0,
        "parameters": parameters,
        "analyses": analyses or [],
    }


def _stereo_impulse_fixture(
    name: str,
    left_amplitude: float,
    right_amplitude: float,
    *,
    left_sample: int = 24000,
    right_sample: int = 24000,
    analyses: list[dict] | None = None,
) -> dict:
    return {
        "name": name,
        "generator": "impulse",
        "sampleRate": SR,
        "channels": 2,
        "duration": 1.0,
        "parameters": {
            "leftSamples": [left_sample],
            "rightSamples": [right_sample],
            "amplitude": 0.8,
            "leftAmplitude": left_amplitude,
            "rightAmplitude": right_amplitude,
        },
        "analyses": analyses or [],
    }


SINE_440_FILTER_ANALYSES = [
    analysis("levels", "exact", id="levels_lowpole", filter=FILTER_LOWPOLE_1K),
    analysis("waveform", "exact", id="waveform_lowpole", filter=FILTER_LOWPOLE_1K),
    analysis("frameRms", "cross-check", id="frameRms_lowpole", filter=FILTER_LOWPOLE_1K),
    analysis("spectrum", "exact", id="spectrum_lowpole", filter=FILTER_LOWPOLE_1K),
    analysis(
        "spectralCentroid",
        "cross-check",
        id="spectralCentroid_lowpole",
        filter=FILTER_LOWPOLE_1K,
    ),
    analysis(
        "levels",
        "exact",
        id="levels_lowpole_window",
        filter=FILTER_LOWPOLE_1K,
        window=MIDDLE,
    ),
    analysis(
        "frameRms",
        "cross-check",
        id="frameRms_lowpole_window",
        filter=FILTER_LOWPOLE_1K,
        window=MIDDLE,
    ),
]


STEREO_TONES = _stereo_tone_fixture(
    "stereo_tones",
    440.0,
    660.0,
    0.4,
    0.4,
    analyses=[
        analysis("levels", "exact"),
        analysis("levels", "exact", id="levels_ch0", channel=0),
        analysis("levels", "exact", id="levels_ch1", channel=1),
        analysis("levels", "exact", id="levels_ch9", channel=9),
        analysis("waveform", "exact", id="waveform_ch0", channel=0),
        analysis("waveform", "exact", id="waveform_ch1", channel=1),
        analysis("frameRms", "cross-check", id="frameRms_ch0", channel=0),
        analysis("frameRms", "cross-check", id="frameRms_ch1", channel=1),
        analysis("spectrum", "exact", id="spectrum_ch0", channel=0),
        analysis("spectrum", "exact", id="spectrum_ch1", channel=1),
        analysis("levels", "exact", id="levels_gain_half", filter=FILTER_GAIN_HALF),
        # With a filter the `channel` pick selects the graph's output channel; the graph's
        # own `input` node decides the source channel, so this single-output gain graph
        # still reads the downmix.
        analysis(
            "levels",
            "exact",
            id="levels_gain_half_ch0",
            filter=FILTER_GAIN_HALF,
            channel=0,
        ),
        analysis(
            "levels", "exact", id="levels_split_o0", filter=FILTER_STEREO_SPLIT, channel=0
        ),
        analysis(
            "levels", "exact", id="levels_split_o1", filter=FILTER_STEREO_SPLIT, channel=1
        ),
        analysis(
            "levels", "exact", id="levels_split_o2", filter=FILTER_STEREO_SPLIT, channel=2
        ),
        analysis(
            "levels", "exact", id="levels_split_avg", filter=FILTER_STEREO_SPLIT
        ),
        analysis(
            "levels",
            "exact",
            id="levels_split_o9",
            filter=FILTER_STEREO_SPLIT,
            channel=9,
        ),
        analysis(
            "frameRms",
            "cross-check",
            id="frameRms_split_o0",
            filter=FILTER_STEREO_SPLIT,
            channel=0,
        ),
        analysis(
            "frameRms",
            "cross-check",
            id="frameRms_split_o1",
            filter=FILTER_STEREO_SPLIT,
            channel=1,
        ),
        analysis(
            "spectrum",
            "exact",
            id="spectrum_split_o0",
            filter=FILTER_STEREO_SPLIT,
            channel=0,
        ),
        analysis(
            "spectrum",
            "exact",
            id="spectrum_split_o1",
            filter=FILTER_STEREO_SPLIT,
            channel=1,
        ),
        analysis("spatial", "exact"),
        analysis("spatial", "exact", id="spatial_ch0", channel=0),
        analysis("spatial", "exact", id="spatial_ch9", channel=9),
    ],
)

STEREO_UNEQUAL = _stereo_tone_fixture(
    "stereo_unequal",
    440.0,
    440.0,
    0.4,
    0.2,
    analyses=[
        analysis("spatial", "exact"),
        analysis("spatial", "exact", id="spatial_ch0", channel=0),
        analysis("spatial", "exact", id="spatial_gain_half", filter=FILTER_GAIN_HALF),
        analysis("spatial", "exact", id="spatial_split", filter=FILTER_STEREO_SPLIT),
        analysis("spatial", "exact", id="spatial_lowpole", filter=FILTER_LOWPOLE_1K),
        analysis(
            "spatial",
            "exact",
            id="spatial_lowpole_window",
            filter=FILTER_LOWPOLE_1K,
            window=MIDDLE,
        ),
        analysis("levels", "exact"),
        analysis("levels", "exact", id="levels_ch0", channel=0),
        analysis("levels", "exact", id="levels_ch1", channel=1),
    ],
)

STEREO_ANTIPHASE = _stereo_tone_fixture(
    "stereo_antiphase",
    440.0,
    440.0,
    0.4,
    0.4,
    right_invert=True,
    analyses=[
        analysis("spatial", "exact"),
        analysis("spatial", "exact", id="spatial_gain_half", filter=FILTER_GAIN_HALF),
        analysis("levels", "exact"),
        analysis("levels", "exact", id="levels_ch0", channel=0),
        analysis("levels", "exact", id="levels_ch1", channel=1),
    ],
)

PULSE_STEREO_UNEQUAL = _stereo_impulse_fixture(
    "pulse_stereo_unequal",
    0.8,
    0.4,
    analyses=[
        analysis("spatial", "exact"),
        analysis("spatial", "exact", id="spatial_gain_half", filter=FILTER_GAIN_HALF),
        analysis("spatial", "exact", id="spatial_lowpole", filter=FILTER_LOWPOLE_1K),
    ],
)

PULSE_STEREO_ANTIPHASE = _stereo_impulse_fixture(
    "pulse_stereo_antiphase",
    0.8,
    -0.8,
    analyses=[
        analysis("spatial", "exact"),
        analysis("spatial", "exact", id="spatial_gain_half", filter=FILTER_GAIN_HALF),
        analysis("spatial", "exact", id="spatial_window", window=MIDDLE),
        analysis(
            "spatial",
            "exact",
            id="spatial_lowpole_window",
            filter=FILTER_LOWPOLE_1K,
            window=MIDDLE,
        ),
    ],
)

CONDITIONING_FIXTURES = [
    STEREO_TONES,
    STEREO_UNEQUAL,
    STEREO_ANTIPHASE,
    PULSE_STEREO_UNEQUAL,
    PULSE_STEREO_ANTIPHASE,
]

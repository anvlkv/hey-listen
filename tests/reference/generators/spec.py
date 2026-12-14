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


def analysis(tool: str, tier: str, options: dict | None = None, **param_overrides) -> dict:
    return {
        "id": tool,
        "tool": tool,
        "tier": tier,
        "params": params(**param_overrides),
        "options": options or {},
    }


HARMONIC_PARTIALS = [
    {"harmonic": 1, "amplitudeRatio": 1.0},
    {"harmonic": 2, "amplitudeRatio": 0.5},
    {"harmonic": 3, "amplitudeRatio": 0.25},
    {"harmonic": 4, "amplitudeRatio": 0.125},
    {"harmonic": 5, "amplitudeRatio": 0.0625},
]

QUIET_AMPLITUDE = 10.0 ** (-34.0 / 20.0)

"""Analyzer tiering (M47).

Every analyzer id in the live inventory is assigned exactly one tier:

- `EXACT` — analytic assertions (small numeric epsilon).
- `CROSS_CHECK` — an independent reference implementation with a tolerance.
- `SANITY` — the default for everything else: custom models whose `about()` text
  promises invariants, not a reference number.

The two sets are explicit; `tiers_for` derives sanity from the live inventory so a new
tool with no tier is caught rather than silently left untested.
"""

from __future__ import annotations

EXACT = frozenset(
    {
        "waveform",
        "levels",
        "spectrum",
        "zeroCrossingRate",
        "spatial",
    }
)

CROSS_CHECK = frozenset(
    {
        # Time / spectral series
        "frameRms",
        "spectralCentroid",
        "spectralFlux",
        "spectralRolloff",
        "spectralFlatness",
        "spectralBandwidth",
        "spectralEntropy",
        "spectralCrest",
        # Spectral matrices / heatmaps
        "spectrogram",
        "melSpectrogram",
        "mfcc",
        "chromagram",
        "spectralContrast",
        # Pitch
        "pitchPyin",
        "pitchYin",
        "pitchAutocorr",
        # Rhythm
        "tempo",
        "onsets",
        "downbeats",
        # Loudness (EBU R128)
        "loudnessIntegrated",
        "loudnessMomentary",
        "loudnessRange",
    }
)


class TierError(ValueError):
    """A tier assignment that does not cover the live inventory exactly once."""


def tiers_for(inventory: list[str]) -> dict[str, str]:
    """Map each live analyzer id to its tier, rejecting overlaps and unknown ids."""
    known = set(inventory)
    overlap = EXACT & CROSS_CHECK
    if overlap:
        raise TierError(f"analyzers in both exact and cross-check: {sorted(overlap)}")
    unknown = (EXACT | CROSS_CHECK) - known
    if unknown:
        raise TierError(f"tiered analyzers missing from the inventory: {sorted(unknown)}")
    result: dict[str, str] = {}
    for tool_id in inventory:
        if tool_id in EXACT:
            result[tool_id] = "exact"
        elif tool_id in CROSS_CHECK:
            result[tool_id] = "cross-check"
        else:
            result[tool_id] = "sanity"
    return result

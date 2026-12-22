"""Independent reference implementations and golden check builders (M47.B).

Each reference computes expected values from the fixture audio with NumPy/SciPy,
librosa and pyloudnorm (never by calling the Rust engine), and returns checks with an
explicit tolerance stored beside each expected value. The exact tier asserts the
analytic definitions tightly; the cross-check tier compares against the independent
implementation within a tolerance.

The implementations are grouped by family (`exact`, `spectral`, `matrices`, `pitch`,
`rhythm`, `loudness`) and dispatched here by analyzer id.
"""

from __future__ import annotations

from pathlib import Path

from .common import Context
from .exact import (
    ref_levels,
    ref_spatial,
    ref_spectrum,
    ref_waveform,
    ref_zero_crossing_rate,
)
from .loudness import (
    ref_loudness_integrated,
    ref_loudness_momentary,
    ref_loudness_range,
)
from .matrices import (
    ref_chromagram,
    ref_mel_spectrogram,
    ref_mfcc,
    ref_spectral_contrast,
    ref_spectrogram,
)
from .perception_loudness import (
    ref_critical_bands,
    ref_loudness,
    ref_sharpness,
    ref_specific_loudness,
    ref_tonality,
)
from .perception_masking import ref_masking
from .perception_modulation import ref_fluctuation_strength, ref_roughness
from .pitch import (
    ref_pitch_autocorr,
    ref_pitch_pyin,
    ref_pitch_yin,
)
from .rhythm import (
    ref_downbeats,
    ref_onsets,
    ref_tempo,
)
from .spectral import (
    ref_frame_rms,
    ref_spectral_bandwidth,
    ref_spectral_centroid,
    ref_spectral_crest,
    ref_spectral_entropy,
    ref_spectral_flatness,
    ref_spectral_flux,
    ref_spectral_rolloff,
)

REFERENCES = {
    "levels": ref_levels,
    "waveform": ref_waveform,
    "zeroCrossingRate": ref_zero_crossing_rate,
    "spectrum": ref_spectrum,
    "spatial": ref_spatial,
    "frameRms": ref_frame_rms,
    "spectralCentroid": ref_spectral_centroid,
    "spectralFlux": ref_spectral_flux,
    "spectralRolloff": ref_spectral_rolloff,
    "spectralFlatness": ref_spectral_flatness,
    "spectralBandwidth": ref_spectral_bandwidth,
    "spectralEntropy": ref_spectral_entropy,
    "spectralCrest": ref_spectral_crest,
    "spectrogram": ref_spectrogram,
    "melSpectrogram": ref_mel_spectrogram,
    "mfcc": ref_mfcc,
    "chromagram": ref_chromagram,
    "spectralContrast": ref_spectral_contrast,
    "pitchYin": ref_pitch_yin,
    "pitchPyin": ref_pitch_pyin,
    "pitchAutocorr": ref_pitch_autocorr,
    "tempo": ref_tempo,
    "onsets": ref_onsets,
    "downbeats": ref_downbeats,
    "loudnessIntegrated": ref_loudness_integrated,
    "loudnessMomentary": ref_loudness_momentary,
    "loudnessRange": ref_loudness_range,
    "criticalBands": ref_critical_bands,
    "loudness": ref_loudness,
    "specificLoudness": ref_specific_loudness,
    "sharpness": ref_sharpness,
    "roughness": ref_roughness,
    "fluctuationStrength": ref_fluctuation_strength,
    "tonality": ref_tonality,
    "masking": ref_masking,
}


def build_checks(fixture: dict, entry: dict, root: Path) -> list[dict]:
    tool = entry["tool"]
    if tool not in REFERENCES:
        raise KeyError(f"no reference implementation for {tool}")
    ctx = Context(
        fixture,
        root,
        window=entry.get("window"),
        filter=entry.get("filter"),
        resample_to=entry["params"].get("resampleTo"),
    )
    return REFERENCES[tool](ctx, entry)

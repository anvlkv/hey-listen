"""Reference provenance recorded in every golden entry (M50.D).

`referenceKind` separates a standard cross-check (an independent implementation of the
same published definition) from a model benchmark (a third-party perceptual model the
engine's `about()` text does not claim conformance to). `referenceSource` records the
library, its pinned version and the functions called, so a golden value is traceable
without reading the generator code.

Versions are the pinned reference environment (see `pyproject.toml` and `uv.lock`);
the golden-regeneration dependency group pins phonometry/MoSQITo exactly.
"""

from __future__ import annotations

STANDARD = "standard-cross-check"
BENCHMARK = "model-benchmark"
REGRESSION = "regression-snapshot"

LIBRARY_VERSIONS = {
    "numpy": "2.2.6",
    "scipy": "1.18.1",
    "librosa": "0.11.0",
    "pyloudnorm": "0.2.0",
    "numba": "0.61.2",
    "phonometry": "4.1.0",
    "mosqito": "1.2.1",
    "matplotlib": "3.10.7",
}

NUMPY_VERSION = f"numpy {LIBRARY_VERSIONS['numpy']}"
NUMPY_SCIPY_VERSION = (
    f"numpy {LIBRARY_VERSIONS['numpy']}; scipy {LIBRARY_VERSIONS['scipy']}"
)
PHONOMETRY_VERSION = f"phonometry {LIBRARY_VERSIONS['phonometry']}"
MOSQITO_VERSION = f"mosqito {LIBRARY_VERSIONS['mosqito']}"

PERCEPTION_PROVENANCE = {
    "criticalBands": {
        "kind": STANDARD,
        "library": "NumPy/SciPy",
        "version": NUMPY_SCIPY_VERSION,
        "function": (
            "Parseval-normalized STFT power integrated over Zwicker Bark / "
            "Moore-Glasberg ERB edges"
        ),
    },
    "loudness": {
        "kind": BENCHMARK,
        "library": "phonometry; MoSQITo",
        "version": f"{PHONOMETRY_VERSION}; {MOSQITO_VERSION}",
        "function": (
            "phonometry.psychoacoustics.loudness.loudness_moore_glasberg; "
            "phonometry.psychoacoustics.loudness.loudness_zwicker; "
            "mosqito.sq_metrics.loudness_zwst"
        ),
    },
    "specificLoudness": {
        "kind": BENCHMARK,
        "library": "phonometry",
        "version": PHONOMETRY_VERSION,
        "function": (
            "phonometry.psychoacoustics.loudness.loudness_moore_glasberg "
            "(specific distribution, sone/Cam)"
        ),
    },
    "sharpness": {
        "kind": BENCHMARK,
        "library": "phonometry; MoSQITo",
        "version": f"{PHONOMETRY_VERSION}; {MOSQITO_VERSION}",
        "function": (
            "phonometry.psychoacoustics.quality.sharpness_din; "
            "mosqito.sq_metrics.sharpness_din_st"
        ),
    },
    "roughness": {
        "kind": BENCHMARK,
        "library": "phonometry; MoSQITo",
        "version": f"{PHONOMETRY_VERSION}; {MOSQITO_VERSION}",
        "function": (
            "phonometry.psychoacoustics.quality.roughness_ecma; "
            "mosqito.sq_metrics.roughness_dw"
        ),
    },
    "fluctuationStrength": {
        "kind": BENCHMARK,
        "library": "phonometry",
        "version": PHONOMETRY_VERSION,
        "function": (
            "phonometry.psychoacoustics.quality.fluctuation_strength_ecma; "
            "phonometry.psychoacoustics.quality.fluctuation_strength (Osses)"
        ),
    },
    "tonality": {
        "kind": BENCHMARK,
        "library": "NumPy; phonometry; MoSQITo",
        "version": f"{NUMPY_SCIPY_VERSION}; {PHONOMETRY_VERSION}; {MOSQITO_VERSION}",
        "function": (
            "NumPy MPEG-style tonal-power share; "
            "phonometry.psychoacoustics.quality.tone_to_noise_ratio; "
            "phonometry.psychoacoustics.quality.prominence_ratio; "
            "phonometry.psychoacoustics.quality.tonality_ecma; "
            "mosqito.sq_metrics.tnr_ecma_st; mosqito.sq_metrics.pr_ecma_st"
        ),
    },
    "masking": {
        "kind": BENCHMARK,
        "library": "NumPy; phonometry",
        "version": f"{NUMPY_SCIPY_VERSION}; {PHONOMETRY_VERSION}",
        "function": (
            "phonometry.psychoacoustics.loudness.hearing_threshold (ISO 226 contour); "
            "phonometry.psychoacoustics.quality.prominence_ratio; "
            "phonometry.psychoacoustics.quality.tone_to_noise_ratio; "
            "NumPy ISO/IEC 11172-3-style tonal/residual masking threshold"
        ),
    },
}


def _existing_source(tool: str, reference: str) -> dict:
    """Describe an M47 reference from its recorded source string."""
    lowered = reference.lower()
    if "librosa" in lowered:
        library = "librosa"
        version = f"librosa {LIBRARY_VERSIONS['librosa']}"
    elif "pyloudnorm" in lowered:
        library = "pyloudnorm"
        version = f"pyloudnorm {LIBRARY_VERSIONS['pyloudnorm']}"
    elif reference.startswith("SciPy"):
        library = "SciPy"
        version = f"scipy {LIBRARY_VERSIONS['scipy']}"
    else:
        library = "NumPy/SciPy"
        version = NUMPY_SCIPY_VERSION
    return {"kind": STANDARD, "library": library, "version": version, "function": reference}


def provenance_for(tool: str, tier: str, reference: str | None = None) -> dict:
    """Golden-entry provenance fields: kind, reference description and source."""
    if tool in PERCEPTION_PROVENANCE:
        item = PERCEPTION_PROVENANCE[tool]
        kind = item["kind"]
    elif tier == "regression":
        return {
            "referenceKind": REGRESSION,
            "reference": "Engine summary snapshot (regression fixture)",
            "referenceSource": {
                "library": "hey-listen-cli",
                "version": "current build",
                "function": "analyze --summary snapshot",
            },
        }
    elif tier == "benchmark":
        item = None
        kind = BENCHMARK
    else:
        item = None
        kind = STANDARD
    if item is None:
        text = reference or ""
        item = _existing_source(tool, text)
        item["kind"] = kind
    return {
        "referenceKind": item["kind"],
        "reference": reference or item.get("function", tool),
        "referenceSource": {
            "library": item["library"],
            "version": item["version"],
            "function": item["function"],
        },
    }

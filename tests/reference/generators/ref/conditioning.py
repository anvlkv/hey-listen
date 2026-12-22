"""Independent conditioning references for manifest `filter` graphs.

The committed filter fixtures are tiny DOT graphs with an analytically known effect,
so the reference applies that effect directly with NumPy — it never calls the Rust
engine to derive expected values. A graph with any node this independent interpreter
does not understand fails loudly rather than being guessed.
"""

from __future__ import annotations

import re
from pathlib import Path

import numpy as np

_NODE = re.compile(r"^\s*(\w+)\s*\[([^\]]*)\]\s*;?\s*$", re.MULTILINE)
_KIND = re.compile(r'kind\s*=\s*"([^"]+)"')
_GAIN = re.compile(r"(?<![\w.])gain\s*=\s*([-+0-9.eE]+)")


def _read_dot(spec: str, root: Path) -> str:
    if "digraph" in spec or "{" in spec:
        return spec
    path = Path(spec)
    if not path.is_file():
        path = root / spec
    if not path.is_file():
        raise FileNotFoundError(f"filter graph not found: {spec}")
    return path.read_text(encoding="utf-8")


def apply_filter(raw: np.ndarray, spec: str, root: Path) -> np.ndarray:
    """Apply the independent transform for a committed filter graph to `raw`."""
    text = _read_dot(spec, root)
    scale = 1.0
    saw_input = False
    saw_output = False
    saw_gain = False
    for match in _NODE.finditer(text):
        _name, attrs = match.groups()
        kind_match = _KIND.search(attrs)
        if kind_match is None:
            continue
        kind = kind_match.group(1)
        if kind == "input":
            saw_input = True
        elif kind == "output":
            saw_output = True
        elif kind == "gain":
            saw_gain = True
            gain_match = _GAIN.search(attrs)
            scale *= float(gain_match.group(1)) if gain_match else 1.0
        else:
            raise NotImplementedError(
                f"reference has no independent model for filter node kind `{kind}`"
            )
    if not saw_input or not saw_output:
        raise NotImplementedError("filter graph must route an input to an output")
    if not saw_gain:
        return raw.copy()
    return raw * scale

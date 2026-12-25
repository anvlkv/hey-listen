"""Independent conditioning references for manifest `filter` graphs.

The committed filter fixtures are tiny DOT graphs with analytically known effects, so
the reference applies that effect directly with NumPy/SciPy — it never calls the Rust
engine to derive expected values. A graph with any node kind this independent model does
not understand fails loudly rather than being guessed.

Declared product order (docs/development/009_analysis-graphs.md,
docs/manual/en/003_timeline.md, `audio/analysis/mod.rs`): the window is **sliced**
first, then the filter graph reads the source channels its `input` nodes name (their
`Ch` param, `-1` downmixes), and finally the result is resampled. With no filter a
plain channel select/downmix happens in the same slot. `output` nodes each name a
channel (`Ch`); the analysis `channel` param picks one output, or averages every output
for `None` / an out-of-range pick.

Node models (documented in the node catalog, `hey-listen-cli nodes`):
- `gain`: scales the signal by `gain`.
- `lowpole`: the standard one-pole low-pass (`6 dB/octave`) with cutoff `freq`:
  `y[n] = (1 - a) x[n] + a y[n-1]`, `a = exp(-2*pi*freq/sr)`, starting from zero state.
"""

from __future__ import annotations

import re
from pathlib import Path

import numpy as np
from scipy import signal

_NODE = re.compile(r"^\s*(\w+)\s*\[([^\]]*)\]\s*;?\s*$", re.MULTILINE)
_ATTR = re.compile(r'(\w+)\s*=\s*(?:"([^"]*)"|([^\s,\]]+))')

SUPPORTED = frozenset({"input", "output", "gain", "lowpole"})


def _read_dot(spec: str, root: Path) -> str:
    if "digraph" in spec or "{" in spec:
        return spec
    path = Path(spec)
    if not path.is_file():
        path = root / spec
    if not path.is_file():
        raise FileNotFoundError(f"filter graph not found: {spec}")
    return path.read_text(encoding="utf-8")


def _attrs(text: str) -> dict[str, str]:
    out: dict[str, str] = {}
    for match in _ATTR.finditer(text):
        key, quoted, bare = match.groups()
        out[key] = quoted if quoted is not None else bare
    return out


def parse_graph(spec: str, root: Path) -> tuple[dict[str, dict], list[tuple[str, str]]]:
    """Parse the committed DOT subset into `{id: node}` plus `(from, to)` edges."""
    text = _read_dot(spec, root)
    nodes: dict[str, dict] = {}
    for match in _NODE.finditer(text):
        name, attr_text = match.groups()
        attrs = _attrs(attr_text)
        kind = attrs.get("kind")
        if kind is None:
            continue
        if kind not in SUPPORTED:
            raise NotImplementedError(
                f"reference has no independent model for filter node kind `{kind}`"
            )
        nodes[name] = {"kind": kind, "attrs": attrs}
    edges: list[tuple[str, str]] = []
    for line in text.splitlines():
        if "->" not in line or "[" in line:
            continue
        parts = [re.sub(r":\w+$", "", part.strip().rstrip(";")) for part in line.split("->")]
        for source, target in zip(parts, parts[1:]):
            if source not in nodes or target not in nodes:
                raise NotImplementedError(f"filter edge references an unknown node: {source} -> {target}")
            edges.append((source, target))
    if not any(node["kind"] == "input" for node in nodes.values()):
        raise NotImplementedError("filter graph must contain an input node")
    if not any(node["kind"] == "output" for node in nodes.values()):
        raise NotImplementedError("filter graph must contain an output node")
    return nodes, edges


def one_pole_lowpass(samples: np.ndarray, cutoff_hz: float, sample_rate: int) -> np.ndarray:
    """The declared one-pole low-pass (`6 dB/octave`) from zero initial state."""
    a = float(np.exp(-2.0 * np.pi * float(cutoff_hz) / float(sample_rate)))
    return signal.lfilter([1.0 - a], [1.0, -a], samples)


def one_pole_magnitude(freq_hz: float, cutoff_hz: float, sample_rate: int) -> float:
    """Analytic magnitude of the declared one-pole low-pass at `freq_hz`."""
    a = float(np.exp(-2.0 * np.pi * float(cutoff_hz) / float(sample_rate)))
    w = 2.0 * np.pi * float(freq_hz) / float(sample_rate)
    return (1.0 - a) / float(np.sqrt(1.0 - 2.0 * a * np.cos(w) + a * a))


def _select_source(raw: np.ndarray, pick: int | None) -> np.ndarray:
    channels = int(raw.shape[1])
    if pick is not None and 0 <= int(pick) < channels:
        return raw[:, int(pick)]
    if channels == 1:
        return raw[:, 0]
    return raw.mean(axis=1)


def _node_value(
    node: dict,
    raw: np.ndarray,
    sample_rate: int,
    incoming: dict[str, np.ndarray],
) -> np.ndarray:
    kind = node["kind"]
    attrs = node["attrs"]
    if kind == "input":
        channel = int(round(float(attrs.get("channel", -1.0))))
        return _select_source(raw, channel if 0 <= channel < raw.shape[1] else None)
    if kind == "gain":
        gain = float(attrs.get("gain", 1.0))
        source = incoming["in"]
        return source * gain
    if kind == "lowpole":
        freq = float(attrs.get("freq", 1000.0))
        return one_pole_lowpass(incoming["in"], freq, sample_rate)
    raise NotImplementedError(f"no independent model for node kind `{kind}`")


def apply_graph(
    raw: np.ndarray,
    spec: str,
    root: Path,
    sample_rate: int,
    pick: int | None = None,
) -> np.ndarray:
    """Apply the graph to interleaved `raw` and return one selected output channel.

    `pick` selects an `output` channel; `None` or an out-of-range pick averages every
    output channel (the documented downmix fallback). `raw` must be 2-D.
    """
    nodes, edges = parse_graph(spec, root)
    raw = np.asarray(raw, dtype=np.float64)
    if raw.ndim != 2:
        raise ValueError("apply_graph expects interleaved (frames, channels) PCM")
    incoming_edges: dict[str, list[str]] = {name: [] for name in nodes}
    for source, target in edges:
        incoming_edges[target].append(source)
    for name, node in nodes.items():
        if node["kind"] == "input":
            if incoming_edges[name]:
                raise NotImplementedError(f"input node `{name}` has an incoming edge")
            continue
        if len(incoming_edges[name]) != 1:
            raise NotImplementedError(
                f"filter node `{name}` must have exactly one incoming edge, "
                f"got {len(incoming_edges[name])}"
            )
    output_channels: dict[int, np.ndarray] = {}
    values: dict[str, np.ndarray] = {}
    order: list[str] = []
    visiting: set[str] = set()
    visited: set[str] = set()

    def visit(name: str) -> None:
        if name in visited:
            return
        if name in visiting:
            raise NotImplementedError(f"filter graph contains a cycle at `{name}`")
        visiting.add(name)
        for source in incoming_edges[name]:
            visit(source)
        visiting.discard(name)
        visited.add(name)
        order.append(name)

    for name in nodes:
        visit(name)
    for name in order:
        node = nodes[name]
        if node["kind"] == "output":
            channel = int(round(float(node["attrs"].get("channel", 0.0))))
            if channel in output_channels:
                raise NotImplementedError(f"duplicate filter output channel {channel}")
            output_channels[channel] = values[incoming_edges[name][0]]
            continue
        incoming = {
            "in": values[incoming_edges[name][0]] if incoming_edges[name] else None
        }
        values[name] = _node_value(node, raw, sample_rate, incoming)
    high = max(output_channels) if output_channels else 0
    frames = raw.shape[0]
    outputs = [np.zeros(frames, dtype=np.float64) for _ in range(high + 1)]
    for channel, signal_values in output_channels.items():
        outputs[channel] = signal_values
    if pick is not None and 0 <= int(pick) < len(outputs):
        return outputs[int(pick)]
    if len(outputs) == 1:
        return outputs[0]
    return np.mean(np.stack(outputs, axis=0), axis=0)


def apply_filter(raw: np.ndarray, spec: str, root: Path, sample_rate: int) -> np.ndarray:
    """Backward-compatible mono helper: the graph's downmix output over `raw`."""
    return apply_graph(raw, spec, root, sample_rate, pick=None)

# Reference suite

An independent check on the analysis engine's numbers (M47). Deterministic signals are
generated here, expected values are computed with NumPy/SciPy/librosa/pyloudnorm and
committed as `golden/*.json`, and the comparison harness runs the real engine through
`hey-listen-cli analyze --full`.

```bash
# Regenerate the manifest and golden data (committed; CI diff-checks them).
uv run --directory tests/reference python -m generators.build
uv run --directory tests/reference python -m generators.golden

# Run the suite (the CLI path can be overridden with HEY_LISTEN_CLI).
uv run --directory tests/reference pytest

# With a prepared virtualenv:
#   cd tests/reference
#   .venv/bin/python -m generators.build
#   HEY_LISTEN_REFERENCE_FULL=0 .venv/bin/pytest -q
```

The analyzers are tiered in `harness/tiers.py`: **exact** (analytic assertions),
**cross-check** (reference implementations with a tolerance) and **sanity** (invariants
promised by a deliberately unvalidated custom model's `about()` text). The manifest is
the one place that ties a fixture, analyzer, shared params, options, an optional
source-seconds `window`, an optional `filter` graph and a unique analysis `id` together.

Windowed analyses are sliced independently with the half-open rule
`ceil(start * sr) .. ceil(end * sr)`; reference times stay in absolute source seconds
and `windowStart` is checked against `ceil(start * sr) / sr`. A `filter` is a committed
DOT graph (e.g. `filters/gain_half.dot`), applied by an independent NumPy model before
the slice, never by the Rust engine. Golden checks use `exactTimes` for zero-tolerance
time arrays, `matchesPath` for cross-result equality after a rebase, and ordinary
path/value checks for `windowStart` / `sampleRate` / `hopSize` / `frameSize`.

M50.B adds deterministic single-sample impulse fixtures (`pulse_*`) and hard-gated AM
burst fixtures (`pulse_am_70hz`, `pulse_am_4hz`) with aligned, unaligned,
near-edge and `resampleTo` manifest analyses. `tests/test_time_grid*.py` runs the
independent time-grid suite: timestamp localisation/support semantics, shift and
hop/FFT invariance, cross-tool consistency, perception burst alignment/warm-up,
resampling against `scipy.signal.resample_poly`, and a coverage ratchet requiring a
known-pulse/burst case for every live analyzer id. `generators/ref/timegrid.py` holds
the shared half-open window and resampling-reference helpers. Findings are recorded in
`FINDINGS.md` and xfailed via `harness/findings.py` in both golden and time-grid tests.

`pyproject.toml` requires Python >=3.12; the heavy perception references used only to
regenerate golden data (`phonometry`, `mosqito`) live in the `golden` dependency group:
`uv sync --group golden --group dev`.

The hand-supplied recordings in `recordings/` are included as **regression** fixtures:
their golden entries are snapshots of the engine's current summary numbers over a short
window, and the test fails if those numbers drift past a tolerance. In CI that window is
two seconds from the middle of each recording. Locally (`CI` unset) an additional long
test steps a two-second window across the whole recording and runs `--all` analyzers at
once; set `HEY_LISTEN_REFERENCE_FULL=0` to skip it (or `=1` to force it under CI), and
`HEY_LISTEN_REFERENCE_WINDOW_SECS` / `HEY_LISTEN_REFERENCE_STEP_SECS` to tune the step.
Confirmed mismatches between an independent reference and the engine are recorded in
`FINDINGS.md` and kept xfailed rather than changing engine numerics.

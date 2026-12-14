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
```

The analyzers are tiered in `harness/tiers.py`: **exact** (analytic assertions),
**cross-check** (reference implementations with a tolerance) and **sanity** (invariants
promised by a deliberately unvalidated custom model's `about()` text). The manifest is
the one place that ties a fixture, analyzer, shared params and options together.

The hand-supplied recordings in `recordings/` are included as **regression** fixtures:
their golden entries are snapshots of the engine's current summary numbers over a short
window, and the test fails if those numbers drift past a tolerance. In CI that window is
two seconds from the middle of each recording. Locally (`CI` unset) an additional long
test steps a two-second window across the whole recording and runs `--all` analyzers at
once; set `HEY_LISTEN_REFERENCE_FULL=0` to skip it (or `=1` to force it under CI), and
`HEY_LISTEN_REFERENCE_WINDOW_SECS` / `HEY_LISTEN_REFERENCE_STEP_SECS` to tune the step.
Confirmed mismatches between an independent reference and the engine are recorded in
`FINDINGS.md` and kept xfailed rather than changing engine numerics.

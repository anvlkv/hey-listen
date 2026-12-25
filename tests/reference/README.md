# Reference suite

An independent check on the analysis engine's numbers (M47). Deterministic signals are
generated here, expected values are computed with NumPy/SciPy/librosa/pyloudnorm and
committed as `golden/*.json`, and the comparison harness runs the real engine through
`hey-listen-cli analyze --full`.

```bash
# Regenerate the manifest and golden data (committed; CI diff-checks them).
# The perception references live in the `golden` dependency group (Python >=3.12):
#   uv sync --directory tests/reference --group golden --group dev
uv run --directory tests/reference python -m generators.build
uv run --directory tests/reference --group golden python -m generators.golden

# Run the suite (the CLI path can be overridden with HEY_LISTEN_CLI).
uv run --directory tests/reference pytest

# With a prepared virtualenv:
#   cd tests/reference
#   .venv/bin/python -m generators.build
#   HEY_LISTEN_REFERENCE_FULL=0 .venv/bin/pytest -q
```

The analyzers are tiered in `harness/tiers.py`: **exact** (analytic assertions),
**cross-check** (reference implementations with a tolerance), **benchmark** (third-party
perceptual models where the engine's `about()` text disclaims conformance; every golden
entry records `referenceKind`, `reference` and `referenceSource` library/version/function)
and **sanity** (invariants promised by a deliberately unvalidated custom model's `about()`
text). The manifest is
the one place that ties a fixture, analyzer, shared params, options, an optional
source-seconds `window`, an optional `filter` graph and a unique analysis `id` together.

Windowed analyses are sliced independently with the half-open rule
`ceil(start * sr) .. ceil(end * sr)`; reference times stay in absolute source seconds
and `windowStart` is checked against `ceil(start * sr) / sr`. Conditioning follows the
declared order **slice → channel selection/filter → resample**: a `filter` is a committed
DOT graph (`filters/gain_half.dot`, `filters/lowpole_1k.dot`, `filters/stereo_split.dot`,
`filters/lowpole_left.dot`) applied by an independent NumPy/SciPy model after the slice
and before resampling, never by the Rust engine. Its `input` nodes select source channels
(`-1` downmix), `output` nodes map channels, and an analysis `channel` picks an output
(or averages outputs for `None` / out-of-range); without a filter it selects a source
channel with out-of-range falling back to the downmix. Golden checks use `exactTimes` for
zero-tolerance time arrays, `matchesPath` for cross-result equality after a rebase, and
ordinary path/value checks for `windowStart` / `sampleRate` / `hopSize` / `frameSize`.

M50.B adds deterministic single-sample impulse fixtures (`pulse_*`) and hard-gated AM
burst fixtures (`pulse_am_70hz`, `pulse_am_4hz`) with aligned, unaligned,
near-edge and `resampleTo` manifest analyses. `tests/test_time_grid*.py` runs the
independent time-grid suite: timestamp localisation/support semantics, shift and
hop/FFT invariance, cross-tool consistency, perception burst alignment/warm-up,
resampling against `scipy.signal.resample_poly`, and a coverage ratchet requiring a
known-pulse/burst case for every live analyzer id. `generators/ref/timegrid.py` holds
the shared half-open window and resampling-reference helpers. Findings are recorded in
`FINDINGS.md` and xfailed via `harness/findings.py` in both golden and time-grid tests.

M50.C adds the conditioning, channel-selection and spatial-exception suite:
deterministic stereo fixtures (`stereo_tones`, `stereo_unequal`, `stereo_antiphase`,
`pulse_stereo_unequal`, `pulse_stereo_antiphase`), filtered manifest analyses and golden
checks for `levels`/`waveform`/`frameRms`/`spectrum`/`spectralCentroid`, and
`tests/test_conditioning.py`, `tests/test_channel_selection.py` and
`tests/test_spatial_exception.py`. They verify gain and one-pole responses analytically,
slice/filter/resample order, channel selection and out-of-range downmix fallback,
multi-output filter selection/averaging, the spatial pre-channel-selection exception and
its duplicated per-channel path on dual-mono signals, filtered/resampled `spatial` at
zero and non-zero windows with exact frame times against the known L/R delay, and mono
rejection in the CLI path. `generators/ref/conditioning.py` holds the independent graph
interpreter and one-pole model.

M50.D adds the perception benchmark suite: deterministic fixtures in
`generators/perception_fixtures.py` (the calibration pair `perception_cal_documented` /
`perception_cal_rms`, 250/500/4/8 kHz tones, 4/30/70/8 Hz AM tones, a two-tone masking
pair, white/band noise, a harmonic mixture and a tone burst with zero/non-zero windows)
and independent references in `generators/ref/perception_*.py`. `criticalBands` is a
standard cross-check (NumPy Parseval Bark/ERB band-power integration); `loudness`,
`specificLoudness`, `sharpness`, `roughness`, `fluctuationStrength`, `tonality` and
`masking` are benchmark-tier model comparisons against `phonometry==4.1.0`,
`mosqito==1.2.1` and small independent NumPy models. Physical reference signals use
standard RMS dB SPL (`20e-6 * 10^(calibrationDbSpl/20)`); the engine's calibrated
perception paths use the same convention (digital RMS 1.0 = `calibrationDbSpl`, so a
full-scale sine reads 3.01 dB below it), which resolved F-8's 3.01 dB calibration gap;
F-14 (tonality prominence neighbourhood) and F-2 (unaligned window slice/rebase origin)
were resolved in M50.G.B, F-3 (resampler vs `scipy.signal.resample_poly`) in M50.G.C,
F-4 (pitch voicing at the AM-burst edges and the autocorrelation frame-centre timestamp
convention) in M50.G.D, F-6/F-7 (modulation values outside the AM burst and the
modulation warm-up at a non-zero window start) in M50.G.E and F-5 (spectral contrast on
the AM burst, now on an f64 STFT) in M50.G.F and F-13 (masking spectrum normalization and
masker model, fixed by the F-8 power spectrum and F-14 main-lobe prominence) with
M50.G.A/B. M50.G.G changed `specificLoudness` to report the per-ear pattern before
binaural inhibition (matching phonometry MG), so the two `specificLoudness` calibration
fixtures now pass and F-9 is narrowed to the three steady `maxSone`/`n5Sone` checks
(the engine's MG model vs Zwicker/MoSQITo values that differ from MG beyond the shared
tolerance). M50.G.H aligned the modulation-rate response of `roughness` and
`fluctuationStrength` with the reference models' broad weighting (a single-stage
modulation band-pass, `Q = 1.25` for roughness and `Q = 0.6` for fluctuation strength),
resolving F-11 and F-12. F-9 (narrowed) and F-10 remain in `FINDINGS.md` (xfailed via
`harness/findings.py`). `tests/test_benchmark.py` mirrors the cross-check
suite;
`tests/test_perception.py` checks the pure-tone/band-sum/calibration/ordering invariants.

`pyproject.toml` requires Python >=3.12; the heavy perception references used only to
regenerate golden data live in the `golden` dependency group and are pinned exactly:
`phonometry==4.1.0`, `mosqito==1.2.1` and `matplotlib==3.10.7` (MoSQITo imports
matplotlib in `roughness_ecma` without declaring it). Licences: phonometry
`MIT AND LicenseRef-EASA-ANP`, MoSQITo Apache-2.0, matplotlib its own licence. Install
with `uv sync --group golden --group dev`; the normal `pytest` run compares against the
committed golden JSON and does not import the libraries.

The hand-supplied recordings in `recordings/` are included as **regression** fixtures:
their golden entries are snapshots of the engine's current summary numbers over a short
window, and the test fails if those numbers drift past a tolerance. In CI that window is
two seconds from the middle of each recording. Locally (`CI` unset) an additional long
test steps a two-second window across the whole recording and runs `--all` analyzers at
once; set `HEY_LISTEN_REFERENCE_FULL=0` to skip it (or `=1` to force it under CI), and
`HEY_LISTEN_REFERENCE_WINDOW_SECS` / `HEY_LISTEN_REFERENCE_STEP_SECS` to tune the step.
Confirmed mismatches between an independent reference and the engine are recorded in
`FINDINGS.md` and kept xfailed rather than changing engine numerics.

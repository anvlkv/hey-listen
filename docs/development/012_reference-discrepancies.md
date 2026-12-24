# Reference-suite extensions and discrepancy chase-down (M50)

The M47 Python reference suite (`008_reference-suite.md`) proves independent numbers for
the exact and cross-check analyzers, but its coverage stops short of the places a
disagreement is most likely to hide: generated analyses cannot carry a window, the
simplest source of time error (a known pulse) is untested, conditioning/resampling and
the spatial exception are untested, the perception models sit only in the `sanity` tier,
and the E2E correctness spec checks a handful of readouts without proving that the
frontend preserved the request, the display values, or the time axis. M50 closes those
gaps so discrepancies are **found and recorded**, not hidden.

One rule drives it: **the reference defines truth, never the engine.**

## Scope

Independently deliverable sub-milestones, in dependency order. M50.A lands first because
every later suite consumes its windowed analyses and checks.

| Part | What |
| --- | --- |
| M50.A | Harness prerequisites: windowed generated analyses, independent window-slice reference, unique ids, filter option, time-grid checks, dependency/version plumbing |
| M50.B | Known-pulse and time-grid suite across every analyzer family |
| M50.C | Conditioning, resampling, and spatial-exception suite |
| M50.D | Perception analyzers against phonometry and MoSQITo; calibration and the `benchmark` tier |
| M50.E | E2E correctness mirror (`e-correctness.spec.ts`): golden-loaded UI checks, captured requests, **timeline consistency**, negative controls |
| M50.F | Docs, findings, landing accuracy page, CI diff gates |
| M50.G | Discrepancies mitigation; Resolving F-2 … F-14: fixing the implementation |
| M50.H | ISO 532-1 Zwicker loudness + DIN 45692 sharpness; retire F-9/F-10 |

## Status

M50.A–M50.H are implemented: harness prerequisites, known-pulse/time-grid suite,
conditioning/spatial-exception suite, perception benchmarks, E2E correctness mirror,
docs/findings/landing/CI, the M50.G engine fixes, and the M50.H ISO 532-1 Zwicker model
and DIN 45692 sharpness. F-2…F-14 were resolved in M50.G and M50.H (`F-9` and `F-10` by
the stationary Zwicker model + `loudnessModel` option and the Zwicker-based sharpness,
with the reference selecting each declared model's own expected values). The one open
finding recorded in `tests/reference/FINDINGS.md` is `F-15` (two sharpness filterbank
edge frames); every linked test stays xfailed via `harness/findings.py`, and no golden
expected value or tolerance was relaxed. M50.E's desktop E2E runtime was not executed in
this milestone's local validation environment (no release binary was built); its
typecheck and static gates pass and the CI E2E job runs the WebdriverIO suite.

## Guiding rules

1. **The reference defines truth, never the engine.** No expected value, tolerance,
   frame-grid formula, or timestamp convention may be copied from the Rust
   implementation. If the product docs/UI claim a convention (for example
   "frame-centre"), that is the expectation; if the engine differs, it becomes a finding.
2. **Set tolerances before running the engine.** Tolerances come from the independent
   library's model uncertainty or its agreement with a second library, not from observed
   engine output.
3. **A mismatch is a recorded finding, not a green test.** Add a `FINDINGS.md` entry and a
   `KNOWN_FINDINGS` xfail, keep the independent expected value. Never loosen a tolerance or
   change a fixture to hide a discrepancy.
4. **No engine changes in this work** unless separately requested.

---

## M50.A — Harness prerequisites

The current suite cannot test the suspected bugs cleanly:

- `generators/spec.py::analysis()` has no `window` field; only recording fixtures get a
  `window` in `generators/manifest.py`.
- `tests/test_exact.py` and `tests/test_cross_check.py` call `analyze(...)` without
  passing `window`.
- `generators/ref/common.py::Context` always loads the whole file, never a window.
- Every generated analysis id equals the tool name, so one fixture cannot carry several
  window/resample variants.
- `harness/compare.py` has scalar/array/event/length checks but no exact time-array,
  `windowStart`, `sampleRate`, or `hopSize`/`frameSize` assertion, and no cross-result
  equality.

Changes:

- Add optional `window` and explicit `id` to `analysis()`; allow duplicate tool ids as
  long as `entry["id"]` is unique (`manifest.py` already enforces unique ids per fixture,
  as does `test_manifest.py`). Keep `id == tool` as the default so existing golden keys
  do not move.
- Extend `Context` with a window slice using an **independently defined half-open source
  interval**: samples whose timestamps satisfy `start <= n / sr < end`, i.e.
  `first = ceil(start * sr)`, `last = ceil(end * sr)`, slice `raw[first:last]`. Do **not**
  copy the engine's `floor(start * sr)..ceil(end * sr)` rule; an unaligned window plus a
  pulse just before `start` will then expose any boundary inclusion error. Expose the
  windowed samples/mono through the same `Context` interface so every `ref/*.py` builder
  sees the slice it is testing.
- Pass `entry.get("window")` through `tests/test_exact.py`, `tests/test_cross_check.py`,
  `harness/cases.py`, and the CLI driver. The CLI driver already supports
  `--start`/`--end`; `conftest.py::analyze` already accepts `window` and includes it in
  the cache key.
- Add comparison checks for results the harness currently cannot express: exact time
  arrays (zero-tolerance arrays, not only `jitterHops`), `windowStart`, `sampleRate`,
  `hopSize`/`frameSize`, and cross-result equality (times re-based by a known offset).
  Put them in `harness/compare.py` as check kinds so golden stays the source of truth;
  add a `test_harness.py` case for each new kind, including a deliberately broken golden
  failing loudly.
- Add an optional `filter` field to manifest analyses and the CLI invocation so
  conditioning with a real graph can be cross-checked. `hey-listen-cli analyze --filter`
  already accepts a DOT file or string. Use a small committed DOT fixture (one definition
  shared with the E2E conditioning case) rather than an inline string in two places. A
  two-node `input -> gain(0.5) -> output` graph is analytically testable without copying
  engine DSP.
- Keep golden regeneration deterministic; extend `test_generators_are_deterministic` to
  every new noise-bearing fixture (currently only `noise_white` is checked).
- Update `docs/development/008_reference-suite.md` for the new reference dependencies and
  tier semantics; update `tests/reference/pyproject.toml` and commit `uv.lock`. Record
  the Python floor change required by phonometry (`>=3.12`; NumPy 2 / SciPy 1.14
  compatibility with librosa/numba) and the Apache-2.0 dependency (MoSQITo), since the
  design note currently says BSD/MIT/ISC only. Record every reference library's licence
  in the note/acknowledgements rather than restating a policy that no longer holds.

---

## M50.B — Known-pulse and time-grid suite

The highest-priority workstream; it needs no new third-party libraries.

### Fixtures

Generate deterministic mono/stereo impulse fixtures at multiple rates and offsets. Use a
**single-sample impulse** (not `click_train`'s decaying sine) so the source event time is
unambiguous.

| Fixture | Signal | Purpose |
| --- | --- | --- |
| `pulse_at_zero` | unit impulse at sample 0, 48 kHz, 1 s | window 0 / first-sample boundary, padding and edge handling |
| `pulse_interior` | impulse at sample 24000 (0.5 s) | baseline absolute time |
| `pulse_offgrid` | impulse at a non-hop-aligned sample, e.g. 24037 | frame-start vs frame-centre, hop quantisation |
| `pulse_pre_window` | impulse at a sample just before a chosen non-aligned window start | window boundary inclusion/exclusion |
| `pulse_pair_48000` | two impulses at known absolute samples | interval check independent of time origin |
| `pulse_stereo` | known L/R impulses (same, shifted, one-sided) | spatial path and time grid |
| `pulse_am_70hz` / `pulse_am_4hz` | tone burst / AM burst at known start/end | perception time alignment and warm-up |

Add analyses on these fixtures at:

- window `[0, full]`
- a sample-aligned non-zero window, e.g. `[0.125, 0.875]`
- a **non-sample-aligned** non-zero window, e.g. `[0.12345, 0.87345]`
- windows where the impulse sits near the start, middle, and end
- `resampleTo`: `44_100`, `22_050`, and `24_000`

Each variant gets a distinct analysis `id` (M50.A) so the comparisons are addressable.

### Expected checks without copying the engine

From the fixture parameters, the absolute impulse time is `k / sr`. Assert:

- **Timestamp localisation:** the time of the peak/strongest frame/event in
  `result.times` (and for event tools, the event timestamp) equals the absolute source
  time within the tool's declared resolution. For STFT/perception tools, tolerance is
  declared from frame/hop resolution, not from `frame_times`; a systematic `fft / 2`
  (centre vs start) or `start` rebasing bias fails.
- **Support semantics:** for a frame-based result, the reported time must correspond to
  the frame support that contains the impulse under the documented convention. Compare
  `times[0]`, `hopSize`, and frame count.
- **Shift invariance:** run `[0, L]` on a fixture and `[S, S + L]` on a fixture whose
  content is the same absolute signal. After subtracting `S`, values and times must match
  within edge effects. Use a pulse in the middle so window-edge effects are not conflated
  with time-grid errors; separate edge tests place the pulse near both window edges.
- **Hop/FFT invariance:** re-run with different `hop` and `fftSize`; the absolute event
  time must stay stable, and the reported sampling convention must not silently change.
- **Window start field:** `windowStart` must equal the first-sample source time
  (`ceil(start * sr) / sr` under the stated rule), and all `times` must be absolute source
  seconds.
- **Cross-tool consistency:** for the same pulse, collect the peak/event time from
  `frameRms`, `spectrogram`, the `spectral*` series, `chromagram`/`melSpectrogram`/`mfcc`,
  `onsets`, `tempo`, `loudness`, `sharpness`, `roughness`, `fluctuationStrength`,
  `tonality`, `masking`, `spatial`, and `modulation`. Differences larger than the coarser
  tool's resolution are findings. Pay special attention to perception tools: the
  modulation pipeline's frame span is centre-based while reported `frame_times` are
  start-based; a burst fixture reveals any mismatch.
- **Perception warm-up/time grid:** for roughness/fluctuation, an AM burst starting after
  silence should have values concentrated inside the burst support; the first frames of a
  non-zero window must not show a different settling position than the same content in a
  zero-start window. For loudness/sharpness/tonality/masking, a tone burst must raise
  values in frames whose support overlaps the burst.
- **Resampling:**
  - Use `rawSamples` on a windowed pulse at the target rate to inspect the resampler
    directly.
  - Compare against `scipy.signal.resample_poly` (declared reference) for pulse time
    preservation, duration/length, passband amplitude, and above-target-Nyquist rejection.
  - Assert the pulse's reported absolute time is independent of the window start; this
    exposes a resampler whose phase/grid resets at the slice origin.
  - Test integer and non-integer ratios (`48000 -> 24000`, `48000 -> 44100`) and both
    zero and non-zero windows.

---

## M50.C — Conditioning and spatial-exception suite

- **Filter conditioning:** add deterministic filter-graph fixtures (gain `0.5`; a known
  one-pole low-pass whose impulse response is independently computed in Python; a graph
  with `input` nodes selecting L/R or downmix and multiple `output` channels). Expected
  results come from analytic / SciPy DSP, applied in the declared product order
  (mixdown -> filter -> resample). Cross-check levels, spectral levels, and times against
  no-filter runs.
- **Mixdown/channel selection:** stereo fixture with different content per channel;
  compare `channel=0`, `channel=1`, and downmix against independent NumPy references.
  Check `channel` out-of-range fallback behaviour (the CLI default channel is the downmix,
  not channel 0; `Context.selected_mono` treats an out-of-range channel as downmix — this
  documented rule is the expectation).
- **Spatial exception:**
  - Use the stereo impulse pairs and unequal-gain/anti-phase fixtures; mid/side and
    correlation have exact NumPy references.
  - Verify `spatial` reads L/R before channel selection and document whether changing
    `channel` affects it; test that this documented exception is actually honoured.
  - Compare `spatial`'s duplicated per-channel filter/resample path with the normal
    conditioning path on a dual-mono stereo signal (`L = R = mono`). Any difference beyond
    edge effects is a finding.
  - Test filtered/resampled `spatial` at zero and non-zero windows; check frame times
    against the known L/R delay.
  - Test mono rejection in both CLI and UI paths.
- **Preview vs analysis parity** is out of scope for the Python suite; add an E2E check
  only if the UI exposes preview output, and do not claim parity without measuring it.

---

## M50.D — Perception analyzers against phonometry and MoSQITo

### Dependencies and provenance

Pin exact versions (and commit hashes if needed) in `tests/reference/pyproject.toml` and
commit `uv.lock`; record the library name, version, and function in each golden entry and
in `REFERENCE_SOURCE`. No vendored WAVs unless licence/provenance is reviewed and
recorded; the preferred path is calling the libraries on our own deterministic fixtures.
If using their validation recordings, add a `SOURCES`/provenance note with licence and
exact version.

Because these libraries are heavy and some require Python 3.12+/NumPy 2, keep them in the
golden-generation dependency group if normal test runs only compare committed golden
files; CI's golden-regeneration job still installs them.

### Reference mapping

| Analyzer | Independent reference | How to treat |
| --- | --- | --- |
| `criticalBands` | Independent NumPy Bark/ERB band-power integration (standard tables + Parseval); phonometry band-energy/octave filters as secondary | numeric cross-check; a pure tone must land in the containing band; band sum matches total frame power |
| `loudness`, `specificLoudness` | phonometry Moore-Glasberg (ISO 532-2/3) and Zwicker (ISO 532-1); MoSQITo stationary loudness | numeric cross-check; compare sone/phon, N5/mean/max, and ERB/Cam distribution after matching calibration and band units |
| `sharpness` | phonometry DIN 45692; MoSQITo sharpness | numeric benchmark + ordering; the engine documents a custom `k`/weighting, so divergence is recorded as a model finding, not excused |
| `roughness` | phonometry ECMA-418-2 roughness; MoSQITo Daniel-Weber roughness | numeric benchmark on AM tones at several rates/depths + reference 1-asper condition + time-grid burst |
| `fluctuationStrength` | phonometry ECMA-418-2 fluctuation; MoSQITo Osses fluctuation strength | numeric benchmark at 1-8 Hz AM + vacil reference + time-grid burst |
| `tonality` | phonometry tone prominence / tonal audibility (ISO/PAS 20065) and ECMA-418-2 tonality; MoSQITo tonality; independent NumPy tonal-power share | the engine's `H` is a 0-1 custom ratio, not a standard tonality; compute an independent tonal-power ratio and compare trends/prominence; record as a model benchmark |
| `masking` | phonometry threshold-in-quiet (ISO 226) and tone prominence TNR/PR; if a numeric masking-threshold check is required, add a small independent ISO/IEC 11172-3-style Python model | no direct phonometry masking-curve equivalent; keep threshold-in-quiet/prominence checks and clearly label the masking-model comparison |
| `spatial` | analytic NumPy (already exact) | extend the exact tier as in M50.C |

### Calibration is part of correctness

Two calibration conventions must not be conflated: a full-scale sine's RMS is
`1 / sqrt(2)` FS, so `20 * log10(amplitude) + calibrationDbSpl` and a standard RMS-based
dB SPL differ. Libraries take physically calibrated signals and standard dB SPL is
RMS-based. The engine's `calibrationDbSpl` is described as "dB SPL of a full-scale sine",
and its code applies `20 log10(amplitude) + calibration`. Add explicit calibration
fixtures (e.g. a 1 kHz tone at a known RMS dB SPL with `calibrationDbSpl` set per the
documented convention and also under the standard RMS interpretation). This is likely to
expose a ~3 dB calibration discrepancy across `loudness`, `specificLoudness`, `sharpness`,
`roughness`, `fluctuationStrength`, `masking`, and `tonality`; record it as a finding with
the normative definition, not by redefining the reference.

### Fixtures for perception

Reuse and extend deterministic signals:

- 1 kHz tone at multiple levels/calibrations; 250 Hz, 500 Hz, 4 kHz, 8 kHz tones at equal
  level/loudness.
- AM tones at 4 Hz and 70 Hz, several depths/rates, 1 kHz carrier at a known SPL.
- Two-tone masking pairs (loud + quiet nearby), band-limited noise, white noise, harmonic
  mixture, tone bursts with silence before/after.
- 1-2 s durations; add windows at zero and non-zero start for the same content to catch
  rebasing/grid bugs.

### Tier semantics

Do not reclassify a custom model as conformant just because a third-party library
exists. Prefer an explicit tier or metadata:

- Keep `exact` and `cross-check` as today.
- Add a `benchmark` (or `proxy`) tier for third-party model comparisons where the
  engine's `about()` disclaims conformance; each golden entry records `referenceKind`
  (`standard-cross-check` vs `model-benchmark`). A mismatch still produces a finding and
  xfail; the distinction prevents the landing/accuracy page from claiming conformance the
  product does not assert.
- Update every tier ratchet together: `harness/tiers.py`, `tests/test_tiers.py`,
  `generators/spec.py::REFERENCE_SOURCE`, `generators/golden.py::TIERED`,
  `harness/cases.py`, `tests/test_manifest.py`, `tests/test_sanity.py` (tools remaining in
  sanity still need handlers), and `FINDINGS.md`. If adding a tier changes the landing
  accuracy page, update the page and check the landing build.

---

## M50.E — Extending `tests/e2e/specs/e-correctness.spec.ts`

Two distinct goals: proving the frontend did not corrupt the data, and proving
correctness through the UI. Put shared helpers in `tests/e2e/support/` (a new
`correctness.ts` for the golden loader; the timeline helpers in existing timeline support)
rather than growing the spec past the size ceiling or duplicating geometry.

### A. Frontend did not corrupt the data (parity / contract)

- Add a small E2E helper that loads the committed `tests/reference/golden/*.json` checks
  and applies the same path/tolerance semantics to UI-visible values. Keep golden as the
  single source of expected numbers; do not copy constants into TS.
- Use `startInvokeCounts()` / `lastInvokeArgs("run_analysis")` to assert the exact request
  the UI sent: `start`, `end`, `params` (including `resampleTo`, `channel`, `fftSize`,
  `hop`, `windowFn`, frequency range), per-tool `options` (including `calibrationDbSpl`),
  and active filter/graph revision. Remember the command shape is
  `{ request: AnalysisRequest }` plus the progress channel.
- Compare rendered readout cards (`.readout-card-value`) against the golden-derived
  expected value for readout-capable analyzers.
- Compare the UI-requested `run_analysis` result against a direct
  `invokeCore("run_analysis")` result with the same request, then against golden. This
  catches frontend parameter merging/serialization, window selection, option plumbing,
  and unit/rounding mistakes.
- For series charts, assert the chart's axis/readout at a known x position (using the
  existing hover/cursor readout machinery or a minimal existing test seam) places a known
  pulse at its correct source time; this catches time-axis mapping and frontend
  "frame-centre" relabelling that a backend-only test cannot see.

### Timeline consistency

The Timeline is the UI's authority for source seconds; every E2E correctness case should
be checked against it, not only against the backend result.

- **Window readout == request == result:** set the window through the numeric fields
  (`SEL.windowStart` / `SEL.windowEnd` in the popover, using `setInputValue`) to zero and
  to a non-aligned non-zero start; read `.timeline-readout` (already exposed as
  `timelineReadoutText()` in `tests/e2e/support/source.ts`) and assert the captured
  `run_analysis` request `start`/`end` equals the timeline's displayed window, and that
  the result's `windowStart` matches the independent first-sample rule. Tolerance is the
  readout's `m:ss.ss` display precision (10 ms); do not widen it to hide a rebase.
- **Absolute time at a known pulse:** place the timeline playhead/pointer at the pulse's
  known source time `k / sr` (using the pointer geometry and window helpers in
  `tests/e2e/support/timelinePrecision.ts`; do not copy `PLOT_PAD` into the spec) and assert
  the timeline position readout (`SEL.timelinePosition`) and the shared chart/timeline
  cursor resolve to that absolute source time. After selecting a non-zero window, both
  must still report absolute source seconds — not window-relative seconds — and the
  series chart's x position for the pulse must agree with the timeline within the chart's
  pixel/bin resolution.
- **Resampling keeps the source-time axis:** after changing the shared analysis rate to
  22.05/44.1 kHz, assert the timeline duration and window are unchanged, and that a
  pulse's reported/readout time on the timeline is still source seconds, not target-rate
  seconds.
- **Resolution honesty:** for an off-grid pulse or a tool whose declared resolution is
  below the timeline's 10 ms display formatting, use the timeline for origin/window
  consistency and take the fine-grained localisation from the chart cursor plus the
  captured result. State which tolerance source each assertion uses.
- Reuse one shared timeline-readout/window parser in `tests/e2e/support/`; the existing
  per-spec duplicates are not extended.

### B. Correctness through the UI

Add cases mirroring the new reference groups:

- **Time grid / window:** open pulse fixtures, set the window via the numeric
  `windowStart`/`windowEnd` controls to zero and non-aligned non-zero starts, run
  `frameRms`, `spectrogram`, `onsets`, `levels`; verify the captured request window and
  rendered values/time readouts against golden, plus the timeline consistency above.
  Check `windowStart` and returned times through `invokeCore` using the captured request.
- **Resampling:** change the shared analysis-rate control to 22.05/44.1 kHz through the
  UI, run `levels`, `spectrum`, `loudness`; assert the captured request has `resampleTo`
  and the rendered readouts/peak frequency match the target-rate golden.
- **Conditioning:** apply the gain filter fixture through the graph editor; assert the
  captured filter and a -6.02 dB level change; verify reverting the filter restores the
  reference value.
- **Spatial exception:** open the stereo fixture, run `spatial` with downmix/Left/Right
  and with a filter; assert mid/side/correlation readouts against exact expectations and
  confirm whether the documented channel exemption holds through the UI. Also check the
  mono-source error is surfaced rather than showing stale/empty data.
- **Perception/calibration:** run `loudness`, `sharpness`, `roughness`,
  `fluctuationStrength`, `tonality`, `masking` with calibration set through the UI params
  popover; compare rendered cards/summary values to golden (or direct `invokeCore` for
  unrendered series), checking option plumbing and units.
- **Negative controls:** deliberately mock/shift a frontend param or mutate a golden copy
  in a dedicated test to prove the E2E comparison fails loudly, mirroring
  `tests/reference/tests/test_harness.py::test_a_broken_golden_value_fails_loudly`.

### Shared fixture definitions

E2E fixtures should be generated from the same committed fixture parameter definitions as
the reference suite where practical. The committed `tests/reference/manifest.json` is the
single parameter table: have `tests/e2e/support/fixtures.ts` read the pulse/burst entries it
needs and write those WAVs (both suites emit PCM_16), extending `FIXTURES` and
`FIXTURE_SECONDS` accordingly, with a parity check that generated sample rate, duration,
channel count, and impulse sample index match the manifest (and a byte-parity check
where the writers agree). Keep one definition per signal to avoid drift.

---

## M50.F — Docs, findings, landing, CI

- Extend `tests/reference/FINDINGS.md` for every mismatch found, structured as analyzer /
  fixture & window / reference library + version / expected / actual / predeclared
  tolerance / suspected area; mark the corresponding test xfail with the id.
- Update `docs/development/008_reference-suite.md` (dependencies, provenance, tier
  semantics, windowed analyses, time-grid and conditioning coverage), the reference
  `README.md`, `pyproject.toml`, and `uv.lock`.
- Update the landing accuracy page data if the tier set or reference labels change; run
  `npm run check:landing` and `npm run build:landing` when they do.
- Keep the CI golden-regeneration `git diff --exit-code` gate green and add the
  golden-generation dependency group to the CI job that regenerates golden data.

---

## Delivery order and acceptance

1. **Harness prerequisites** (M50.A) — windowed generated analyses, independent
   window-slice reference, unique analysis ids, filter option, golden/version plumbing.
2. **Pulse/time-grid suite** (M50.B) — zero vs non-zero, aligned/unaligned, hop/FFT
   changes, all families; record findings.
3. **Conditioning/resampling/spatial suite** (M50.C) — filter graphs, channel selection,
   resampler vs SciPy, spatial duplicate-path checks; record findings.
4. **Perception benchmark suite** (M50.D) — pin phonometry/MoSQITo, add calibration and
   model fixtures, compute independent golden, record findings including the calibration
   convention.
5. **E2E mirror suite** (M50.E) — golden-loaded UI checks, captured-request assertions,
   window/resample/spatial/perception cases, timeline consistency, negative controls.
6. **Docs/CI** (M50.F) — findings, design note, landing accuracy data, CI gates.

Acceptance criteria:

- Every analyzer in `AnalyzerId` has at least one time-grid/window case (pulse or burst),
  and every perception analyzer has a documented reference comparison or an explicit "no
  direct library equivalent" entry.
- Every mismatch is a structured finding (analyzer, fixture/window, reference library +
  version, expected, actual, predeclared tolerance, suspected area) and is xfailed; no
  tolerance is tuned after seeing the engine output.
- The same golden expectations drive both CLI reference tests and UI checks, and the UI
  checks fail if the frontend changes the request window/params/options or corrupts
  displayed values.
- E2E correctness checks agree with the Timeline: the displayed window equals the captured
  request, and a known pulse resolves to the same absolute source time in the timeline,
  the chart cursor, and the result.
- Validation commands: `uv run --directory tests/reference python -m generators.build`,
  `uv run --directory tests/reference --group golden python -m generators.golden`,
  `uv run --directory tests/reference pytest`,
  `npm run typecheck`,
  `npm run test:e2e -- --spec tests/e2e/specs/e-correctness.spec.ts`, plus
  `npm run check:landing` (and `npm run build:landing` if the accuracy page is affected).
  Run `npm run maid` once before handoff.

## Out of scope

- Changing analyzer numerics, DSP, resampling, or the spatial path. M50 characterises and
  records discrepancies; fixes are separate milestones.
- Golden regeneration on every normal `pytest` run (heavy references stay in the
  golden-generation group).
- Preview-vs-analysis parity, except where a measured E2E check is explicitly added.
- Re-localising manual pages or landing prose (no user-facing copy change unless the
  accuracy page changes with the tier set).

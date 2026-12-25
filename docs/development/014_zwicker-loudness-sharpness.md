# M50.H — ISO 532-1 Zwicker loudness + DIN 45692 sharpness

## Framing

M50.G resolved every deterministic engine bug; two findings remain Open, and both are the
*same* root, not an engine defect: the engine ships **one** stationary loudness model
(Moore–Glasberg, the ISO 532-2 family), while

- **F-9**'s three steady `maxSone`/`n5Sone` checks compare against phonometry
  `loudness_zwicker` / MoSQITo `loudness_zwst` (ISO 532-1), and
- **F-10**'s four sharpness checks compare against `sharpness_din`, which is **defined** on
  the ISO 532-1 Zwicker specific-loudness pattern.

So Zwicker is not a bug to fix — it is a *second standard* for the same quantity. This
milestone adds it as a model, and retires both findings by converging on that model's
reference values (never by editing goldens or loosening tolerances).

## Design decision: an option, not a new analyzer

MG and Zwicker answer the same question with a different standard, and — crucially — the
frontend already reuses one chart per surface:

- `loudness` is readout cards over `LoudnessResult`, which already carries `model` and
  `standard` string fields (today `"Moore–Glasberg / ISO 532-2 family approximation"` /
  `"ISO 532-2"`).
- `specificLoudness` is a `MatrixView` heatmap whose band axis is already data, not chart
  structure: `model` (`"specificLoudness"`), `unit` (`"sone/Cam"`), `bands`/`band_edges`.
  Switching the axis to Bark changes those *values*, not the component.

Per the project's "typed ids, not strings" rule, the model is one enum
`LoudnessModel { MooreGlasberg, Zwicker }`, an option on the existing
`AnalyzerId::Loudness` (and `specificLoudness`) — not a parallel id. The default stays
`MooreGlasberg` so current users see no change.

Following the existing option convention (`scale`: `0 = Bark, 1 = ERB`), the option
crosses the wire as the numeric key `loudnessModel` (`0 = Moore–Glasberg`, `1 = Zwicker`)
and is parsed once at the boundary into the `LoudnessModel` enum. A string-valued option
would ripple through the numeric `ToolOptions` store, project serialisation and MCP; the
`scale`/`Detrend` pattern is the established way to carry an enum option.

### Sharpness always uses Zwicker

DIN 45692 is *defined* on the Zwicker specific-loudness pattern, so `sharpness` computes
from the Zwicker `N'(z)` regardless of the `loudness` option. This is standard-correct, not
a coupling bug; it is why `about()` moves from a disclaimer to a DIN 45692 conformance
claim once the model exists.

---

## M50.H.A — the stationary Zwicker model (internal port)

Port the **stationary** Zwicker core only (the time-varying method is not needed for F-9/F-10,
which are steady-tone, full-window checks).

1. `psychoacoustics/zwicker.rs` + `zwicker_data.rs` — Tables A.1–A.9 digit-for-digit, plus
   the stationary core: `_corrected_intensities` (outer/middle-ear `A0`) →
   `_lcb_levels` (critical-band grouping) → `_core_loudness` (the A.8/A.9 slope state
   machine) → `_sone_to_phon`.
2. **Port the Annex A 48 kHz one-third-octave filterbank too** (Tables A.1/A.2, three
   cascaded biquads × 28 bands), not STFT band powers. Measured during scoping: feeding
   clean STFT 1/3-octave band levels into the core is 1–7% low at 250–500 Hz but 14% low at
   4 kHz and 18% low at 8 kHz, because the normative filterbank's bands leak broadly (a 250 Hz
   tone lands at 20–40 dB in distant bands). 8 kHz is outside the 15% sone tolerance, so the
   equivalence risk resolves to "port the filterbank".
   Entry points: `band_points(mono, sample_rate, calibration)` / per-frame band levels via the
   filterbank, and `from_band_levels(&[f64; 28]) -> ZwickerLoudness { specific: 240 Bark
   samples at 0.1 Bark, sone, phon }`. Resample the window to 48 kHz with the engine's
   `pcm::resample_poly` (equivalent to scipy) when the analysis rate differs.
3. Cross-check digit-for-digit against phonometry `loudness_zwicker` / `sharpness_din` on the
   existing perception fixtures; add a `zwicker` entry to `REFERENCE_SOURCE`.

**Validation:** `cargo test` filtered (no goldens, no bindings changed yet).

---

## M50.H.B — surface + disposition (retire F-9 / F-10)

1. Add `LoudnessModel` as an option on `loudness`; `specificLoudness` reports on the Bark axis
   in Zwicker mode (`unit` `"sone/Bark"`, `model` axis label, 240 Bark bands). Regenerate
   `src/bindings/`.
2. Re-point `tools/sharpness.rs` to the Zwicker `N'(z)` (240 samples at 0.1 Bark) and the
   DIN 45692 clause 5.2 derived normalization constant `k = 0.10793808092894165` (so the
   clause 6 reference sound reads 1.00 acum; the old literal `0.11` was ~2% high); flip
   `about()` to DIN 45692 conformance. Keep the contribution grid columns labelled by Hz
   (`bark_to_hz(z)`) so the frontend drill-down axis stays valid.
   Reference generator: `ref_loudness` picks its expected model from the entry's
   `loudnessModel` option (MG mode → phonometry MG for all summary checks; Zwicker mode →
   phonometry Zwicker + MoSQITo for `n5Sone`), and Zwicker-mode `loudness` analyses are
   added to the steady fixtures so the option is exercised.
   Note: the Rust `loudness` summary computes `n5Phon` through `sone_to_phon`; the MG and
   Zwicker phon curves agree to <0.01 phon above 1 sone and within 1 phon below it.
3. Regenerate goldens: `loudness` in Zwicker mode → F-9's three steady checks now compare
   engine-Zwicker vs phonometry/MoSQITo Zwicker (retire); sharpness goldens → engine-Zwicker-DIN
   vs `sharpness_din` (retire F-10).
4. Flip xfails; move F-9/F-10 to **Resolved** in `FINDINGS.md`; update `012`/`013`, the
   landing accuracy page (reads open findings, so it drops them automatically).
5. E2E: `e-perception`/`e-correctness` load regenerated goldens; add a `loudnessModel`
   captured-request assertion if it becomes a UI param.
6. **M50.H.B3 — filterbank edge frames (F-15).** The causal Annex A filterbank rings past
   an abrupt burst end and has a start-up transient in frame 0. The Zwicker frame path
   gates a frame whose own raw samples are near-digital silence (−120 dB below the loudest
   frame) to zero loudness, and the stationary sharpness reference compares both libraries
   against the settled (`max`) frame rather than the series minimum. No golden expected
   value or tolerance changes.
7. **M50.H.B4 — uncalibrated Zwicker is relative, not muted.** With `calibrationDbSpl`
   at its default `0` the ISO 532-1 core treated digital full scale as 0 dB SPL, so every
   band fell below `LTQ_THRESHOLD`: the pattern was all-zero and `sharpness` (which is
   always Zwicker, and returns no value for a zero pattern) showed its empty state.
   The Zwicker path now takes digital full scale as a nominal 1 Pa = 94 dB SPL when
   uncalibrated (`NOMINAL_FULL_SCALE_DB_SPL`), so the
   run stays `calibrated: false` with relative values instead of all-null. Calibrated
   runs — every reference golden — are unchanged; a Rust test pins non-empty uncalibrated
   sharpness.

---

## Delivery order & acceptance

1. **H.A** — stationary Zwicker model, digit-for-digit vs phonometry, no surface.
2. **H.B** — `LoudnessModel` option + Bark `specificLoudness` + Zwicker sharpness; retire
   F-9/F-10; regenerate goldens, flip xfails, update findings/docs/landing.

**Acceptance:** F-9 and F-10 both move to Resolved with a regression test and a diff-clean
golden; the default (MG) loudness answer is byte-identical to today; `about()` for `loudness`
names the selected model and `sharpness` claims DIN 45692 conformance.

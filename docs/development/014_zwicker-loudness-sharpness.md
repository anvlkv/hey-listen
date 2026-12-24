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
`LoudnessModel { MooreGlasberg, Zwicker }` (strum + serde + `ts_rs`), an option on the
existing `AnalyzerId::Loudness` — not a parallel id. The default stays `MooreGlasberg` so
current users see no change.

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
2. Entry point `zwicker_from_band_levels(&[f64; 28]) -> { N'(z) on Bark (240, 0…24), N, LN }`,
   fed the 28 one-third-octave band powers from the existing `band_power_stft` (F-8) — **not**
   the normative 48 kHz SOS filterbank. This is the one equivalence risk; verify with a tone
   whose energy lands in exactly one band, against `loudness_zwicker_from_spectrum`.
3. Cross-check digit-for-digit against phonometry `loudness_zwicker_from_spectrum` on the
   existing perception fixtures; add a `zwicker` entry to `REFERENCE_SOURCE`.

**Validation:** `cargo test` filtered (no goldens, no bindings changed yet).

---

## M50.H.B — surface + disposition (retire F-9 / F-10)

1. Add `LoudnessModel` as an option on `loudness`; `specificLoudness` reports on the Bark axis
   in Zwicker mode (`unit` `"sone/Bark"`, `model` axis label, 240 Bark bands). Regenerate
   `src/bindings/`.
2. Re-point `tools/sharpness.rs` to the Zwicker `N'(z)`; flip `about()` to DIN 45692
   conformance.
3. Regenerate goldens: `loudness` in Zwicker mode → F-9's three steady checks now compare
   engine-Zwicker vs phonometry/MoSQITo Zwicker (retire); sharpness goldens → engine-Zwicker-DIN
   vs `sharpness_din` (retire F-10).
4. Flip xfails; move F-9/F-10 to **Resolved** in `FINDINGS.md`; update `012`/`013`, the
   landing accuracy page (reads open findings, so it drops them automatically).
5. E2E: `e-perception`/`e-correctness` load regenerated goldens; add a `loudnessModel`
   captured-request assertion if it becomes a UI param.

---

## Delivery order & acceptance

1. **H.A** — stationary Zwicker model, digit-for-digit vs phonometry, no surface.
2. **H.B** — `LoudnessModel` option + Bark `specificLoudness` + Zwicker sharpness; retire
   F-9/F-10; regenerate goldens, flip xfails, update findings/docs/landing.

**Acceptance:** F-9 and F-10 both move to Resolved with a regression test and a diff-clean
golden; the default (MG) loudness answer is byte-identical to today; `about()` for `loudness`
names the selected model and `sharpness` claims DIN 45692 conformance.

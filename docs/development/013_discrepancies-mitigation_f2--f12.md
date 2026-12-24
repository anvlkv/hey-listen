# M50.G — Resolving F-2 … F-14: fixing the implementation

## Framing

M50's rule #1 ("the reference defines truth, never the engine; no engine changes") is now explicitly inverted: this work **changes the engine** so it converges on the reference's independent expected values. The reference suite's golden values, tolerances, and fixture definitions do **not** change; instead the engine output moves to meet them, and each finding is retired by moving it to **Resolved** in `tests/reference/FINDINGS.md`, removing its `KNOWN_FINDINGS` xfail, and regenerating goldens to confirm the diff collapses to zero.

Two categories of finding need different treatment, and we've kept them separate below:

- **Deterministic bugs** (wrong slice rule, wrong rebase origin, resampler length/cutoff, timestamp convention mismatch, ±1-vs-±2 lobe asymmetry, peak-vs-RMS calibration) — these have a single, provable correct answer and should be fixed outright.
- **Model-conformance gaps** (Moore–Glasberg vs ISO 532-2, DIN 45692 sharpness, ECMA-418-2 roughness/fluctuation, codec-style masking) — these are *documented approximations*, so "fix" is a decision, not an obvious patch. I recommend a per-finding disposition (port / align constants / formally document) rather than blindly converging.

The **critical path** is F-8 first: it injects a ~3.01 dB (plus Hann ~1.76 dB) offset into every calibrated perception tool, so F-9…F-13 are currently measured through that offset. Fix F-8, re-run, and only the *residual* gap remains for the model findings.

---

## Cluster A — window slicing & time origin (F-2)

**Root cause (confirmed in code):** `batch.rs::slice_window` computes `first = floor(start*sr)` while `last = ceil(end*sr)` — inconsistent with the independent half-open rule `start ≤ n/sr < end` (both should be `ceil`). Separately, `run_window_with` passes the *requested* `start` as the `rebase` origin, so `windowStart = 0.12345` and times are shifted by the requested value rather than the first-sample source time.

**Fix:**
1. `slice_window`: `first = ceil(start*sr)`, keep `last = ceil(end*sr)`.
2. `run_window_with`: compute `origin = first as f64 / sample_rate` and pass that to `run_region_with(..., rebase = origin, ...)` instead of `start`.

Because `rebase()` (in `results/rebase.rs`) sets `window_start` and shifts every `times`/onset/note span by that origin, a single change at the call site fixes `windowStart`, `times`, `frameRms` frame count, and `spectrogram_frames`/`waveform_times` (both derive from `window_start`) at once.

**Validation:** the F-2 xfail test (`pulse_pre_window`, unaligned windows) flips to pass; the 149-vs-150 frame count and `levels.peak = 0` (pulse at 5925 excluded) become asserted truths. Regenerate goldens for every unaligned-window analysis; aligned windows (`floor == ceil`) are unaffected. E2E `e-timeline-window` T3/T4 (origin rule, 10 ms field precision) should be re-checked — the field still rounds to ms, but the *request→core* path now sends the rounded value, so the captured-request assertion may need its precision note revisited.

**Reference:** analytic half-open interval (no library) — already encoded in `tests/reference/generators/ref/common.py`.

---

## Cluster B — resampler (F-3)

**Root cause:** `pcm.rs::resample_linear` uses `out_len = round(n·ratio)` (reference is `ceil`) and `anti_alias_lowpass` with `cutoff = 0.45·ratio = 0.9×` target Nyquist, which shaves the impulse peak to ~0.90× the `resample_poly` value. The linear interpolation stage is also only approximate for non-integer ratios.

**Fix (two tiers):**
1. **Cheap/correct-first:** `out_len = ceil(n·up/down)`; move the anti-alias cutoff to the target Nyquist (`cutoff = 0.5·ratio`, transition band to ~`0.5·ratio`) so a band-limited impulse peak hits `ratio × amplitude`.
2. **Match the declared reference properly:** replace linear interpolation with a polyphase / windowed-sinc resampler equivalent to `scipy.signal.resample_poly` (the reference already names it). This is the real fix for the `0.90×` amplitude and for non-integer ratios like 48000→44100.

**Cross-cutting impact (must call out):** `resample_linear` is shared with the **preview path** (`audio/pcm.rs` is used by preview playback) and the spatial duplicate path — changing it changes preview output and the spatial/conditioning parity the M50.C suite checks. Scope the change to the analysis path or accept preview changes deliberately.

**Validation:** F-3 xfail (`pulse_interior` at 24000/44100/22050) flips; peak `0.400201 / 0.735485 / 0.367742` and `ceil` lengths (`18000`, `33075`) become assertions. Re-run `test_time_grid*` pulse-time-preservation (must still hold within one source sample).

**Reference:** `scipy.signal.resample_poly` (scipy 1.17.1).

---

## Cluster C — pitch timestamp convention (F-4)

**Root cause:** `pyin.rs::detect` and oxiaudio `PitchTracker` (YIN) emit frame-**centre** times (`(i·hop + fft/2)/sr`), but `dispatch.rs`'s `PitchAutocorr` path feeds `oxiaudio::dsp::detect_pitch_autocorr`'s frames — which emit frame-**start** `time_seconds` — straight into `pitch_series`. So `pitchAutocorr.times[0] = 0.5` while YIN/pYIN report `0.521333`.

**Fix:** normalize the autocorrelation timestamps to frame-centre before `pitch_series`, i.e. re-derive `time = (i·hop + fft/2)/sr` (or add `fft/(2·sr)` to the library's start times). This makes all three `PitchResult` tracks share one convention, matching the documented one.

The **voicedFrames** edge discrepancy (YIN 97 vs librosa 98; pYIN 96) is a *voicing-threshold-at-burst-edge* issue partly inside oxiaudio's `detect_pitch_*`. Disposition:
- Timestamp normalization: fix in-engine (self-contained).
- Edge voicing: attempt to match librosa's `yin`/`pyin` threshold/edge rule; if it requires an oxiaudio change, record as a dependency-follow-up (mirror the F-1 fork-pin pattern) rather than papering over it.

**Reference:** librosa 0.11.0 `yin` / `pyin` (voiced = finite f0 on a non-silent frame).

---

## Cluster D — modulation time-grid & warm-up (F-6, F-7)

**Root cause:** `modulation/stream.rs::frame_span` centres each integration window on `frame·hop/sr` (a start-based time) while the *reported* `times` are start-based (`frame_times`), so the centre is displaced by half a window — the source of F-6's stray post-burst frames. The `settle` warm-up is primed from the slice origin (`Pass::new` runs warm-up on the envelope's own start), so a shifted window starts mid-silence with a silent envelope — F-7.

**Fix:**
1. Align `frame_span` so a frame's integration window is centred on the frame's *reported centre* (shift by `+ window/2`, or report centre-based times consistently), so post-burst ring-out doesn't spill into silence-labelled frames.
2. Make warm-up **window-position-independent**: prime the modulation filter/envelope with a fixed pre-roll (e.g. run the settle pass over a fixed-length padded prefix, or seed the filter state from the source signal rather than the slice origin) so the first 200 ms of a non-zero window reads identically to the same absolute content at zero-start.

**Validation:** F-6 (outside-burst ≤ 25 % of in-burst) and F-7 (first 200 ms matches within tolerance across window starts) flip. The modulation pipeline is shared by `roughness`/`fluctuationStrength`/`modulation`, so re-run those goldens and the M20/D-18 note-breakdown tests.

**Reference:** analytic burst-support / window-consistency rules (NumPy arrays, no library model) already in `tests/reference/generators/pulse_fixtures.py`.

**Resolved (M50.G.E) — what was actually done:** the reported `times` stay the start-based `i·hop/sr` grid, and that time is documented as the **centre** of the frame's integration window (`[t − w/2, t + w/2)`), so the support is already consistent with the label; the F-6 stray frames were a *wild value*, not a displaced centre: a window mostly in digital silence divided the modulation filter's ring (ringing at the target rate after the envelope dropped to zero) by its near-zero window-mean envelope. `stream.rs::Pass::predominantly_present` now gates a frame to a gap unless sound occupies at least half its window (a block counts as sound above the window's own 40 dB `BAND_GATE`, and digital silence never counts) — because the window is centred on the label, that is the rule that a frame labelled in silence carries no value; a forward `[t, t + w]` support was measured and rejected (inside-burst edge frames would read inflated values for ~a window before the burst end). F-7 is fixed with the contained zero pre-roll: `Pass::new` feeds one window (at least the modulation filter's `settle`) of silence before the selection, `frame_span` shifts by the pre-roll, and the pre-roll frames are not emitted — so a shifted window's early frames integrate the same zeros the zero-start window saw at that absolute time and the warm-up never replays the slice's own first samples. Convention documented in `modulation.rs` / `modulation/stream.rs`; regression tests in `tests/test_time_grid_perception.py` and `psychoacoustics/modulation/tests.rs`.

---

## Cluster E — calibration convention (F-8) — *the master key*

**Root cause:** `loudness.rs::frame_levels` computes `20·log10(magnitude) + calibration` on the shared STFT's **coherent-gain amplitude** spectrum (a bin-centred full-scale sine reads 0 dBFS), but standard dB SPL is RMS — a full-scale sine's RMS is `1/√2`, i.e. 3.01 dB lower. `frameSplDb` already uses RMS (`frame_rms_db`). `masking.rs` independently builds `10·log10(mean magnitude²)` from the *amplitude* path, which adds the same 3.01 dB **plus** a ~1.76 dB Hann amplitude-vs-power bin normalization.

**Fix:** make every calibrated perception path use a **Parseval-correct power** level so a full-scale sine maps to its RMS (its `frameSplDb` value), not its component amplitude:
1. `frame_levels`: switch to power-normalized dB (`10·log10(mag² · window_power_norm)` + calibration), or equivalently subtract the 3.01 dB peak→RMS constant *and* apply the Hann/enbin power normalization so bin powers sum to signal power.
2. `masking.rs`: build `spectrum_db` from the **power** spectrum (same normalization), not `mean amplitude²`.

This single convention fix reaches `loudness`, `specificLoudness`, `sharpness`, `roughness`, `fluctuationStrength`, `masking`, and the `tonality` dB-path consistently (tonality's dimensionless `H` cancels the common offset, as its `about()` notes — F-14 is unaffected by the offset and is a separate bug).

**Decision to record:** the option is documented as "dB SPL of a full-scale sine". The fix adopts the standard RMS interpretation (consistent with `frameSplDb` and the reference). Document the convention explicitly in the option's help/`about()`.

**Validation:** the calibration fixtures (`perception_cal_documented`, `perception_cal_rms`) converge: `loudness` meanSone/n5Phon, `masking` 1 kHz bin, `specificLoudness` band 3694 all move to the reference values within tolerance *before* the model-gap findings are re-measured.

**Reference:** phonometry `loudness_moore_glasberg` / `loudness_zwicker` / `hearing_threshold`, MoSQITo `loudness_zwst`; NumPy Parseval STFT.

---

## Cluster F — model conformance (F-9 … F-13) and the ±1 bin bug (F-14)

After F-8, re-measure; the *residual* gap is a genuine model question. Disposition table:

| Finding | Nature | Recommended fix | Reference to consult |
| --- | --- | --- | --- |
| **F-14** | **Deterministic bug** — `prominence()` excludes `abs_diff < MAIN_LOBE_BINS` (=<2, i.e. ±1 bin) but `detect_tonal()` sums `±2` bins, so a partial-burst frame's own ±2-bin leakage blocks its peak | Fix the neighbourhood exclusion to `<= MAIN_LOBE_BINS` (±2) so main-lobe leakage is never a "neighbour". Self-contained. | analytic MPEG tonal-power share |
| **F-9** loudness | Model gap vs ISO 532-2/1 | **Port** the exact MG/Zwicker algorithm (excitation smoothing, level-dependent compression, binaural) matching phonometry's `loudness_moore_glasberg`/`loudness_zwicker`; or formally document as non-conforming and keep as a benchmark finding. This is the largest port. | phonometry `loudness_moore_glasberg.py`, `zwicker.py`, `moore_glasberg_time.py` |
| **F-10** sharpness | **Model basis** — the DIN 45692 `g(z)`/`k` weighting is right, but it is applied to the engine's **Moore–Glasberg** specific-loudness pattern while phonometry's `sharpness_din` golden derives from the **ISO 532-1 Zwicker** stationary pattern | Apply DIN 45692 to phonometry's MG pattern: 0.3032/0.5682/2.4598/5.7487 vs golden (Zwicker) 0.3697/0.6340/2.8194/6.4631 — ratios 0.82–0.90, matching the engine's 0.2961/0.5590/2.4783/5.8893. The residual is the specific-loudness model, not the weighting; documented disposition. | phonometry `sharpness.py::sharpness_din`, MoSQITo `sharpness_din_st` |
| **F-11** roughness | Model gap vs ECMA-418-2 / Daniel–Weber (depth + rate response) | Align the band-envelope filterbank/level taper to one named model (`roughness_ecma` or `roughness_dw`), or keep as documented divergence. | phonometry `_roughness_ecma.py::roughness_ecma`, MoSQITo `roughness_dw` |
| **F-12** fluctuation | Model gap (rate + nonzero-window, shares F-7 root) | Fix F-7 first (warm-up); then align 4 Hz weighting to `fluctuation_strength_ecma`/Osses. | phonometry `_fluctuation_strength_ecma.py`, `_fluctuation_strength.py` |
| **F-13** masking | ~4.77 dB is F-8 + Hann (fixes); residual is model (index/spreading) | Fix the power normalization (F-8) + Hann correction first; then decide whether to converge the masking index/spreading to the ISO/IEC 11172-3 model or document. | phonometry `hearing_threshold`, independent NumPy 11172-3 model |

**Recommendation:** fix F-8 + F-14 + the deterministic clusters unconditionally; for F-9…F-13, make a per-finding *disposition* decision (port vs. formally document) rather than a blanket port — a full ISO 532-2/1 + ECMA-418-2 port is a milestone in itself and touches the shared `psychoacoustics/` models used by several tools. The `about()` disclaimers become either removed (if conformant) or tightened with the specific remaining divergence.

**Status (M50.G.G):** F-9 is **narrowed, not resolved**. The engine's Moore–Glasberg model matches phonometry MG on `meanSone`/`n5Phon` and, after `analyze_frame` reports `specific` as the per-ear pattern before binaural inhibition (ISO 532-2 convention, `sone`/`phon` keep the two-ear total), on the `specificLoudness` calibration fixtures. Only three steady checks remain xfailed (`perception_tone_250`/`_8k` `maxSone`, `perception_harmonic` `n5Sone`): their expected values are Zwicker/MoSQITo, which differ from MG beyond the shared 15 % tolerance (measured 43 %, 66 %, 13 %). Disposition: documented cross-model spread, pending a decision whether to compare steady `maxSone`/`n5Sone` against the engine's declared MG model or to add an ISO 532-1 Zwicker model.

**Status (M50.G.I):** F-10 is **narrowed, not resolved**. The engine's DIN 45692 `g(z)`/`k = 0.11` weighting is applied to its own Moore–Glasberg specific-loudness pattern; the golden `sharpness_din` (phonometry) derives from the ISO 532-1 Zwicker stationary pattern. Applying the same DIN moment to phonometry's MG pattern gives 0.3032 / 0.5682 / 2.4598 / 5.7487 acum for tone_250/500/4k/8k against the golden 0.3697 / 0.6340 / 2.8194 / 6.4631 (ratios 0.82 / 0.90 / 0.87 / 0.89), matching the engine's 0.2961 / 0.5590 / 2.4783 / 5.8893 — so the weighting is consistent and only the model basis differs. Disposition: documented model-basis difference; resolving it needs an ISO 532-1 Zwicker stationary loudness implementation in the engine (follow-up milestone), and the engine's `about()` already disclaims DIN 45692 conformance. The four `perception_tone_*` sharpness checks stay xfailed.

**Status (M50.H):** F-9 and F-10 are **resolved**. `M50.H.A` (`2002c89`) added the stationary ISO 532-1 Zwicker model with its Annex A 48 kHz one-third-octave filterbank, and `M50.H.B1` (`e1f3ea5`) exposed both models as the `loudnessModel` option (`0 = Moore–Glasberg`, `1 = Zwicker`) and moved `sharpness` onto the Zwicker `N'(z)` pattern with the DIN 45692 clause 5.2 derived `k = 0.10793808092894165`. The reference `ref_loudness` is now model-aware (MG mode compares every summary against phonometry MG; Zwicker mode compares `meanSone`/`maxSone`/`n5Phon` against phonometry Zwicker and steady `n5Sone` against MoSQITo) and checks `result.standard`; Zwicker-mode `loudness_zwicker` analyses were added to the steady fixtures. No golden expected value was hand-edited and no tolerance was changed. The one follow-up residual found while retiring F-10, **F-15** (two sharpness edge frames carried the causal Zwicker filterbank's onset/ringing against the stationary references / STFT burst-support rule), was fixed in M50.H.B3: the Zwicker frame path gates digitally silent frames to zero loudness, and the stationary sharpness references compare the settled (`max`) frame.

**Status (M50.G.H):** F-11 and F-12 are **resolved** by aligning the modulation-rate response, not by porting a full ECMA-418-2/Daniel–Weber/Osses model. The shared band-envelope → modulation-filter pipeline in `psychoacoustics/modulation` filtered the envelope through two cascaded band-passes at the tool's rate (`Q = 2.0` roughness, `Q = 1.0` fluctuation) — a fourth-order response far narrower than the reference models' broad modulation-rate weighting. ECMA-418-2's `G(f)` (`_roughness_ecma.py`, Formulae 85/87: `f_max(1 kHz)` ≈ 72.3 Hz, `q1 = 1.2822`, `q2 = 0.2471`) gives `G(30)/G(70)` ≈ 0.45 and ≈ 0.08 at 4 Hz; ECMA-418-2's `w_lh` (Formulae 148, `f_max = 4.87 Hz`) and Osses's 2–10 Hz envelope filter give an 8 Hz/4 Hz ratio of ≈ 0.8–0.97. `modulation/filters.rs::Channel` now uses a single broad band-pass per rate (`modulation`, replacing `modulation_a` + `modulation_b`), with `roughness_weighting` `Q = 1.25` / `ROUGHNESS_SCALE = 2.382` and `fluctuation_weighting` `Q = 0.6` / `FLUCTUATION_SCALE = 0.83`. Results: roughness 70 Hz 0.986, 50 % depth 0.523 (ratio 0.53), 30 Hz 0.459 asper (30/70 ratio 0.465 vs ECMA 0.448); fluctuation 4 Hz full 1.000, 4 Hz window 0.9995, 8 Hz 0.657 vacil (8/4 ratio ≈ 0.66). The Rust reference-condition tests still read ≈ 1 asper / ≈ 1 vacil; the 0.5 s steady-tone onset transient (which the reference Osses model also shows at 0.58 vacil) raised the `a_steady_carrier_reads_near_zero` vacil threshold to 0.25 and the `the_two_rates_separate` separation floor to 5× (both documented in the tests; the steady state settles to 0 on ≥ 1 s).

---

## Cross-cutting protocol (every fixed finding)

1. In `tests/reference/harness/findings.py::KNOWN_FINDINGS`, drop the `(fixture, tool)` entry; remove the `xfail` marker so the test asserts green.
2. Move the finding block in `FINDINGS.md` from **Open** to **Resolved**, with the fix commit + regression test named (mirror F-1's format).
3. Regenerate goldens (`generators.build` + `generators.golden`) and confirm the diff collapses to the new engine output — **never edit the reference expected values or loosened tolerances to hide a residual**; if a residual remains, the finding stays Open (possibly narrowed).
4. `docs/development/008_reference-suite.md` + `docs/development/012_reference-discrepancies.md` status updates; landing `accuracy.ts` re-reads open findings (drops them automatically once moved to Resolved).
5. E2E: `e-correctness`/`e-timeline-window`/`e-resampling`/`e-perception`/`e-spatial` load goldens, so they flip to green once goldens regenerate; re-check captured-request assertions where a fix changes what the UI sends (e.g. F-2 origin, F-8 calibration).

---

## Delivery order & acceptance

Delivered in **M50.G**:

- **A — F-8 calibration**: standard RMS dB SPL (digital RMS 1.0 = `calibrationDbSpl`), Parseval power STFT, masking keeps sub-floor leakage; the 3.01 dB and 1.76 dB Hann offsets are gone.
- **B — F-2 / F-14**: half-open window slice (`ceil(start*sr)` .. `ceil(end*sr)`) with the first-sample source time as the re-base origin; ±2-bin main-lobe prominence for tonality (`masking.rs::prominence`).
- **C — F-3 resampler**: polyphase Kaiser(5) FIR resampler equivalent to `scipy.signal.resample_poly`, `ceil(n*up/down)` output length, shared by preview/analysis/spatial.
- **D — F-4 pitch**: librosa YIN voicing, the pYIN observation model (100 thresholds, Beta weights, Boltzmann trough prior) with fine-grid Viterbi, autocorrelation frames re-timed to frame centres.
- **E — F-6 / F-7 modulation grid**: frame time is the integration-window centre, a half-window sound gate excludes silent frames, and a fixed silence pre-roll removes the slice-start warm-up dependence.
- **F — F-5 spectral contrast**: the spectral-contrast STFT is computed in f64, so the deep band valleys near burst transitions are no longer f32-perturbed.
- **G / F2 — F-9 / F-13**: `specificLoudness` reports the per-ear pattern before binaural inhibition (matching phonometry MG); masking resolves with F-8 + F-14; F-9 narrows to the three steady cross-model `maxSone`/`n5Sone` checks.
- **H — F-11 / F-12 modulation rate**: one broad single-stage band-pass per rate (roughness `Q = 1.25`, fluctuation `Q = 0.6`) aligns the depth/rate response with the reference models.
- **I — F-10 disposition + docs/landing**: F-10 narrowed to the MG-vs-ISO-532-1 specific-loudness model basis; FINDINGS, design notes, reference README and roadmap updated.

The two narrowed dispositions from M50.G were resolved in M50.H (no golden or tolerance changed): **F-9** — the steady `maxSone`/`n5Sone` expectations now follow the engine's declared `loudnessModel` (MG validated against phonometry MG, Zwicker against phonometry Zwicker/MoSQITo); **F-10** — `sharpness` computes DIN 45692 on the ISO 532-1 Zwicker pattern. The filterbank edge-frame residual (`F-15`) was fixed in M50.H.B3; no finding remains open.

Deferred follow-ups: none — the Zwicker filterbank edge-frame convention was fixed in M50.H.B3.

**Acceptance:** every retired finding has a Resolved entry + regression test + diff-clean golden; any remaining Open finding carries a narrowed, post-F-8 residual and a documented disposition (not a hidden tolerance change).

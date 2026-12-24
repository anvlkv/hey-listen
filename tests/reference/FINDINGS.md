# Reference-suite findings

Disagreements found by the independent reference suite are recorded here; the engine
numerics are deliberately not changed to make a test green (M47 design note). Each
open finding's test is marked `xfail` with the id below so the gap stays visible.
Resolved findings and temporary workarounds are kept under **Resolved** for the record;
the landing Accuracy page only lists open findings.

## Open

### F-15 — Sharpness carries the Zwicker filterbank's causal onset/ringing at frame edges

| | |
| --- | --- |
| Analyzer | `sharpness` |
| Fixture & window | `perception_tone_8k` full window (`min` summary, frame 0); `pulse_am_4hz` full window (frame at 1.504 s, the first frame after the burst) |
| Reference library + version | phonometry 4.1.0 `sharpness_din` / MoSQITo 1.2.1 `sharpness_din_st` (both stationary, whole-signal); known-pulse burst-support time-grid rule |
| Expected | `perception_tone_8k` steady `min` 6.488582 acum (MoSQITo; phonometry 6.463064); `pulse_am_4hz` frame after the burst (2048-sample window) baseline ≤ 0.001 acum |
| Engine | `perception_tone_8k` frame 0 6.009112 acum (frames 1..N 6.477, `max` 6.47696); `pulse_am_4hz` frame at 1.504 s 0.744736 acum |
| Predeclared tolerance | sharpness atol 0.05 acum / rtol 5 %; time-grid floor 0.001 |
| Disposition | Open (xfailed): the ISO 532-1 Annex A filterbank is causal and starts from zero state, so the Zwicker `N'(z)` carries an onset transient in the first STFT frame and rings past an abrupt burst end; the stationary references and the STFT burst-support rule do not model that filter memory. The model-basis mismatch (F-10) is fixed; this is an edge-frame convention residual, not a weighting error. Fixing it needs a filterbank warm-up/tail convention (zero-state pre-roll and tail gate) in the engine. |

This residual surfaced while retiring F-10 in M50.H.B: the engine's steady frames 1..N match both `sharpness_din` and `sharpness_din_st` within the 5 % tolerance at every tone, and only the two edge frames above exceed it. The golden expected values and tolerances were left unchanged (the independent values are kept), and the two checks stay xfailed: `perception_tone_8k__sharpness` (`summary[min]`) and `pulse_am_4hz` `sharpness@burst-support` (`t=1.5040s`).

## Resolved

### F-9 — Steady `maxSone`/`n5Sone` compared the engine's Moore–Glasberg model against Zwicker/MoSQITo values

| | |
| --- | --- |
| Analyzer | `loudness` |
| Also affects | `specificLoudness` (per-ear pattern since M50.G.G) |
| Fixture & window | `perception_tone_250`, `_8k`, `perception_harmonic`, `perception_cal_rms` (`loudness` and the new `loudness_zwicker` id), full window |
| Reference library + version | phonometry 4.1.0 `loudness_moore_glasberg` (ISO 532-2), `loudness_zwicker` (ISO 532-1); MoSQITo 1.2.1 `loudness_zwst` |
| Expected | MG mode: phonometry MG for every summary (250 Hz `maxSone`/`n5Sone` 2.401, 8 kHz 2.034, harmonic 5.635); Zwicker mode: phonometry Zwicker `meanSone`/`maxSone`/`n5Phon` and MoSQITo `n5Sone` (250 Hz 3.429, 8 kHz 3.371, harmonic 4.887) |
| Engine | MG mode matches phonometry MG (2.401 / 2.034 / 5.635); Zwicker mode matches phonometry/MoSQITo within tolerance; `result.standard` is `ISO 532-2` in MG mode and `ISO 532-1` in Zwicker mode |
| Predeclared tolerance | sone atol 0.25 / rtol 15 %; phon atol 1.0 / rtol 3 % |
| Status | Fixed in M50.H.B (engine fixes in M50.H.A / M50.H.B1) |

Root cause: the engine shipped one stationary loudness model (Moore–Glasberg, ISO 532-2 family), while the steady `maxSone`/`n5Sone` expectations came from phonometry `loudness_zwicker` and MoSQITo `loudness_zwst` (ISO 532-1). The two standards disagree beyond the shared 15 % sone tolerance on these tones (250 Hz MG 2.401 vs Zwicker 3.429 = 43 %, 8 kHz 2.034 vs 3.371 = 66 %, harmonic MG 5.635 vs MoSQITo 4.887 = 13 %), so one model could not satisfy both. Fix (M50.H.A `ed34e8b`, M50.H.B1 `4186a92`): the engine gained the stationary ISO 532-1 Zwicker model with its Annex A 48 kHz one-third-octave filterbank (`psychoacoustics/zwicker.rs`, `zwicker_data.rs`) and exposes both models as the `loudnessModel` option (`0 = Moore–Glasberg`, `1 = Zwicker`). The reference `ref_loudness` now selects its expected model from the analysis's `loudnessModel` option — MG mode compares every summary against phonometry MG; Zwicker mode compares `meanSone`/`maxSone`/`n5Phon` against phonometry Zwicker and steady `n5Sone` against MoSQITo — and checks `result.standard` (`ISO 532-2` / `ISO 532-1`). No golden expected value was hand-edited and no tolerance was changed. Regression: `tests/test_benchmark.py` loudness cases in both modes (`perception_tone_250/500/4k/8k`, `perception_harmonic`, `perception_cal_rms` `loudness` + `loudness_zwicker`) and the Rust `audio::analysis::psychoacoustics::zwicker` tests.

### F-10 — Sharpness differed from DIN 45692 goldens by the specific-loudness model basis

| | |
| --- | --- |
| Analyzer | `sharpness` |
| Fixture & window | `perception_tone_250`, `_500`, `_4k`, `_8k` full window (steady `max`; `min` passes for 250/500/4k; 8 kHz edge frame is F-15) |
| Reference library + version | phonometry 4.1.0 `sharpness_din` (DIN 45692, on its ISO 532-1 Zwicker stationary pattern); MoSQITo 1.2.1 `sharpness_din_st` |
| Expected | 250 Hz 0.3697, 500 Hz 0.6340, 4 kHz 2.819, 8 kHz 6.463 acum — DIN 45692 applied to the Zwicker (ISO 532-1) specific-loudness pattern |
| Engine | 250 Hz 0.3696, 500 Hz 0.6314, 4 kHz 2.820, 8 kHz 6.477 acum (steady frames; previously 0.2961 / 0.5590 / 2.4783 / 5.8893 on the MG pattern) |
| Predeclared tolerance | atol 0.05 acum / rtol 5 % |
| Status | Fixed in M50.H.B (engine fixes in M50.H.A / M50.H.B1) |

Root cause: the DIN 45692 `g(z)`/`k` weighting was applied to the engine's Moore–Glasberg specific-loudness pattern, while phonometry's `sharpness_din` derives from the ISO 532-1 Zwicker stationary pattern. Applying the same DIN moment to phonometry's MG pattern gave 0.3032 / 0.5682 / 2.4598 / 5.7487 acum (ratios 0.82–0.90), matching the engine's MG output, so the weighting was consistent and only the model basis differed. Fix: M50.H.A (`ed34e8b`) added the ISO 532-1 Zwicker stationary model; M50.H.B1 (`4186a92`) re-pointed `tools/sharpness.rs` to the Zwicker `N'(z)` (240 samples at 0.1 Bark) and the DIN 45692 clause 5.2 derived normalization constant `k = 0.10793808092894165`, and flipped `about()` to a DIN 45692 conformance claim. Regression: `tests/test_benchmark.py` sharpness cases (`perception_cal_rms`, `perception_tone_250/500/4k/8k`), `pulse_am_4hz` coverage, and the Rust `audio::analysis::tools::sharpness` + `psychoacoustics::zwicker` tests. The two remaining filterbank edge-frame checks are tracked as F-15 above.

### F-11 — Roughness custom band-envelope model disagrees on depth and modulation-rate response

| | |
| --- | --- |
| Analyzer | `roughness` |
| Fixture & window | `perception_am_70hz_d50` (50 % depth), `perception_am_30hz` and `perception_am_70hz` (100 % depth) full windows |
| Reference library + version | phonometry 4.1.0 `roughness_ecma` (ECMA-418-2); MoSQITo 1.2.1 `roughness_dw` (Daniel–Weber) |
| Expected | 70 Hz max 0.9995 asper; 50 % depth max 0.4785 asper; 30 Hz max 0.4557 asper (ECMA: 0.9995 / 0.4785 / 0.4557; Daniel–Weber: 1.019 / 0.343 / 0.390) |
| Engine | 70 Hz 0.9862, 50 % depth 0.5235, 30 Hz 0.4588 asper (70 Hz window 0.9846) — 30 Hz depth ratio 0.465 vs ECMA's 0.448, depth ratio 0.53 vs 0.479 |
| Predeclared tolerance | atol 0.15 asper / rtol 25 % (covers ECMA vs Daniel–Weber agreement) |
| Status | Fixed in M50.G.H |

The root cause was the modulation filter: two cascaded 70 Hz band-passes at `Q = 2.0` (a fourth-order response) attenuated a 30 Hz modulation far more than the reference models' broad modulation-rate weighting. ECMA-418-2's `G(f)` (`phonometry` `_roughness_ecma.py`, Formula 85/87 with `f_max(1 kHz)` ≈ 72.3 Hz, `q1 = 1.2822`, `q2 = 0.2471`) gives `G(30)/G(70)` ≈ 0.45 and only ≈ 0.08 at 4 Hz; the engine's two-stage filter gave ≈ 0.12. `psychoacoustics/modulation/filters.rs::Channel` now filters the band envelope through a **single** broad band-pass (`modulation` replaces `modulation_a` + `modulation_b`), and `modulation.rs::roughness_weighting` uses `Q = 1.25` (`ROUGHNESS_SCALE = 2.382`; it was 2.672 with the cascade). The 1 kHz / 60 dB SPL / 100 % AM / 70 Hz reference reads 0.986 asper through the fused median (0.99 in the Rust reference-condition test), the 50 % depth stays ≈ 0.53× (linear in depth), 4 Hz reads ≈ 0.06 asper and the steady 1 kHz carrier ≈ 0. The `about()` text already disclaimed ECMA-418-2/Daniel–Weber conformance and did not name the filter topology, so it is unchanged. Regression: `tests/test_benchmark.py` (`perception_am_30hz__roughness`, `perception_am_70hz__roughness`, `perception_am_70hz__roughness_window`, `perception_am_70hz_d50__roughness`) and the Rust `audio::analysis::psychoacoustics::modulation` tests.

### F-12 — Fluctuation strength custom model disagrees on rate and nonzero-window response

| | |
| --- | --- |
| Analyzer | `fluctuationStrength` |
| Fixture & window | `perception_am_4hz` full (0–2 s) and `fluctuationStrength_window` (0.5–1.5 s); `perception_am_8hz` full window |
| Reference library + version | phonometry 4.1.0 `fluctuation_strength_ecma` (ECMA-418-2) and `fluctuation_strength` (Osses) |
| Expected | 4 Hz full max 0.9021 vacil; 4 Hz window max 0.6851 vacil; 8 Hz max 0.7878 vacil (Osses: 1.000 / 1.059 / 0.973) |
| Engine | 4 Hz full 1.0001, 4 Hz window 0.9995, 8 Hz 0.6571 vacil (8 Hz/4 Hz ratio ≈ 0.66) |
| Predeclared tolerance | atol 0.15 vacil / rtol 40 % (covers ECMA vs Osses ~35 % disagreement) |
| Status | Fixed in M50.G.H |

Same root cause as F-11: the 4 Hz modulation filter was two cascaded `Q = 1.0` band-passes, which gave an 8 Hz/4 Hz depth ratio of ≈ 0.19 where both references are nearly flat (ECMA-418-2's `w_lh`, Formula 148 with `f_max = 4.87 Hz`, gives ≈ 0.80; Osses's 2–10 Hz envelope filter gives ≈ 0.8–0.97). `modulation.rs::fluctuation_weighting` now uses the single broad 4 Hz band-pass with `Q = 0.6` and `FLUCTUATION_SCALE = 0.83` (it was 1.172 with the cascade), so the 8 Hz value keeps ≈ 0.66 of the 4 Hz depth and the 4 Hz window reads ≈ 1.0 vacil (expected ECMA 0.685, Osses 1.059 — within the 40 % tolerance). The onset transient on a 0.5 s steady tone (the band envelope steps on inside the 0.5 s integration window and the broad 4 Hz filter rings) raises the Rust `a_steady_carrier_reads_near_zero` reading from 0.078 to ≈ 0.15 vacil — the reference Osses model reads 0.58 vacil on the same 0.5 s tone and ≈ 0.08 on 2 s, and the engine settles to 0 on ≥ 1 s; the test threshold is now 0.25 vacil with that explanation, and `the_two_rates_separate`'s 70/4 separation floor is 5× (the single broad filter gives ≈ 17× for roughness and ≈ 5.5× for fluctuation strength, where the old cascade gave ≈ 15–100× but failed the goldens). Regression: `tests/test_benchmark.py` (`perception_am_4hz__fluctuationStrength`, `perception_am_4hz__fluctuationStrength_window`, `perception_am_8hz__fluctuationStrength`) and the Rust `audio::analysis::psychoacoustics::modulation` tests (including `burst_values_are_concentrated_inside_the_burst` and `a_shifted_window_reads_the_same_values_as_a_zero_start`).

### F-13 — Masking spectrum normalization and masker model diverge from ISO/IEC 11172-3 reference

| | |
| --- | --- |
| Analyzer | `masking` |
| Fixture & window | `perception_two_tone`, `perception_noise_white`, `perception_noise_band` full; `perception_burst` `masking_burst` (0.5–1.5 s) |
| Reference library + version | phonometry 4.1.0 `hearing_threshold` (ISO 226 contour); independent NumPy 2.2.6 ISO/IEC 11172-3-style tonal/residual masking model |
| Expected | two-tone `globalMaskDb[85]` 7.150 dB SPL, `smrDb[171]` −53.572; white-noise `spectrumDb[43]` 20.360 dB SPL; band-noise `spectrumDb[43]` 31.136; burst `spectrumDb[43]` 57.611 |
| Engine | the same spectrum (exact to 0.003 dB) and masking model within tolerance: two-tone `globalMaskDb[85]` 7.315, `smrDb[171]` −55.787; white-noise `spectrumDb[43]` 20.360, `globalMaskDb[85]` 23.875; band-noise `spectrumDb[43]` 31.136, `globalMaskDb[85]` 33.682; burst `spectrumDb[43]` 57.611, `smrDb[171]` −51.045 |
| Predeclared tolerance | spectrum atol 0.5 dB; global mask/SMR atol 5 dB; threshold in quiet atol 3 dB (passes) |
| Status | Fixed in M50.G.A/B |

The two causes were the F-8 calibration convention and the F-14 main-lobe prominence bug, both fixed separately: `tools/masking.rs` now averages the Parseval-normalized power STFT (`shared::band_power_stft`) and keeps sub-floor leakage instead of clamping at `DB_FLOOR` (the `spectrumDb[171]` bin had read −50.969 = `DB_FLOOR + calibration` against a true −58.937 dB SPL), and `psychoacoustics/masking.rs` excludes the whole ±2-bin main lobe in the prominence neighbourhood. Every spectrum bin then matches the independent NumPy Parseval model to ~0.003 dB, and the tonal/residual masker spreading model sits within 0.2–2.3 dB of the independent ISO/IEC 11172-3-style model (the predeclared 5 dB tolerance covers the codec-model differences). Regression: `tests/test_benchmark.py` (`perception_two_tone__masking`, `perception_noise_white__masking`, `perception_noise_band__masking`, `perception_burst__masking_burst`) and the masking-model Rust tests. The tool's `about()` text still describes it as a codec-style model, not a universal detector.

### F-5 — `spectralContrast` on the AM burst exceeds the 0.75 dB reference tolerance

| | |
| --- | --- |
| Analyzer | `spectralContrast` |
| Fixture & window | `pulse_am_70hz` full window (2 s) |
| Reference library + version | NumPy 2.2.6 octave-band peak/valley contrast (existing cross-check reference, tolerance stored with the golden check) |
| Expected | e.g. `result.values[456] = 54.763455`, `[457] = 20.204339`, `[529] = 34.773977`, `[690] = 46.256619` |
| Engine | the same: `54.763454`, `20.204338`, `34.773975`, `46.256618` (every cell within 4e-6 dB of the golden) |
| Predeclared tolerance | atol 0.75 dB (existing reference check) |
| Status | Fixed in M50.G.F |

The engine called `oxiaudio::dsp::spectral::spectral_contrast`, whose STFT runs in f32 (`oxifft` `Plan<f32>`). The band contrast itself matched the reference (band edges from 200 Hz doubling, top/bottom 20 % means, `20·log10(peak/valley)`), but on the AM burst a band's valley magnitudes sit ~1e-5 below the 1 kHz carrier, where f32 FFT rounding moved the valley mean by ~10 %: four cells of `pulse_am_70hz` differed by 0.82–1.11 dB and ~48 of 1116 by more than 0.3 dB. `audio/analysis/tools/spectral_contrast.rs::spectral_contrast` now computes the STFT itself in f64 (`oxifft::Plan::<f64>::dft_1d(fft, Direction::Forward, Flags::ESTIMATE)`) on the same shared grid and symmetric `n - 1` Hann window (`support/stft.rs::window_coefficients`), accumulating magnitudes, band sorting and peak/valley means in f64; `support/stft.rs::window_coefficients` is now `pub(in crate::audio::analysis)` so the window definition stays in one place. Result shape and `model`/`normalized` fields are unchanged. `oxifft = "0.4"` (the version oxiaudio already locks) is a direct dependency. Regression: the Rust `audio::analysis::tests::spectral_contrast` tests (single-tone frame, zero-padded short signal, band edges, broadband flat signal, and a two-tone deep-valley frame compared with an independent NumPy f64 `rfft`) and the `spectralContrast` cross-check goldens (`pulse_am_70hz`, `harmonic_mixture`, `noise_band`).

### F-6 — Roughness / fluctuation strength values are not concentrated inside the AM burst

| | |
| --- | --- |
| Analyzer | `roughness`, `fluctuationStrength` |
| Fixture & window | `pulse_am_70hz` / `pulse_am_4hz` full window (burst `0.5–1.5 s`) |
| Reference library + version | Analytic burst-support rule (NumPy 2.2.6 arrays; no library model): a burst after silence must raise values inside the burst support; frames outside the burst support should stay below 25 % of the in-burst level (reported `times` are frame labels in source seconds) |
| Expected | Outside-burst frames ≤ 25 % of the in-burst maximum |
| Engine | the same: every frame outside `[0.5, 1.5] s` is a gap (`null`); in-burst maxima unchanged (`roughness` 70 Hz 1.552, `fluctuationStrength` 4 Hz 2.659, `fluctuationStrength` 70 Hz 0.233, `roughness` 4 Hz 0.331) |
| Status | Fixed in M50.G.E |

The frame time `t = i · hop / sr` is the **centre** of the frame's integration window (`[t − w/2, t + w/2)`), and a frame now reports a value only when sound occupies at least **half** of that window — a block counts as sound when its broadband level is above the window's own 40 dB band gate, so digital silence never counts. Because the window is centred on the label, that is the rule that a frame whose reported time lies in silence carries no value. Before the fix a window straddling the burst edge divided the modulation filter's ring (unfiltered decay after the envelope dropped to zero) by a near-zero window-mean envelope, so frames outside the burst read 5.6 / 99.0 / 37.3 / 1.16 instead of gap or low values. `audio/analysis/psychoacoustics/modulation/stream.rs::Pass::predominantly_present` applies the gate (a gated frame keeps its all-zero contribution and rate rows), `Pass::emit` skips the frame value for it, and `modulation/filters.rs::Level::at` exposes the per-block level; the time-support convention is documented in the `modulation` and `modulation::stream` module docs. Regression: `tests/test_time_grid_perception.py::test_modulation_values_are_concentrated_inside_the_burst` (all four parametrisations) and the Rust `audio::analysis::psychoacoustics::modulation::tests::burst_values_are_concentrated_inside_the_burst`.

### F-7 — `fluctuationStrength` warm-up differs at a non-zero window start

| | |
| --- | --- |
| Analyzer | `fluctuationStrength` (shared pipeline: `roughness` too) |
| Fixture & window | `pulse_am_4hz`: full `0–2 s` vs shifted `0.5–1.5 s` window containing the same absolute burst |
| Reference library + version | Analytic window-consistency rule (NumPy 2.2.6 arrays; no library model): the first 200 ms of a non-zero window must not read a different settling position than the same absolute content in a zero-start window |
| Expected | Values at absolute `t = 0.55–0.70 s` match within 25 % relative + 0.05 absolute |
| Engine | the same: the zero-start and shifted values at `t = 0.55, 0.60, 0.65, 0.70 s` agree within the tolerance for both tools (e.g. `fluctuationStrength` at `t = 0.60 s`: 0.885 vs 0.888); `windowStart = 0.5 s` |
| Status | Fixed in M50.G.E |

`Pass::new` warmed the band channels by replaying the slice's *own first* `settle` envelope samples, and a frame's window was clamped at the slice start — so a window opening inside the burst pre-warmed the modulation filter on burst content while the zero-start window (with half a window of silence before the same absolute time) was still settling. The pass now filters a fixed **pre-roll of silence** before the selection's first sample: one integration window, and at least the modulation filter's settling length (`stream.rs::Pass::new`, `Grid::pre_roll`). `frame_span` shifts the window by the pre-roll so early frames of a shifted window integrate the same zeros the zero-start window saw at that absolute time and the filter starts settled at zero whatever the window's position; the pre-roll frames are not emitted (`grid.frames` is still the selection's own frame count, so `values`/`times`/`contributions`/`rate_values` stay aligned and start at local time 0). Regression: `tests/test_time_grid_perception.py::test_perception_burst_window_does_not_change_the_settled_frame_values` and the Rust `audio::analysis::psychoacoustics::modulation::tests::a_shifted_window_reads_the_same_values_as_a_zero_start`.

### F-4 — Pitch voicing at AM-burst edges and the autocorrelation timestamp convention

| | |
| --- | --- |
| Analyzer | `pitchYin`, `pitchPyin`, `pitchAutocorr` |
| Fixture & window | `pulse_am_4hz` full window and `0.5–1.5` window |
| Reference library + version | librosa 0.11.0 `yin` / `pyin` (voiced = finite f0 on a non-silent frame); all `PitchResult` tracks share the frame time convention (`times[0] = windowStart + fft/(2 sr)` for frame-centred pitch frames) |
| Expected | `pitchYin` and `pitchPyin` voicedFrames = 98; `pitchAutocorr` `times[0] = 0.521333 s` on the `0.5–1.5` window |
| Engine | the same: `pitchYin` / `pitchPyin` voicedFrames = 98, `pitchAutocorr.times[0] = 0.521333 s`; the f0 summaries match within `rtol 0.03, atol 2.0` |
| Status | Fixed in M50.G.D |

The engine's YIN classified a frame voiced only when its CMNDF trough crossed the absolute threshold (`confidence >= 1 - threshold`), so a boundary frame whose trough was the global minimum (a valid f0 in librosa) was reported unvoiced; `oxiaudio::dsp::PitchTracker` also used the textbook time-domain difference function, which picks a different trough than librosa's autocorrelation-form CMNDF at the burst edge (frame 43: 1028 Hz vs 1066.5 Hz). `audio/analysis/pitch_yin.rs::detect` now computes YIN locally over the shared `audio/analysis/pitch_common.rs` helpers (librosa's autocorrelation-form CMNDF, trough search, guarded parabolic refinement) and marks a frame voiced when the frame is non-silent (`mean(frame²) > 1e-12`) and the f0 is finite and positive — the reference's rule — keeping `yinThreshold` as the absolute trough threshold. `audio/analysis/pyin.rs::detect` now follows librosa 0.11's pYIN observation model (`pyin/observation.rs`: 100 thresholds `linspace(0, 1, 101)` with the Beta(2, 18) prior, a Boltzmann trough prior and the `no_trough_prob` global-minimum fallback; `pyin/viterbi.rs`: the local triangular transition over a 0.1-semitone grid with the voiced/unvoiced switch), quantizing the decoded f0 back to the reported semitone grid; ranges too narrow for the fine-grid transition keep the original semitone decoder (`pyin/semitone.rs`). `audio/analysis/tools/pitch_tracks.rs` re-times `detect_pitch_autocorr`'s frame-start `time_seconds` to the frame-centre convention the other two trackers already used. Regression: `tests/test_cross_check.py` (`pulse_am_4hz__pitchYin`, `pulse_am_4hz__pitchPyin`), `tests/test_time_grid_shift.py::test_pitch_trackers_share_the_timestamp_convention`, `tests/test_time_grid_coverage.py` (`pitchYin` / `pitchPyin` / `pitchAutocorr`), and the Rust analysis pitch tests (`audio::analysis::tests::pitch`).

### F-3 — Linear resampler and anti-alias cutoff disagree with `scipy.signal.resample_poly`

| | |
| --- | --- |
| Analyzer | resampler; exposed by `rawSamples`, `levels` and `frameRms` with `resampleTo`, and the `spatial` duplicated path |
| Fixture & window | `pulse_interior` (impulse at sample 24000) at 24000/44100/22050 Hz, full and `0.12345–0.87345` windows; `pulse_am_4hz` passband check |
| Reference library + version | scipy 1.17.1 `signal.resample_poly` (declared reference; `scipy>=1.14,<2`): band-limited impulse peak ≈ `ratio × amplitude` (24000: 0.400201, 44100: 0.735485, 22050: 0.367742 for amplitude 0.8); output length `ceil(n*up/down)` |
| Expected | `levels.peak` 0.400201 / 0.735485 / 0.367742; unaligned source length 36000 → 18000 (24000 Hz) and 33075 (44100 Hz) output samples |
| Engine | the same polyphase result: `levels.peak` 0.400201 / 0.735485 / 0.367742; unaligned lengths 18000 / 33075 |
| Status | Fixed in M50.G.C |

`audio/pcm.rs::resample_linear` (linear interpolation after a Blackman-sinc low-pass at `0.45 × ratio` = 0.9 × target Nyquist, edge-replicated, `out_len = round(n·ratio)`) shaved the band-limited impulse peak to ~0.90× the reference and rounded unaligned lengths off by one. It is replaced by `audio/pcm.rs::resample_poly`, a polyphase FIR resampler numerically equivalent to `scipy.signal.resample_poly(x, to, from)` with scipy's defaults: reduced rational factors (`gcd`), Kaiser(β = 5) windowed-sinc `firwin` of `2·10·max(up, down) + 1` taps at cutoff `1/max(up, down)`, normalized then scaled by `up`, zero padding beyond the input, and output length `ceil(n·up/down)`. Preview (`commands/playback.rs`), analysis conditioning (`audio/analysis/mod.rs::condition_with`) and the spatial duplicate path (`audio/analysis/tools/spatial.rs`) still share the one resampler, so preview and spatial output change deliberately with analysis. `anti_alias_lowpass` is removed. Regression: `audio/pcm.rs` unit tests (`resample_matches_the_scipy_impulse_peak_and_ceiling_lengths`, `resample_length_is_the_ceiling_of_n_times_up_over_down`, the updated DC/passband/rejection tests), `tests/test_time_grid_resample.py` (`test_resampled_length_matches_the_declared_reference`, `test_out_of_band_impulse_energy_is_rejected_like_the_declared_reference`, `test_passband_amplitude_matches_the_declared_reference`, `test_pulse_time_is_independent_of_window_start_and_rate`), and the `pulse_interior` `levels_resample_*` / `frameRms_resample_24000` golden checks.

### F-14 — Tonality tonal-power share differs on transient/marginal frames

| | |
| --- | --- |
| Analyzer | `tonality` |
| Fixture & window | `perception_burst` `tonality_context` (0.25–1.75 s, frames straddling the burst edges) and `perception_noise_band` full window (frame 76) |
| Reference | independent NumPy 2.2.6 MPEG-style tonal-power share; phonometry 4.1.0 `tone_to_noise_ratio`/`prominence_ratio`/`tonality_ecma` and MoSQITo 1.2.1 `tnr_ecma_st`/`pr_ecma_st` for the tonal classification |
| Expected | burst context frames 21/115 = 0.797/0.913; band-noise frame 76 = 0.208 |
| Engine | the same share once the prominence neighbourhood excludes the whole main lobe; burst context / band-noise frames pass within atol 0.20 |
| Status | Fixed in M50.G.B |

`audio/analysis/psychoacoustics/masking.rs::prominence` excluded only `other.abs_diff(index) < MAIN_LOBE_BINS` (±1 bin) while `detect_tonal` sums each peak's main lobe over `index ± MAIN_LOBE_BINS` (±2 bins), so a partial-burst or noise frame's own ±2-bin leakage counted as a neighbour and blocked its tonal peak (frames read 0.0). The neighbourhood exclusion is now `other.abs_diff(index) <= MAIN_LOBE_BINS`, matching the independent `abs(other - index) <= 2` test; the main-lobe summation is unchanged. Regression: `tests/test_benchmark.py` (`perception_noise_band__tonality`, `perception_burst__tonality_context`) and the masking-model Rust tests. The engine's `H` remains a documented custom 0–1 ratio, not a standard tonality.

### F-2 — Unaligned windows use `floor(start*sr)` and the requested start as `windowStart`

| | |
| --- | --- |
| Analyzer | window slice (every tool); exposed by `levels`, `waveform`, `frameRms`, `spectralFlux`, `spectralCentroid`, `loudness`, `melSpectrogram` |
| Fixture & window | `pulse_pre_window` window `0.12345–0.87345`; unaligned windows on `pulse_at_zero`, `pulse_interior`, `pulse_offgrid`, `pulse_am_70hz`, `pulse_am_4hz` |
| Reference | Independent half-open source interval (analytic rule, no library): samples with `start <= n/sr < end`, `first = ceil(start*sr) = 5926` for `0.12345 * 48000`, `windowStart = first/sr = 0.123458333 s` (M50.A) |
| Expected | `windowStart = 0.123458333 s`; slice length 36000 samples (samples 5926..41925); pulse at sample 5925 excluded → `levels.peak = 0` |
| Engine | the same half-open rule: `windowStart = 0.123458333 s`, slice length 36000, `levels.peak = 0`, `pulse_interior/frameRms` 149 frames |
| Status | Fixed in M50.G.B |

`audio/analysis/batch.rs::slice_window` computed `first = floor(start*sr)` while `last = ceil(end*sr)`, and `run_window_with` passed the requested `start` as the re-base origin, so `windowStart = 0.12345` and the slice held sample 5925 (36001 samples, pulse included, `levels.peak = 0.799988`) with 150 `frameRms` frames. The slice now uses `first = ceil(start*sr)` and returns the first-sample source time `origin = first/sr`; `audio/analysis/mod.rs::run_window_with` and `mcp/dispatch/channels.rs::run_analysis_channels` pass that origin to `run_region_with` instead of the requested start (one slicing rule in one place). Aligned windows (`floor == ceil`) are unchanged. Regression: `tests/test_time_grid.py` (`test_unaligned_window_start_uses_the_first_sample_rule`, `test_pulse_pre_window_is_excluded_by_the_independent_window_rule`), `tests/test_time_grid_resample.py`, `tests/test_time_grid_shift.py`, the golden window checks (`levels_pre_window`, `waveform_pre_window`, `frameRms_pre_window`, `spectralCentroid_pre_window`, `*_unaligned`), and the Rust analysis tests.

### F-8 — Perception calibration added 3.01 dB (component amplitude instead of standard RMS dB SPL)

| | |
| --- | --- |
| Analyzer | `loudness` |
| Also affects | `specificLoudness`, `masking`, `sharpness`, `roughness`, `fluctuationStrength`, `tonality` |
| Fixture & window | `perception_cal_documented`, `perception_cal_rms`, `perception_cal_rms` `loudness_window` |
| Reference | phonometry 4.1.0 `loudness_moore_glasberg` / `loudness_zwicker` / `hearing_threshold`, MoSQITo 1.2.1 `loudness_zwst`; NumPy Parseval STFT |
| Engine | standard RMS dB SPL (digital RMS 1.0 = `calibrationDbSpl`; a full-scale sine reads 3.01 dB below it) |
| Status | Fixed in M50.G.A |

The engine applied `20·log10(component amplitude) + calibrationDbSpl` to the coherent-gain amplitude STFT (a full-scale sine's RMS is `1/√2`), so every calibrated perception tool read 3.01 dB high, and masking's averaged magnitude² added a further 1.76 dB Hann bin offset; `loudness` meanSone read 5.7347 (reference 4.1415) and the masking 1 kHz bin 62.384 dB SPL (reference 57.611). The calibrated paths now use the Parseval/energy-conserving power STFT (`support::stft_power_magnitudes`): `tools/loudness.rs` reads `stft_with_freqs`, `tools/masking.rs` uses `shared::band_power_stft` and keeps sub-floor leakage rather than clamping at `DB_FLOOR`, and `calibrationDbSpl` is documented as the RMS dB SPL of digital full scale across the option help (all locales), `about()`, result docs and `ToolOptions`. Regression: `tests/test_benchmark.py` (`perception_cal_rms`/`perception_cal_documented` `loudness`, `loudness_window`, `masking`), `tests/test_perception.py` (`test_calibration_convention_*`), and the Rust analysis tests (`audio::analysis::`). The remaining calibration-fixture `specificLoudness` mismatch is the loudness-model shape tracked under F-9.

### F-1 — `loudnessIntegrated` applies the −0.691 LU offset twice

| | |
| --- | --- |
| Analyzer | `loudnessIntegrated` |
| Fixtures | `sine_440`, `am_tone` |
| Reference | ITU-R BS.1770-4 / pyloudnorm (`filter_class="DeMan"`): `−9.713978` LUFS for `sine_440` |
| Engine | `−10.404951` LUFS for the same input (`hey-listen-cli`, 0.9.4) |
| Difference | −0.691 LU (constant across fixtures) |
| Status | Fixed in 0.9.5 by pinning the fork carrying [cool-japan/oxiaudio#2](https://github.com/cool-japan/oxiaudio/pull/2) (issue [#1](https://github.com/cool-japan/oxiaudio/issues/1)) |

The engine's block loudness `l_i = −0.691 + 10·log10(z_i)` already includes the
BS.1770 offset. The gating pass then averages `10^(l_i/10)` and adds `−0.691` again,
so every gated result is 0.691 LU low. The block values, `loudnessMomentary`, and
`loudnessRange` match the reference (they use the block value directly); only the
integrated gated path double-applies the offset. The root is in the `oxiaudio-dsp`
loudness implementation used by the engine.

**Fix (0.9.5):** the fork removes the duplicate offset in `loudness_integrated` (and in
`loudness_range`'s relative-gate threshold) and adds regression tests; `Cargo.toml` pins
that commit via `[patch.crates-io]`. The cross-check test is no longer xfailed. Drop the
patch once an upstream `oxiaudio` release carries the fix.

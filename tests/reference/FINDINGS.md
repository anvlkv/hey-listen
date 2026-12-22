# Reference-suite findings

Disagreements found by the independent reference suite are recorded here; the engine
numerics are deliberately not changed to make a test green (M47 design note). Each
open finding's test is marked `xfail` with the id below so the gap stays visible.
Resolved findings and temporary workarounds are kept under **Resolved** for the record;
the landing Accuracy page only lists open findings.

## Open

### F-2 — Unaligned windows use `floor(start*sr)` and the requested start as `windowStart`

| | |
| --- | --- |
| Analyzer | window slice (every tool); exposed by `levels`, `waveform`, `frameRms`, `spectralFlux`, `spectralCentroid`, `loudness`, `melSpectrogram` |
| Fixture & window | `pulse_pre_window` window `0.12345–0.87345`; unaligned windows on `pulse_at_zero`, `pulse_interior`, `pulse_offgrid`, `pulse_am_70hz`, `pulse_am_4hz` |
| Reference / rule | Independent half-open source interval: samples with `start <= n/sr < end`, `first = ceil(start*sr) = 5926` for `0.12345 * 48000`, `windowStart = first/sr = 0.123458333 s` (M50.A) |
| Expected | `windowStart = 0.123458333 s`; slice length 36000 samples (samples 5926..41925); pulse at sample 5925 excluded → `levels.peak = 0` |
| Actual | `windowStart = 0.12345`; slice length 36001 samples (first = 5925); pulse included → `levels.peak = 0.799988`; `pulse_interior/frameRms` has 150 frames instead of 149 |
| Predeclared tolerance | `windowStart` atol 1e-6 s; exact frame/length counts |
| Suspected area | `audio/analysis/batch.rs::slice_window` (`floor(start*sr)`) and `run_window_with` re-basing with the requested `start` instead of the first-sample source time |

### F-3 — Linear resampler and anti-alias cutoff disagree with `scipy.signal.resample_poly`

| | |
| --- | --- |
| Analyzer | resampler; exposed by `rawSamples`, `levels` and `frameRms` with `resampleTo` |
| Fixture & window | `pulse_interior` (impulse at sample 24000) at 24000/44100/22050 Hz, full and `0.12345–0.87345` windows; `pulse_am_4hz` passband check |
| Reference / rule | Declared reference `scipy.signal.resample_poly`; band-limited impulse peak ≈ `ratio × amplitude` (24000: 0.400201, 44100: 0.735485, 22050: 0.367742 for amplitude 0.8); output length `ceil(n*up/down)` |
| Expected | `levels.peak` 0.400201 / 0.735485 / 0.367742; unaligned source length 36000 → 18000 (24000 Hz) and 33075 (44100 Hz) output samples |
| Actual | `levels.peak` 0.359995 / 0.661490 / 0.330745 (≈ 0.90× reference); unaligned lengths 18001 / 33076 |
| Predeclared tolerance | Golden analytic tolerance 1e-4 peak, 1e-6 duration; time-grid pulse-time preservation within 1 source sample (passes); out-of-band rejection within 15 % of the band-limited reference (passes at ≈ 10 %) |
| Suspected area | `audio/pcm.rs::resample_linear` and `anti_alias_lowpass` (cutoff `0.45 × ratio` = 0.9 × target Nyquist, so near-Nyquist energy is ~10 % lower) and `out_len = round(...)` vs `resample_poly`'s ceiling |

### F-4 — Pitch voicing at AM-burst edges and the autocorrelation timestamp convention

| | |
| --- | --- |
| Analyzer | `pitchYin`, `pitchPyin`, `pitchAutocorr` |
| Fixture & window | `pulse_am_4hz` full window and `0.5–1.5` window |
| Reference / rule | `librosa.yin` / `librosa.pyin` (voiced = finite f0 on a non-silent frame); all `PitchResult` tracks share the frame time convention (`times[0] = windowStart + fft/(2 sr)` for frame-centred pitch frames) |
| Expected | `pitchYin` and `pitchPyin` voicedFrames = 98; `pitchAutocorr` `times[0] = 0.521333 s` on the `0.5–1.5` window |
| Actual | `pitchYin` voicedFrames = 97 (one boundary frame unvoiced where librosa finds f0); `pitchPyin` voicedFrames = 96 (two boundary frames); `pitchAutocorr` `times[0] = 0.5` (frame start) while YIN/pYIN report frame centres |
| Predeclared tolerance | Exact voiced frame count; `times` atol 1e-5 s |
| Suspected area | Burst-edge voicing threshold in YIN/pYIN relative to librosa; `oxiaudio::dsp::detect_pitch_autocorr` emits frame-start `time_seconds` while `PitchTracker`/pYIN emit frame centres |

### F-5 — `spectralContrast` on the AM burst exceeds the 0.75 dB reference tolerance

| | |
| --- | --- |
| Analyzer | `spectralContrast` |
| Fixture & window | `pulse_am_70hz` full window (2 s) |
| Reference / rule | NumPy octave-band peak/valley contrast (existing cross-check reference, tolerance stored with the golden check) |
| Expected | e.g. `result.values[456] = 54.763455`, `[457] = 20.204339`, `[529] = 34.773977`, `[690] = 46.256619` |
| Actual | `53.894455`, `21.316837`, `34.005486`, `47.013588` (four cells differ by 0.82–1.11 dB) |
| Predeclared tolerance | atol 0.75 dB (existing reference check) |
| Suspected area | Band peak/valley estimator or frame window handling near the burst transitions in the engine's spectral-contrast implementation vs the reference |

### F-6 — Roughness / fluctuation strength values are not concentrated inside the AM burst

| | |
| --- | --- |
| Analyzer | `roughness`, `fluctuationStrength` |
| Fixture & window | `pulse_am_70hz` / `pulse_am_4hz` full window (burst `0.5–1.5 s`) |
| Reference / rule | A burst after silence must raise values inside the burst support; frames outside the burst support should stay below 25 % of the in-burst level (reported `times` are frame labels in source seconds) |
| Expected | Outside-burst frames ≤ 25 % of the in-burst maximum |
| Actual | `roughness` at 70 Hz: in-burst max 1.552 (test) vs outside max 5.611 at t ≈ 1.546 s (10 stray frames); `fluctuationStrength` at 4 Hz: in-burst level ≈ 2.3 vs outside max 99.0 after the burst end; all four burst/tool combinations show stray frames |
| Predeclared tolerance | 25 % of the in-burst level (absolute value comparison) |
| Suspected area | `psychoacoustics/modulation/stream.rs::frame_span` centres each integration window on the reported start-based time, and the band/envelope filters keep ringing after the burst ends |

### F-7 — `fluctuationStrength` warm-up differs at a non-zero window start

| | |
| --- | --- |
| Analyzer | `fluctuationStrength` |
| Fixture & window | `pulse_am_4hz`: full `0–2 s` vs shifted `0.5–1.5 s` window containing the same absolute burst |
| Reference / rule | The first 200 ms of a non-zero window must not read a different settling position than the same absolute content in a zero-start window |
| Expected | Values at absolute `t = 0.55–0.70 s` match within 25 % relative + 0.05 absolute |
| Actual | At `t = 0.60 s`: zero-start 0.885 vs shifted 1.828 (difference 0.943, allowed 0.507); at `t = 0.65 s`: 0.741 vs 1.571; `roughness` matches (passes) |
| Predeclared tolerance | 25 % relative + 0.05 absolute |
| Suspected area | The 4 Hz modulation envelope/filter warm-up state starts at the slice origin; the shifted window starts mid-silence with a silent envelope rather than the full-window pre-roll |

## Resolved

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

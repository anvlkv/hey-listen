# Reference-suite findings

Disagreements found by the independent reference suite are recorded here; the engine
numerics are deliberately not changed to make a test green (M47 design note). Each
open finding's test is marked `xfail` with the id below so the gap stays visible.
Resolved findings and temporary workarounds are kept under **Resolved** for the record;
the landing Accuracy page only lists open findings.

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

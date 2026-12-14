# Reference-suite findings

Disagreements found by the independent reference suite are recorded here; the engine
numerics are deliberately not changed to make a test green (M47 design note). Each
finding's test is marked `xfail` with the id below so the gap stays visible.

## F-1 — `loudnessIntegrated` applies the −0.691 LU offset twice

| | |
| --- | --- |
| Analyzer | `loudnessIntegrated` |
| Fixtures | `sine_440`, `am_tone` |
| Reference | ITU-R BS.1770-4 / pyloudnorm (`filter_class="DeMan"`): `−9.713978` LUFS for `sine_440` |
| Engine | `−10.404951` LUFS for the same input (`oxifft` CLI, 0.9.4) |
| Difference | −0.691 LU (constant across fixtures) |

The engine's block loudness `l_i = −0.691 + 10·log10(z_i)` already includes the
BS.1770 offset. The gating pass then averages `10^(l_i/10)` and adds `−0.691` again,
so every gated result is 0.691 LU low. The block values, `loudnessMomentary`, and
`loudnessRange` match the reference (they use the block value directly); only the
integrated gated path double-applies the offset. The root is in the `oxiaudio-dsp`
loudness implementation used by the engine, outside this milestone's no-numeric-change
scope.

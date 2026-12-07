# Chapter 001 — soundtrack agent report

Scope: the ambient drone bed (`music.dot`), the UI tick (`click.dot`), and the success
ding (`ding.dot`) under `video/story-assets/manual/001/`.

## What I did

1. Loaded the `audio-analysis` skill and `graphs.md`, then discovered every kind with
   `hey-listen-cli nodes` / `nodes <kind>` instead of guessing ports or params.
2. Built each graph as DOT, rendered it with
   `hey-listen-cli synth <file> --seconds N -t levels --summary` (plus `spectrum` and
   `loudnessIntegrated`), and iterated on gain until the peaks were where I wanted them.
3. Verified stereo by running `levels` twice with `-p channel=0` and `-p channel=1`; the
   two results differ, which cannot happen on a mono source (channel 1 would fall back to
   the downmix and match channel 0). The `synth` subcommand in this build does **not**
   print a rendered-source header, so per-channel analysis is the practical check.

## What worked

- `saw` + `organ` + `sine` layering through `mix`, then `lowpass_cv` with a `dc`-scaled
  `sine_lfo`, gives a warm bed with slow movement. Two slightly different detunes
  (110/111 L, 109/112 R) plus shared 55 Hz sub produce real stereo width — the channels
  are decorrelated enough that the downmix is ~3 dB quieter than either channel.
- `chorus` then `phaser` on each side adds motion without melody. Slow rates
  (0.06–0.14 Hz) are inaudible as "effects" and just keep the pad alive.
- `split → reverb_stereo → join` (for the ding) and the direct 2→2 `reverb_stereo`
  (for the bed) both work; the bed feeds `reverb_stereo` L/R directly, so no split is
  needed there.
- `declick` (0.25 s / 0.3 s fade-in) + `dcblock` per channel + `limiter_stereo` last.
  The limiter never engages at the levels used (peaks ≤ -3.4 dBFS).

## What did not work / rejected

- **`lowpass_cv` port `cut` in DOT.** `lp:out -> lp2:cut` fails with
  `the node 'ut' has no kind attribute` — the DOT grammar eats the leading `c` of the
  port. Quoting it (`lp:"cut"`) parses and connects correctly. The emitter writes port
  names unquoted, so `GraphSpec → DOT → GraphSpec` is likely broken for `lowpass_cv`
  (and possibly other nodes with a port named `cut`). Worth a parser/emitter fix and a
  round-trip test; the catalog skeleton itself does not show the quotes.
- **`lowpass_cv` with `cut` unconnected is silent** (cutoff 0). Always wire a `dc` (or a
  `dc` + LFO `add`) into `cut` before measuring; otherwise the graph renders -120 dBFS
  and looks broken.
- **`sine_lfo` cannot drive a cutoff in Hz directly**: `amp` is ±2 and `offset` ±1. Scale
  it with `multiply` by a `dc` (650 or 550 here) and add a `dc` base (1900/2000 Hz).
- **`convolve` as a bell tail**: with `time=1.4, tone=0.35` an impulse is down ~40 dB by
  0.3 s and ~72 dB by 1.0 s. The tail is far shorter than `time` suggests, so it cannot
  make a 1 s ding tail. I removed it in favour of `reverb_stereo`.
- **`pluck` decay is not a plain T60 knob.** `decay=0.5` is gone in ~0.5 s, `1.0` is
  ~-28 dB at 1 s, `2.4` is ~-20 dB at 1 s, and `8.0` *grows* over time (self-oscillation:
  RMS rose ~4 dB from 0.1 s to 1.0 s). Stay at ≤ ~3–4; I used 2.4–3.0 for the ding.
- First pass of the music used `gain=0.2` per side and came out at RMS -21 dBFS at 75 s;
  bumped to 0.26. The first ding attempt with `convolve` was also ~14 dB too quiet —
  `gain` is linear, so going from 0.25 to 0.8 was needed after the reverb path was added.

## Measured results

Music (`music.dot`, 48 kHz synth render):

| measurement | value |
| --- | --- |
| channels | 2 (ch0 ≠ ch1) |
| peak, 75 s, ch0 | -5.24 dBFS |
| peak, 75 s, ch1 | -3.43 dBFS |
| RMS, 75 s, ch0 / ch1 | -18.01 / -17.48 dBFS |
| peak / RMS, 20 s downmix | -8.26 / -21.23 dBFS |
| integrated loudness, 10 s | -23.26 LUFS |
| spectral peak | 117 Hz |

Click (`click.dot`, 0.15 s): peak -5.09 dBFS, RMS -24.00 dBFS; by 0.10–0.15 s it is at
-66.5 dBFS (fully decayed), so the tick is ~20–30 ms with silence after it.

Ding (`ding.dot`, 1.2 s): peak -7.88 dBFS, RMS -24.94 dBFS; tail at 1.0–1.1 s is
-24.2 dBFS peak / -29.4 dBFS RMS, at 1.15 s -25.7 dBFS — a decaying ~1.1 s tail.

## Notes for the next chapter agent

- Quote `"cut"` on `lowpass_cv` edges; it is the only port name I found that the DOT
  parser mangles.
- Render cost: a 75 s synth render takes minutes in a debug build. Use 5–10 s for level
  checks, and only render long when you need the delivered length. `loudnessIntegrated`
  over 75 s blocked for many minutes; 10 s is enough for a bed.
- `levels` prints the downmix unless you pass `-p channel=N`. Check both channels; a
  peak difference between them is also proof the graph is genuinely stereo.
- `mix`/`add`/`multiply`/`reverb_stereo`/`limiter_stereo`/`split`/`join` all need the
  record `label=` from `nodes <kind>`; single-port nodes must not have one.
- Keep the bed's peaks ≥3 dB below 0 and let the limiter be a safety net, not a level
  tool — at `gain=0.26` per side the limiter stayed inactive.

# Roadmap

Every milestone in the order it was built, one line each. ✅ is delivered; `(planned)`
and `(drafted)` are still ahead. The detailed scope, tests and delivery notes for a
delivered milestone are archived; this file is the index.

## M0 — Shell ✅
The window: fixed regions and Workbench tabs.

## M1 — File source + timeline ✅
Open audio, draw the waveform, pick an analysis window.

## M2 — Live capture ✅
Microphone, system output, a single process, or a mix.

## M3 — Filtering + synthesis graphs ✅
A fundsp filter graph and a synth source, built visually.

## M4 — Analysis engine + first tools ✅
Off-thread analysis with shared parameters.

## M5 — Full tool inventory + tabs ✅
Every oxiaudio analyzer as a dockable Workbench tab.

## M6 — Project file ✅
One binary `.heyl` holding the source, setup and results.

## M7 — Multi-window + polish + packaging ✅
Project windows, popouts, signed release builds.

## M8 — E2E test suite ✅
A WebdriverIO suite over deterministic fixtures.

## M8.A — Improvements iteration ✅
First round of suite and UX fixes.

## M9 — MCP server (agent access + UI following) ✅
An agent drives the live window through a stdio bridge.

## M10 — Batch CLI (`hey-listen analyze`) ✅
Bulk, headless analysis from a shell.

## M11 — Exchangeable themes ✅
Theme files with independent light and dark slots.

## M11.A — Chart polish ✅
Charts follow the active theme.

## M12 — Analysis exports: chart image + data ✅
Provenance JSON and CSV, plus a chart PNG.

## M13 — Analysis templates (planned)
Source-less JSON presets of setup, graphs and layout.

## M14 — Annotations ✅
Markdown notes frozen to a time and a chart's values.

## M15 — Code hygiene ✅
The maid: format, lint, size, duplication, dead code.

## M15.B — String identifiers become strum enums ✅
Typed ids at every boundary.

## M16 — Pitch range + analyzer option integrity ✅
Per-tool pitch bounds; an unknown option key fails.

## M17 — Frame-RMS amplitude envelope ✅
Short-term level, without pretending to be loudness.

## M18 — Note segmentation, gaps, and per-note level ✅
Musical notes and gaps from gated audio.

## M19 — Note voice-quality proxies ✅
Jitter, shimmer and periodicity, labelled as proxies.

## M20 — AM/FM modulation spectra ✅
Modulation rate and depth, for the window or per note.

## M21 — MCP + CLI analysis ergonomics (cross-cutting) ✅
Summaries, compact previews, analyzer discovery.

## M21.A — MCP/CLI agent hardening (cross-cutting) ✅
Stricter inputs and clearer failures for agents.

## M21.B — Measurement reliability + scale ergonomics ✅
Honest scales and steadier results.

## M22 — Synth workflow: in-place Live source ✅
Edits update the source without losing your place.

## M23 — Timeline ergonomics + comparison rework ✅
Channel lanes, numeric window, context menu, snap.

## M24.A — Undo/redo as a core project operation ✅
One edit, one step.

## M24.B — Keyboard control ✅
Command registry, palette, rebindable shortcuts.

## M25 — Cross-project comparison ✅
The same analyzer on two projects, overlaid with a delta.

## M25.A — Comparison views: heatmaps, events, modulation ✅
A / B / Δ for every result family.

## M25.B — Relative-time compare alignment ✅
Compare windows of different lengths fairly.

## M25.C — Saved comparisons ✅
Reopen a comparison without the reference project.

## M25.D — Project navigation + headless comparisons ✅
Move between projects; compare from a script.

## M26 — Auditory scales + critical-band energy ✅
Energy on a perceptual scale.

## M27 — Loudness (sone/phon) + specific-loudness map ✅
Modelled loudness in sones and phons.

## M28 — Perceived sharpness ✅
How much high-frequency content dominates.

## M29 — Roughness + fluctuation strength ✅
Fast and slow modulation of sensation.

## M30 — Tonality, masking, and audibility ✅
What is audible, and what is hidden.

## M31 — Equal-loudness contour overlay + spatial (stereo) cues ✅
Contours on a spectrum; left/right cues.

## M32 — Automated Lighthouse audit ✅
A scripted quality baseline across the UI.

## M32.A — Consequent improvement pass ✅
Acting on the audit's findings.

## M33 — Reliability, a console CLI, and self-update ✅
Hardening, `hey-listen-cli`, signed updates.

## M34 — Improved documentation and help ✅
Archive / development / manual split, then the manual rebuilt: every chapter is layered
summary → the task → options and keys → agent → CLI, names only the keys that belong to
that area, answers "which tool for this question" up front, and is illustrated with two
or three shots from `video/story-assets/analysis-example.heyl`, captured by
`npm run capture:manual`. The manual speaks to a user, not a contributor: no repository
paths, no build steps. The agent skill is symlinked into `docs/manual/audio-analysis` and
publishes beside the chapters, so the MCP/CLI reference is part of the same site. In-app
help moves with the site pass (M35).

## M35 — Landing page rework ✅
An Astro landing with Solid islands; the manual, roadmap and acknowledgements published
beside it. The same chapters are bundled as the in-app **Help → Hey Listen Manual**
window (`F1`): docs-only chrome, no browser, offline.

## M35.A — Remotion workflow film ✅
The 31.2 s landing hero: a real Hey Listen session captured as stills and interaction
bursts (`npm run capture:hero`) and cut to the Grieg loop by the Remotion `HeroFilm`
composition. A lower third explains each beat (section, one line, the chords that belong to
it), a spotlight traces the recorded region it names, the pointer keeps a constant-size ring
with click ripples from the scene's timetable, and every cut cross-dissolves. Renders at
**1920×1080** to `video/output/hero/` (`npm run render:hero`), with an upload blurb beside it.

## M35.B — Video how-to guide ✅
Every manual chapter replayed as its own narrated video: one capture spec per chapter
(`npm run capture:manual-video`) writes its own bursts, timetable and manifest, and the
Remotion `ManualChapter-<id>` compositions render one video per chapter. Each step is a
**burst of real interaction** (not a still), with an explanatory caption, its keyboard
shortcuts and the real cursor; the film pushes into and spotlights the recorded region the
caption names, cross-dissolves adjacent steps, and draws the macOS menu bar and window
chrome for the system menus and extra windows a screen capture cannot contain. The
capture's **timetable** logs every interaction and success, and a per-chapter agent-composed
synth soundtrack (`npm run capture:manual-audio`) places spaced click/ding accents from it,
with the ambient bed fading out as the film ends. All eleven chapters render at **1920×1080**
to `video/output/manual/`, each with a `manual-<id>.txt` upload blurb (title, promise and
site links); the cover sets the app icon large in the bottom-right corner (the 512 px
bundle icon, `src-tauri/icons/icon.png`, not the 32 px favicon). Each chapter page
on the site embeds its film above the text (`landing/src/lib/videos.ts` is the
chapter → Vimeo map; the in-app manual stays offline and embeds none).

## M35.C — The end-to-end analysis tutorial ✅
One longer film (four minutes) that puts the chapters in order: characterise a recording,
frame the window, find a seamless loop, check the seam on level, brightness and pitch,
annotate the evidence, listen, compare and export. Captured by
`npm run capture:tutorial` (`e2e/manual/tutorial/`) with the same bursts, timetable and
synth soundtrack as a chapter; the `AudioAnalysisTutorial` composition adds a cover (the
512 px icon, lit from frame 0) and a closing recap. Analyzer choices and captions were
reviewed against the engine: `loudnessMomentary` (uncalibrated `loudness` reads ~0),
`spectralCentroid` for the brightness seam (the spectrum has no time axis), and honest
words for `frameRms` (a ~31 s window caps the hop at milliseconds), `pitchPyin` on a
polyphonic source, and `tempo`'s confidence. Renders at **1920×1080** to
`video/output/manual/tutorial.mp4` with a `tutorial.txt` upload blurb, and is embedded above its written form on the capstone chapter
`012 — Do one analysis, end to end` (`docs/manual/012_tutorial.md`; `landing/src/lib/videos.ts`
→ `tutorialFilm`, mapped to chapter `012`). That page carries the film's chapter marks, the
keys the pass uses, and one agent call per move, so the film and the text cannot drift;
the manual's index page links to it rather than embedding the film twice.

## M36 — Informative, telling charts ✅
Charts that are truthful, linked and legible.

## M37 — Project file migrations ✅
Versioned files that upgrade on open.

## M38 — Composite analyzer charts ✅
Several tools on one chart.

## M39 — DOT notation for filter/synth graphs ✅
Graphs as text across the app, MCP and the CLI.

## M40 — Complete fundsp coverage, subsystems and snoop ✅
Every node, nested systems, live taps.

## M41 — Multi-channel outputs and variadic tables ✅
Per-channel graph outputs and table nodes.

## M42 — Source storage: embedded, linked, live link ✅
Where the audio lives; saved references carry their own audio and re-grid (D-23).

## M43 — Audio import/export ✅
Sources move into the Sidebar; the analysis window exports as audio.

## M44 — Locale foundation (planned)
One locale list, OS detection, a quiet View → Language switch, and the shell in
Russian and Chinese (design note `004_localisation.md`).

### M44.A — Rust catalogue translation (planned)
Menu, analyzer, option and node labels through Fluent; agents stay English.

### M44.B — Analysis surfaces (planned)
Every analyzer view, chart and shared parameter in the active language.

### M44.C — Graphs, compare, annotations, dialogs (planned)
The rest of the window, from the graph editors to the error surfaces.

### M44.D — Landing and manual (planned)
Three-language site and in-app manual, with matching slugs and hreflang.

## M45 — Graph guards, throughput, and agent-surface fixes (delivered, B partial)
A graph that cannot make sound fails at compile time (or gets a sensible default) instead
of rendering silence; a multi-tool analysis conditions the window once and runs independent
units in parallel; the DOT round-trip and the `synth` source header are fixed; and the
MCP/CLI help and the `audio-analysis` skill describe the fixed behaviour (design note
`006_graph-guards-and-throughput.md`).

### M45.A — Compile-time graph input guards ✅
Per-port `InputRule` on the node catalog; required control inputs error (`GraphError::UnconnectedInput`),
safe ones default (`Q`/`gain` → `dc` inserted by the compiler); reachability warnings for dead
branches and unwired outputs (surfaced headless via `get_graph.warnings`).

### M45.B — Analysis throughput (partial)
Delivered: dev-profile `fundsp` optimization (B.1); CLI `analyze --jobs N` over files (B.3); the
`channels:[…]` sweep runs on a bounded thread pool with identical numerics (B.3).
Deferred: condition-once per window (B.2), `--windows`/multi-tool parallelism, shared STFT (B.4)
— see the note's *Deferred* section for the blocker and the recipe.

### M45.C — DOT round-trip and `synth` header bugs ✅
Quote port names in DOT edges; round-trip tests for non-zero ports (`cut`/`center`/`coef`); emit
the rendered source summary when `synth` analyzes.

### M45.D — MCP + CLI help text ✅
State the downmix default, render cost, port quoting, and node gotchas in the schemas,
clap help and catalog hints.

### M45.E — `audio-analysis` skill ✅
Correct the channel default and document the synth gotchas, stereo check and render cost.

## M46 — CLI / GUI / MCP process separation ✅
Three processes, one role each: the GUI binary never runs a stdio entry (the latent launch
bug), `hey-listen-cli --mcp` is the headless server (`--follow` adds a stderr trace),
`heylisten-mcp` is a pure stdio ⇄ loopback bridge, and the GUI's popover gains a *Follow
agent actions* toggle (off = a detached headless session). Design note
`007_cli-gui-mcp-separation.md`.

## M47 — Python reference suite ✅
A second, independent check on the engine's numbers: a Python suite generates deterministic
signals, computes expected results with `numpy`/`scipy`/`librosa`/`pyloudnorm`, runs the real
engine through `hey-listen-cli analyze --full`, and compares within tolerances. Every
analyzer in `AnalyzerId` is tiered — analytic (assert exactly), cross-check (compare to a
library), or sanity (assert the invariants a deliberately *unvalidated* custom model's
`about()` text promises) — and the wire contract stays the existing JSONL envelope (no
`schemars` layer; `ts-rs` already owns it). Delivered under `tests/reference/` with a
pinned `uv` environment, committed manifest/golden data, a CI job and the
`reference`/`maid:reference` scripts. The suite surfaced finding F-1 (`loudnessIntegrated`
applies the −0.691 LU offset twice), recorded in `tests/reference/FINDINGS.md` and kept
xfailed rather than changing engine numerics. Design note `008_reference-suite.md`.

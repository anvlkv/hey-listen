# Roadmap

Hey Listen ships one focused improvement at a time. This is the full journey —
what you can use today, what is being built now, and what is coming next.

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
Manual split and a user-facing manual rebuilt with shots and the agent reference.

## M35 — Landing page rework ✅
Astro landing with Solid islands, published manual, roadmap and acknowledgements, plus offline help (`F1`).

## M35.A — Remotion workflow film ✅
The 31.2 s landing hero: a captured session cut to the Grieg loop, with beat captions and a spotlight.

## M35.B — Video how-to guide ✅
Every manual chapter replayed as its own narrated interaction film, embedded above the chapter text.

## M35.C — The end-to-end analysis tutorials ✅
A four-minute capstone film and an advanced bird-recording tutorial; see `015_advanced_analysis.md`.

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
Where the audio lives; saved references carry their own audio and re-grid.

## M43 — Audio import/export ✅
Sources move into the Sidebar; the analysis window exports as audio.

## M44 — Locale foundation ✅
One locale list, OS detection, a quiet View → Language switch, nine locales ([design note](004_localisation.md)).

### M44.A — Rust catalogue translation ✅
Menu, analyzer, option and node labels through Fluent; agents stay English.

### M44.B — Analysis surfaces ✅
Every analyzer view, chart and shared parameter in the active language; catalog text over IPC.

### M44.C — Graphs, compare, annotations, dialogs ✅
Graph editors, compare, annotations and dialogs in the active language, including errors.

### M44.D — Landing and manual ✅
Nine-language site and in-app manual with matching slugs and hreflang; glossary-checked translations.

## M45 — Graph guards, throughput, and agent-surface fixes (delivered, B partial)
Graph guards, analysis throughput, DOT round-trip and agent fixes ([design note](006_graph-guards-and-throughput.md)).

### M45.A — Compile-time graph input guards ✅
Per-port input rules: required control inputs error, safe ones default, and dead branches warn.

### M45.B — Analysis throughput (partial)
Dev-profile `fundsp` optimization, CLI `--jobs N`, and a thread-pooled channel sweep.

### M45.C — DOT round-trip and `synth` header bugs ✅
Quote DOT edge ports, round-trip non-zero ports, and emit the source summary when `synth` analyzes.

### M45.D — MCP + CLI help text ✅
Downmix default, render cost, port quoting and node gotchas stated in schemas, help and hints.

### M45.E — `audio-analysis` skill ✅
Channel default and synth gotchas, stereo check and render cost documented in the skill.

## M46 — CLI / GUI / MCP process separation ✅
GUI, headless MCP server and stdio bridge as separate processes, with a *Follow agent actions* toggle.

## M47 — Python reference suite ✅
A Python suite cross-checking engine numbers, with per-analyzer tiers and finding F-1 xfailed.

## M48 — Analysis graphs ✅
Compose analyzers, code, and charts into one typed, saveable graph (design note `009_analysis-graphs.md`).

### M48.A — Edge type lattice ✅
`Family` + axis/domain metadata; the port-type vocabulary.

### M48.B — Analyzer-as-node ✅
One node kind per `AnalyzerId`, derived — not restated — with `family_of` as its output type.

### M48.C — Rhai code node ✅
A sandboxed transform with instance-declared ports; the code editor, the `rhai` skill, and *Install skills*.

### M48.D — Visualizer sink nodes ✅
One sink per chart renderer; map data to axes; render in a tab.

### M48.E — Persistence + surface ✅
DOT/`GraphSpec` round-trip, MCP/CLI, tabs, edge visuals — and an all-graphs save→close→load test.

### M48.F — Docs and tutorial (merged into M48.N)
Folded into the final gated item M48.N.

### M48.G — Raw samples analyzer ✅
A `RawSamples` analyzer node exposing the raw PCM buffer as a `Series` input.

### M48.H — One tabbed palette: rename + tabs ✅
One tabbed palette (Analyzers | Code | Results); visualizers renamed to results.

### M48.I — Results sidebar entries ✅
Chart nodes as named, persistent sidebar entries under a divider; run no longer auto-opens tabs.

### M48.J — Export node ✅
An `export` sink that writes its input to a JSON/CSV file.

### M48.K — Rhai editor tab + console ✅
A dedicated code tab, port management, project-relative `scriptFile`, and print/debug capture.

### M48.L — Rhai engine & editor polish ✅
Theme retune, bundled `rhai-sci`/`rhai-rand`, categorized snippets and an empty default node.

### M48.M — E2E + polish ✅
WebdriverIO spec `tests/e2e/specs/s5-analysis-graph.spec.ts` across the changed surfaces.

### M48.N — Docs + tutorial ✅
Manual chapters `014_analysis-graphs.md` and `015_advanced_analysis.md`, their films, and agent docs.

## M49 — Built-in agent (Rig) + reworked MCP surface ✅
An in-process Rig agent loop, a superoptimized tool surface, and Off / MCP / Agent ([design](011_built-in-agent.md)).

### M49.A — Reworked tool catalog ✅
One list, one place (`McpTool`); schemas tightened from the Rust tables.

### M49.B — Three-backend dispatch ✅
One `Backend` enum + `route::dispatch`; the `silent-live` view-following gate.

### M49.C — Rig + Stronghold + `AgentConfig` ✅
Dependency, provider/model (fetched) + keys, audio-modality flags.

### M49.D — The agent loop ✅
Tool shims, dynamic context, state-gated tools, streaming turns.

### M49.E — Audio passthrough (planned)
`listen` (audio in); generation adoption (audio out, secondary).

### M49.F — UI: the switch + Chat/Sessions sidebars ✅
Off / MCP / Agent replaces the MCP button; follow folded in; sidebars in Agent mode; follow-up: co-op delegation.

### M49.G — Docs + agent reference ✅
Manual chapter `016_agent.md` (all locales), updated MCP/agent chapters, `mcp.md` co-op entry.

## M50 — Reference-suite extensions and discrepancy chase-down ✅
Pulse, conditioning, perception and E2E reference suites ([design note](012_reference-discrepancies.md)).

### M50.A — Harness prerequisites ✅
Windowed generated analyses, half-open slice reference, unique ids, time-grid checks, plumbing.

### M50.B — Known-pulse and time-grid suite ✅
Single-sample pulses across offsets, windows, hop/FFT and resampling; findings F-2…F-7.

### M50.C — Conditioning and spatial-exception suite ✅
Filter graphs, channel selection/downmix, SciPy resampler cross-check, spatial exception.

### M50.D — Perception benchmarks ✅
Pinned phonometry/MoSQITo references, calibration fixtures, perception benchmarks, findings F-8…F-14.

### M50.E — E2E correctness mirror ✅
Golden-loaded UI checks, request assertions, timeline consistency and negative controls.

### M50.F — Docs, findings, landing, CI ✅
Structured findings F-2…F-14, reference docs, landing accuracy page and CI golden gates.

## M50.G — Resolving F-2 … F-14: fixing the implementation ✅
Fixed the deterministic engine bugs (F-8, F-2, F-14, F-3, F-4, F-6, F-7, F-5, F-11, F-12); F-9/F-10 narrowed.

### M50.G.A — F-8 perception calibration ✅
Standard RMS dB SPL, Parseval power STFT, masking keeps sub-floor leakage.

### M50.G.B — F-2 / F-14 window slice and prominence ✅
Half-open window slice with source-time re-base; ±2-bin main-lobe prominence.

### M50.G.C — F-3 polyphase resampler ✅
Polyphase Kaiser(5) FIR equivalent to `scipy.signal.resample_poly`.

### M50.G.D — F-4 pitch voicing and timestamps ✅
librosa YIN voicing, pYIN observation model, autocorrelation frame-centre times.

### M50.G.E — F-6 / F-7 modulation grid and warm-up ✅
Integration-window centre times, half-window sound gate, fixed silence pre-roll.

### M50.G.F — F-5 f64 spectral contrast ✅
Spectral-contrast STFT in f64 so burst-transition valleys are unperturbed.

### M50.G.G — F-9 / F-13 loudness and masking ✅
Per-ear specific loudness before binaural inhibition; masking fixed by F-8 + F-14; F-9 narrowed.

### M50.G.H — F-11 / F-12 modulation rate response ✅
Single broad modulation band-pass per rate aligns roughness and fluctuation strength.

### M50.G.I — F-10 disposition + docs and landing ✅
F-10 narrowed to the MG-vs-ISO-532-1 model basis; findings, design notes and docs updated.

## M50.H — ISO 532-1 Zwicker loudness + DIN 45692 sharpness (planned)
Add Zwicker as a `LoudnessModel` option and retire F-9/F-10 ([design note](014_zwicker-loudness-sharpness.md)).

### M50.H.A — Stationary Zwicker model (planned)
Port the stationary Zwicker core and Tables A.1–A.9, digit-for-digit vs phonometry.

### M50.H.B — Surface + F-9/F-10 disposition (planned)
`LoudnessModel` option, Bark `specificLoudness`, Zwicker sharpness; retire F-9/F-10.

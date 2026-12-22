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
Archive / development / manual split, and a user-facing manual rebuilt with shots and the agent reference.

## M35 — Landing page rework ✅
An Astro landing with Solid islands; the manual, roadmap and acknowledgements published beside it, plus the offline in-app manual (`F1`).

## M35.A — Remotion workflow film ✅
The 31.2 s landing hero: a captured session cut to the Grieg loop, with beat captions and a spotlight.

## M35.B — Video how-to guide ✅
Every manual chapter replayed as its own narrated interaction film, embedded above the chapter text.

## M35.C — The end-to-end analysis tutorials ✅
A four-minute end-to-end analysis film, tied to the capstone chapter, plus a second
advanced-analysis tutorial (`tutorial-advanced`) on the bird recording: a multi-output
filter and an analysis graph, tied to chapter `015`.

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

## M44 — Locale foundation ✅
One locale list, OS detection, a quiet View → Language switch, and nine locales —
English, Japanese, German, Simplified Chinese, Spanish, French, Brazilian Portuguese,
Korean and Russian (design note `004_localisation.md`).

### M44.A — Rust catalogue translation ✅
Menu, analyzer, option and node labels through Fluent; agents stay English.

### M44.B — Analysis surfaces ✅
Every analyzer view, chart and shared parameter in the active language. Analyzer
`title`/`description`, section names and engine option `label`/`help` are read from the
Rust catalogue over IPC (`analyzer_catalog` / `analyzer_detail`), not restated in the
frontend; the frontend-owned prose (about copy, view-only params, chart and readout
labels) lives in the `analyzers` namespace.

### M44.C — Graphs, compare, annotations, dialogs ✅
The rest of the window, from the graph editors to the error surfaces: node labels and
node parameter names from the Rust catalogue, the five remaining frontend namespaces
(`graphs`, `compare`, `annotations`, `projects`, `errors`), locale-aware tab titles and
command/shortcut names.

### M44.D — Landing and manual ✅
Nine-language site and in-app manual, with matching slugs and hreflang. `docs/manual/`
is now `{en,ja,de,zh-CN,es,fr,pt-BR,ko,ru}/` with front matter; the agent reference stays
English under `en/`; the help window follows the active locale. All translations were
reworked with DeepL CLI against the controlled glossary in
`docs/development/translation-glossary.tsv`.

## M45 — Graph guards, throughput, and agent-surface fixes (delivered, B partial)
Compile-time graph input guards, analysis throughput, DOT round-trip and agent-surface fixes (design note `006_graph-guards-and-throughput.md`).

### M45.A — Compile-time graph input guards ✅
Per-port input rules: required control inputs error, safe ones default, and dead branches warn.

### M45.B — Analysis throughput (partial)
Dev-profile `fundsp` optimization, CLI `--jobs N`, and a thread-pooled channel sweep; window conditioning and shared STFT deferred.

### M45.C — DOT round-trip and `synth` header bugs ✅
Quote DOT edge ports, round-trip non-zero ports, and emit the source summary when `synth` analyzes.

### M45.D — MCP + CLI help text ✅
Downmix default, render cost, port quoting and node gotchas stated in schemas, clap help and hints.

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
A sandboxed transform with instance-declared ports; the code editor, the `rhai` skill, and the *Install skills* action.

### M48.D — Visualizer sink nodes ✅
One sink per chart renderer; map data to axes; render in a tab.

### M48.E — Persistence + surface ✅
DOT/`GraphSpec` round-trip, MCP/CLI, tabs, edge visuals — and an all-graphs save→close→load test.

### M48.F — Docs and tutorial (merged into M48.N)
Folded into the final gated item M48.N.

### M48.G — Raw samples analyzer ✅
A `RawSamples` analyzer node exposing the raw PCM buffer as a `Series` input.

### M48.H — One tabbed palette: rename + tabs ✅
Collapse the three side-by-side palettes into one panel with tabs (Analyzers | Code | Results); rename visualizers → results.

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
Manual chapter `014_analysis-graphs.md` with its own chapter film, the advanced-analysis
tutorial chapter and film (`015_advanced_analysis.md`, `tutorial-advanced`), plus
README/agent-reference updates. English-only; localisation deferred.

## M49 — Built-in agent (Rig) + reworked MCP surface (planned)
An in-process Rig agent loop, a superoptimized tool surface, and an Off / MCP / Agent
switch (design note `011_built-in-agent.md`).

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
Off / MCP / Agent replaces the MCP button; follow folded in; sidebars in Agent mode.
Follow-up: co-op mode (dedicated single-tool MCP delegation endpoint, toggle + live Chat observability); POI decimation default; stop/queue.

### M49.G — Docs + agent reference ✅
Manual chapter `016_agent.md` (all locales), updated chapters for the reworked MCP/agent
surface, skill `mcp.md` co-op entry, localised UI + landing copy via the incremental
i18n scripts.

## M50 — Reference-suite extensions and discrepancy chase-down ✅
Windowed reference analyses, a known-pulse/time-grid suite, conditioning/resampling/spatial
coverage, perception benchmarks, and a golden-driven E2E mirror with timeline consistency
(design note `012_reference-discrepancies.md`).

### M50.A — Harness prerequisites ✅
Windowed generated analyses, independent half-open window-slice reference, unique analysis
ids, filter option, time-grid check kinds, and dependency/version plumbing.

### M50.B — Known-pulse and time-grid suite ✅
Single-sample pulse fixtures across offsets, windows, hop/FFT, and resampling; timestamp
localisation and shift invariance for every analyzer family; findings F-2…F-7 recorded.

### M50.C — Conditioning and spatial-exception suite ✅
Filter graphs, channel selection/downmix, SciPy resampler cross-check, and the spatial
duplicate-path exception.

### M50.D — Perception benchmarks ✅
Pinned phonometry/MoSQITo references, calibration fixtures, the `benchmark` tier for the
perception analyzers, and recorded findings F-8…F-14.

### M50.E — E2E correctness mirror ✅
Golden-loaded UI checks, captured request assertions, timeline consistency, window/
resample/spatial/perception cases, and negative controls in
`e2e/specs/e-correctness.spec.ts`.

### M50.F — Docs, findings, landing, CI ✅
Structured findings F-2…F-14 (all xfailed), updated reference design note and README, a
landing accuracy page listing the open findings and `benchmark` tier, and CI golden-group
regeneration gates.

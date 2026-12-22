# Analysis graphs: composing analyzers, code, and charts (M48)

Filter and synth already compose *audio* through one node model (design note `006`,
`graphs.md` "One model, two graphs"). This milestone adds the third graph: an **analysis
graph** that composes *data* — analyzers (roots) → code (transforms) → visualizers (sinks)
— reusing the same `GraphSpec`/DOT/catalog discipline, with `Family`-typed data on the
edges instead of audio.

One rule drives it: **every analyzer is a node, every transform is an analyzer or code, and
every result is a chart — composed once, typed, and saved, not a per-tool round-trip.**

The source and analysis window stay **implicit** (the project's current source + window,
exactly as `run_analysis` reads them today); edges carry only *derived* data. Audio is not
an edge in M48.

## Scope

Independently deliverable sub-milestones, each subdivided below so no part is overloaded or
underspecified. M48.A (the edge type) lands first because every later phase types its ports
against it; the rest are ordered by dependency.

| Part | What |
| --- | --- |
| M48.A | Edge type lattice: `Family` + axis/domain metadata; the port-type vocabulary |
| M48.B | Analyzer-as-node: one node kind per `AnalyzerId`, derived — not restated |
| M48.C | Rhai code node: instance-declared ports; the editor, the `rhai` skill, and *Install skills* |
| M48.D | Visualizer sink nodes: one kind per chart renderer, mapped to a tab |
| M48.E | Persistence + surface: round-trip, MCP/CLI, tabs, edge visuals — and an all-graphs save/load test |
| M48.F | Merged into M48.N |
| M48.G | Raw samples analyzer |
| M48.H | One tabbed palette (Analyzers \| Code \| Results) |
| M48.I | Results sidebar entries |
| M48.J | Export node |
| M48.K | Rhai editor tab + console |
| M48.L | Rhai engine & editor polish |
| M48.M | E2E + polish |
| M48.N | Docs + tutorial |

## Status

A–N delivered: the first pass built A–E; the refinement pass built G–M — the
`rawSamples` analyzer, the single tabbed palette (Analyzers | Code | Results),
first-class result entries in the sidebar (name + explicit open), the `export` file
sink, the Rhai code tab with port management and captured `print`/`debug` console,
project-relative `scriptFile`, the bundled `rhai-sci` / `rhai-rand` packages, and the
E2E spec `tests/e2e/specs/s5-analysis-graph.spec.ts`. **M48.N (docs + tutorial) is delivered**
too: the English-only manual chapter `docs/manual/en/014_analysis-graphs.md`, the tutorial
act `tests/e2e/manual/tutorial/steps/compose.ts` woven into `012_tutorial.md`, and the
README/roadmap updates. Localisation of the chapter is deferred.

## Concrete types (exact, from the code)

The audio graph's serialization lives in `src-tauri/src/audio/graph/types.rs` (exported to
`src/bindings/` by ts-rs):

```rust
pub struct GraphSpec  { nodes: Vec<GraphNode>, edges: Vec<GraphEdge> }
pub struct GraphNode  { id: String, kind: String, params: Vec<f32>, subgraph: Option<Box<GraphSpec>> }
pub struct GraphEdge  { from: String, from_port: usize, to: String, to_port: usize }
```

The node catalog lives in `src-tauri/src/audio/graph/nodes/mod.rs`:

```rust
pub struct NodeDef {
    kind: &'static str, label: &'static str, category: NodeCategory,
    input_ports: &'static [&'static str], input_rules: &'static [InputRule],
    output_ports: &'static [&'static str], params: &'static [NodeParam],
    filter_only: bool, synth_only: bool, hint: &'static str,
    subsystem: bool, table: Option<NodeTable>,
}
pub struct NodeParam { key: &'static str, label: &'static str, default: f32, min: f32, max: f32, step: f32, unit: Option<&'static str> }

pub fn record_ports(def: &NodeDef) -> Option<Vec<&'static str>>;  // inputs then outputs, when >1 port
pub fn record_label(def: &NodeDef) -> Option<String>;             // the `label=` for a record
pub fn detail_json(kind: &str) -> Option<Value>;                  // → `recordPorts` / `labelTemplate`
```

Two facts drive the design: (1) `GraphNode.params` is **positional `Vec<f32>`**, and (2)
`record_ports`/`record_label` only emit a record when a node has **more than one** input or
output port. The analyzer catalog is `audio/analyzers.rs::list()` (→ `AnalyzerId`,
`family_of`), and the raw compute entry is:

```rust
// audio/analysis/tools/mod.rs — the per-tool compute over an already-conditioned buffer.
pub fn run(tool: AnalyzerId, mono: &[f32], sample_rate: u32,
           params: &SharedParams, options: &ToolOptions) -> Result<AnalysisResult, AnalysisError>;

// audio/analysis/mod.rs — slices + conditions (mixdown → filter → resample), then calls `tools::run`.
// This is the same entry `run_analysis` / the MCP `run_analysis` tool use.
```

## Model

Three node kinds, one data direction, one edge type.

| Kind | Arity | Notes |
| --- | --- | --- |
| **Analyzer** (`AnalyzerId`, one kind each) | 0 data inputs → 1 typed output | The roots. Reads the implicit source/window. Output type is `family_of(id)`. |
| **Rhai** (`rhai`) | N in → M out, *instance*-declared | The transform tier. Ports come from the record label, not the catalog. |
| **Visualizer** (one kind per chart renderer) | 1 typed input → 0 outputs | The sinks. Render a tab; no downstream edges. |

Analyzers have no data inputs in M48 (their many knobs are *params*, not ports — see
M48.B); visualizers have no outputs. Dead branches (a Rhai output that never reaches a
visualizer) warn, reusing the reachability walk from M45.A. No cycles, no self-links,
unknown kind/port/param is an error — the same rules as the audio graph.

The graph runs over the project's current source + window. A graph with no visualizer is
valid (compute-only, for the CLI/MCP), just as `run_analysis` with `display: false` is.

## M48.A — Edge type lattice

### A.1 — The `Axis` enum and the edge type

`Family` (read from `family_of`) is the primary edge type, but it is not enough to map a
result to an axis: a `Series` can be time-domain (`frameRms`) or not, and a chart needs to
know what its `x`/`y` are. Introduce one small `Axis` enum — the *only* new type in this
phase — and define the edge as:

```rust
/// What a result dimension means, so a visualizer can label its axes truthfully (M36).
pub enum Axis { Time, Frequency, Band, Channel, Bin, Index, Scalar }
```

- **`Family`** — the categorical shape (`Scalar`/`Series`/`Spectrum`/`Matrix`/`Spectrogram`/
  `Events`/`Notes`). Source of truth: the existing enum (TS `"scalar" | "series" |
  "spectrum" | "matrix" | "spectrogram" | "events" | "notes"`).
- **`Axis`** — the dimension meaning, derived from `Family` for analyzer outputs and
  *declared* on a Rhai node's ports.

`Family` already encodes most of this (Series = scalar-over-x; Spectrum = freq bins; Matrix
/Spectrogram = two axes; Events/Notes = time + list; Scalar = none); `Axis` only refines the
few Series that are not time and carries the channel/frequency-domain distinction.

### A.2 — The analyzer → (Family, Axis) map

A **generated** table — not prose — enumerating each `AnalyzerId`'s `family_of(id)` plus its
implied `Axis`, with a drift test mirroring `every_analyzer_has_a_family` (in
`audio/analyzers/family.rs`): every `AnalyzerId` has an entry, and the entry's family equals
`family_of(id)`.

### A.3 — `typecheck` and the port vocabulary

A `typecheck(source, sink)` helper that decides whether an edge's source type may feed a
sink port's expected type: exact `Family` match for v1; an `Axis` mismatch is a *warning*,
not an error, until M48.D formalizes the mapping. This is the vocabulary the catalog's
`recordPorts`/`labelTemplate` carry.

### Validation

`cargo check`; the A.2 drift test.

## M48.B — Analyzer-as-node

### B.1 — A sibling wire type (keyed, mixed params)

`GraphNode.params: Vec<f32>` is positional and numeric; analyzer params are **keyed and
mixed-type** (floats, an int-or-null `channel`, the `WindowKind` enum, keyed options). Do
not contort them into a positional float list, and do not change the audio `GraphNode`
(that is a breaking format change to filter/synth). The analysis graph gets a **sibling**
spec that reuses `GraphEdge` and the DOT record conventions but keyed params:

```rust
pub struct AnalysisGraphSpec { nodes: Vec<AnalysisNode>, edges: Vec<GraphEdge> }
pub struct AnalysisNode     { id: String, kind: String, params: serde_json::Map<String, Value> }
```

The frontend editor already keeps keyed params (`GraphNode` editor data is
`params: Record<string, number>` in `src/lib/graph/types.ts`); the delta is *mixed-type*
values, not keyed-ness.

### B.2 — Catalog generation

Generate one node kind per `AnalyzerId` — **derived** from the one analyzer catalog
(`ANALYZERS` / `family_of`), never a second hand-written list. An analyzer node's params are
optional `start`/`end` (default the current window), the shared params and per-tool options
(from `analyzer::list()` / the existing `get_analyzer` metadata), and the result shaping
(`summaryOnly`/`includeData`/`maxPoints`/`maxPointsMode`/`axis`) — which is what bounds the
   data a downstream Rhai node sees. Its one output port is typed `family_of(id)`; the few analyzers
that emit distinct sub-results (`noteMetrics` → `notes` + `gaps` + `syllables`, one port per
`NoteMetricsResult` field) get one output port per sub-result. `display`/`transient` do not
exist on a node.

### B.3 — Discovery surface

`list_nodes` / `get_node { kind }` for `graph: analysis` answer from the generated table,
reusing `record_ports`/`record_label`/`detail_json` (the same path `get_node` uses today), so
the DOT parser, editor palette, MCP and CLI all read one source. A drift test asserts every
`AnalyzerId` has an analysis node kind whose output type equals `family_of(id)`.

### B.4 — Compile and run

An analyzer node runs `analysis::run_window(...)` over the implicit source/window — the same
entry `run_analysis` uses — and a two-analyzer graph composes. A DOT round-trip
(`GraphSpec → DOT → GraphSpec` is identity, port names quoted per M45.C.1) holds.

### Validation

`cargo check`; `cargo test` for the B.2/B.3 drift test and the B.4 DOT round-trip.

## M48.C — Rhai code node

### C.1 — Embed [Rhai](https://github.com/rhaiscript/rhai/raw/refs/heads/main/.github/skills/rhai-embedding/SKILL.md)

Add `rhai` (Apache/MIT) as a dependency, sandboxed and immutable-by-default, with bounded
loops/operations, the `grain` bytecode VM, and terminate-on-runaway hooks. Register the
result shapes as Rhai maps/arrays (dynamic) rather than a custom type per `Family`.

Rhai is the **orchestration/glue** tier, not the compute tier: the analyzers do the DSP;
Rhai filters, reshapes, routes and derives scalars. The boundary is *soft guidance + hard
sandbox limits*, not a prohibition, enforced by the defaults above and by shaping an
analyzer's output (`maxPoints`/compact) before it reaches Rhai.

### C.2 — Instance-declared ports

One `rhai` kind with **instance-declared** ports: the record label names its N inputs and M
outputs (reuse `record_ports`/`record_label`), and the script's `fn` signature must match —
params are the input ports in order, the return is the output (or a map of the M named
outputs). Each output port *declares* its `Family` (and `Axis`); the runtime result must
match or it is an error. This breaks the "fixed arity per kind" assumption the audio catalog
holds — `rhai` is a kind whose ports come from the *instance*, not the table — and it is
scoped to C.2.

### C.3 — The code editor

A proper editor, not a textarea: **CodeMirror 6** — the standard for embedded code editing,
fully themeable, tree-shakeable, with autocomplete/lint/hints. The project has no editor
dependency today (only `marked`/`dompurify` for annotations), so this is a new one:

- **Solid wrapper** — a thin Solid wrapper (`solid-codemirror` / `codemirror-solid`); the
  app is Solid-first and must not drag in a React runtime.
- **Rhai grammar** — no first-party `@codemirror/lang-rhai`. Start from
  `@codemirror/lang-javascript` (Rhai is "JS-like, Rust-like") for highlighting; a bespoke
  Lezer Rhai grammar is polish, not a blocker.
- **Hints** — a completion source fed from the node's declared port names and the registered
  host API, not a hardcoded Rhai keyword list.
- **Theming** — CodeMirror's `EditorView.theme` is a plain CSS object; map it onto the app's
  `ThemeBase`/`ThemeMode` (`lib/themeFile.ts` / `state/themes.ts`), reusing `chartTheme` /
  `activeThemeId`, so light/dark follow the active theme like every chart.

### C.4 — The `rhai` skill

Ship a **project-local** skill `.agents/skills/rhai/SKILL.md` (per `create-skill`), so agents
author node scripts correctly. It reflects the **restricted subset** a Hey Listen node
allows (bounded loops, sandboxed), not the whole language — embed a trimmed cheatsheet, not
a copy of upstream `RHAI-CHEATSHEET.md`. Do not duplicate `AGENTS.md`.

### C.5 — Install skills (MCP popover)

An **Install skills** action in the MCP popover copies the bundled skills'
`*.md` files — `.agents/skills/<name>/*.md`, e.g. `.agents/skills/audio-analysis/*.md` and
`.agents/skills/rhai/*.md` — into a user-specified directory (their agent's skill dir, e.g.
`~/.agents/skills/`). The files already ship with the app, so this is copy, not bundle.

This is the one **capability change** in the milestone: the directory picker needs the
`dialog` plugin permission, and the copy runs as a Rust command (`std::fs`) rather than the
JS `fs` API, so no JS `fs` capability is needed. The surface is `McpPopover.tsx` +
`state/mcpSettings.ts` (the `mcpStatus` / `setMcpEnabled` / `setMcpFollow` view over
`get_mcp_status` / `set_mcp_config`), extended with a `copy_skills { destination }` command
and a button + picker.

### Validation

`cargo check`; tests for the sandbox (a script cannot touch the host), the port↔signature
match, and a runaway script terminating. The skill: `npm run check:landing` /
`build:landing` (skills publish beside the manual). The popover: `npm run typecheck` and an
E2E spec.

## M48.D — Visualizer sink nodes

### D.1 — Sink kinds

One sink kind per **chart renderer**, keyed by the result `Family` — the same axis the
charts already dispatch on (`timeChart.ts` for `series`, `FrequencyChart.tsx` for
`spectrum`, `MatrixView.tsx` for `matrix`/`spectrogram`, `RhythmView.tsx` for `events`,
`NoteSegmentChart.tsx` for `notes`, `Readout` for `scalar`) — plus the two non-`Family`
renderers `waveform` and `modulation` that `compareViewFamily` (`state/compare/id.ts`)
already names. Read the renderer set from `compareViewFamily`, do not restate it.

The node's params are the **axis mapping** — which incoming data dimension binds to
`x`/`y`/color/level — so the user/agent wires *what* to show, and the node maps *how*.

### D.2 — Render path

Decouple chart-from-analyzer: the sink renders through the existing chart registry
(`components/analyzer/chartImage.ts` → `registerChartImage` in `state/exportRegistry.ts`) and
the Workbench tab system (`open_tool`), so a visualizer node opens/focuses its tab like a
computed analyzer tab — not a new render surface.

### D.3 — Axis mapping and typecheck

The mapping UI binds dimensions to axes; `typecheck` enforces an exact `Family` match and
warns on an `Axis` mismatch (M48.A.3) until the mapping is fully specified here.

### D.4 — Integration

A composed graph (analyzer → Rhai → visualizer) renders its result in a dock tab — the step
that makes the graph *observable*.

### Validation

`npm run typecheck`; `npm run dev` then `http://localhost:1420/preview.html`; an E2E spec
once the tab is user-visible.

## M48.E — Persistence + surface

### E.1 — Tab and graph API

A new `ToolId` variant (the `analysis` editor tab) beside `Filter`/`Synth` — added in
`audio/analyzers/id.rs` (`workbench_ids!`, with its `analyzer()` arm returning `None`). On
the frontend, `GraphKind` (`src/lib/graph/types.ts`) gains `"analysis"`, and a new
`AnalysisGraphTab.tsx` wraps `<GraphEditor graph="analysis">` beside `FilterGraphTab.tsx` /
`SynthGraphTab.tsx`. `get_graph { graph: analysis }` / `set_*_graph` / `list_nodes` /
`get_node` answer from the M48.B table.

### E.2 — Persist and round-trip

The analysis graph saves into `.heyl` as `LAYOUT.graphs.analysis` (a `GraphSpec`-like spec of
**named** `id`-referenced nodes, exactly as subsystems nest a `GraphSpec`). The `layout`
field is already an opaque `serde_json::Value` in `SaveProject`/`LoadedProject`
(`project/write.rs` / `project/read.rs`), so **no project-file schema change is needed** —
only the `ToolId` enum grows (its `open_tools` wire encoding is backward-compatible). DOT/
`GraphSpec` round-trip is identity, reusing the M45.C quoting rules.

### E.3 — Survive save → close → load (all graphs)

The round-trip must be pinned with a test. Today `src/project/tests.rs::round_trips_every_section`
only round-trips an **empty** `graphs: {}`, and `tests/project_migration.rs` asserts
`dockview` survives but never a populated graph — so **no test currently proves a graph with
nodes + edges survives save→close→load**. M48 adds one that round-trips a **populated**
graph for **all three** — filter, synth, and analysis — through
`write_project → read_project` identically:

```rust
// src/project/tests.rs — extend the existing round-trip to a populated graph.
#[test]
fn a_populated_graph_survives_save_and_load() {
    let spec = analysis_graph_spec();           // named nodes + edges, non-empty
    let save = SaveProject { layout: json!({ "graphs": { "analysis": spec } }), ..base() };
    let mut bytes = Cursor::new(Vec::new());
    write_project(&mut bytes, &save, 1).unwrap();
    let reread = read_project(&mut Cursor::new(bytes.into_inner())).unwrap();
    assert_eq!(reread.layout["graphs"]["analysis"], json!(spec)); // same nodes + edges
}
```

### E.4 — Headless compute

The MCP/CLI compute an analysis graph headless (no visualizer required), so the batch path
matches the interactive one.

### E.5 — Edge visuals

`color = Family`, `pattern = Axis`, and **thickness is not a type channel** (it already
means data volume everywhere; reserve it for that or for highlight/active state). The legend
is a projection of M48.A — draw it after the lattice is stable.

### Validation

`cargo test` (regenerates `src/bindings/`; commit the result); `npm run typecheck`; the
matching `maid:*` gate for the changed surface.

## M48.F — Docs and tutorial (merged into M48.N)

The original docs/tutorial scope is folded into **M48.N**, the single final gated item.
Nothing here is worked until the user approves.

## M48.G — Raw samples analyzer

Expose the raw PCM sample buffer as a graph input, so a Rhai node (or the `waveform`
visualizer) can compute on actual samples rather than an enveloped series. The existing
`AnalyzerId::Waveform` is "time-domain shape with peak/RMS levels" — not raw.

- **`src-tauri/src/audio/analyzers/id.rs`** — add `RawSamples` to `workbench_ids!` (strum /
  serde / `ts_rs` derive and round-trip come for free).
- **`src-tauri/src/audio/analyzers/family.rs`** — `family_of`:

  ```rust
  AnalyzerId::RawSamples => Family::Series,   // raw PCM is a sample-rate series
  ```

- **`src-tauri/src/audio/analyzers/catalog/mod.rs`** — a `BASE` entry (`title: "Raw samples"`,
  `section: Section::Time`).
- **`src-tauri/src/audio/analysis/…`** — a dispatch arm that reads `state.audio.source`
  (`SourceData { samples: Vec<f32>, sample_rate: u32, channels: u16 }`), slices `[start, end]`
  (in samples), and returns an `AnalysisResult` shaped as a `Series`. This is the one new
  engine path; every other analyzer flows through `analysis::run_window_with`.

Because `nodes.rs` derives the node table from `AnalyzerId`/`family_of`, the palette entry,
output port (`out`, typed `Series`/`Time`) and `list_nodes`/`get_node` all appear with no
catalog hand-editing.

**Open decision:** reuse `Family::Series` + `Axis::Time` (recommended; `viz:waveform` renders
it, `maxPoints` decimates it) vs. a dedicated `Family::Samples`. Recommend `Series`/`Time`
first; `Samples` is a clean follow-up if the edge type must read "raw PCM".

### Validation

`cargo check`; a filtered test asserting `family_of(RawSamples)`/`analyzer_axis(RawSamples)`
and that `run_analysis_graph` emits the sample values. `cargo test` regenerates
`src/bindings/`.

## M48.H — One tabbed palette (rename `visualizers` → `results`)

The three side-by-side palettes collapse into **one palette panel with a tab strip on
top** — `Analyzers` | `Code` | `Results` — so three columns no longer crowd the canvas
and only one group is shown at a time. The panel's single collapse toggle stays (this
replaces the per-palette collapse-height concern).

- **Rename** `visualizers` → `results` in `src/lib/analysisGraph/palette.ts`:

  ```ts
  export interface AnalysisPalette {
    id: "analyzers" | "code" | "results";   // was "visualizers"
    …
  }
  // analysisPalettes() last entry:
  { id: "results", title: "Results", groups: visualizerGroups() }
  ```

- **`src/components/graphEditor/AnalysisGraphEditor.tsx`** — replace the
  `.analysis-palettes-row` `<For each={palettes()}>` (three `<GraphPalette bare>`) with one
  tabbed palette: a tab strip over the active palette's body. Add a tabbed mode to
  `GraphPalette` (or a small `TabbedGraphPalette`) reusing its search, groups and
  drag/click-add behaviour; the active tab is local state (`createSignal`), default
  `"analyzers"`.
- **`src/styles/analysisGraph.css`** — drop `.analysis-palettes-row`; add the tab-strip
  styles (the panel keeps the single `max-height` and the existing collapse toggle).

### Validation

`npm run typecheck` (the `id` union literal changes); UI-only — `npm run dev` →
`preview.html`; E2E tab switch in M48.M.

## M48.I — Results sidebar entries

Chart (`viz:*`) nodes become named, persistent sidebar entries under a divider — exactly like
`sidebar.subsystems` — instead of auto-opening tabs on every run. Run does **not** open
charts; the user (or an agent) opens one explicitly.

1. **Naming + persistence** — a `label` param on the sink node (round-trips through `.heyl`
   for free; nodes are already keyed params). Extend `visualizer_params()` in
   `src-tauri/src/audio/analysis_graph/params.rs` (currently `xField`/`yField`/`colorField`)
   with a `label` string param. Survives save→close→load, already pinned by the M48.E.3
   all-graphs test pattern.
2. **Derived list** — new `src/state/analysisResults.ts` mirroring `state/subsystems.ts`:

   ```ts
   export function analysisResults(): AnalysisResultRef[] {
     return ANALYSIS_GRAPH.nodes
       .filter((n) => visualizerKindOf(n.data.kind) !== null)
       .map((n) => ({ nodeId: n.id, kind: n.data.kind, label: /* name or kind label */ }));
   }
   ```

3. **Sidebar** — `src/components/Sidebar.tsx`, beside the existing `sidebar.subsystems` block:
   a `sidebar.results` divider, each row calling `openVisualizerTab(nodeId, label)`.
4. **Node "open chart" button** — in `src/components/graphEditor/AnalysisGraphNode.tsx` for a
   `viz:*` kind (`nodrag nopan`), via `openVisualizerTab` + `visualizerPanelId` from
   `lib/analysisGraph/visualizerTab.ts`.
5. **Run does not auto-open** — `src/state/analysisViz.ts`: split `showVisualizerResults` (store
   results) from the auto-open loop; `runAnalysisGraphAndShow` keeps storing but drops the
   `openVisualizerTab` loop.
6. **Toolbar spacing** — `src/components/AnalysisGraphTab.tsx`: separate *Layout/Delete* from
   *Run* (a `.graph-toolbar-spacer` or margin utility).

### Validation

`npm run typecheck`; E2E in M48.M.

## M48.J — Export node

A `results` node that writes its input to a file (JSON and/or CSV) rather than rendering.

**Recommendation:** a new node kind `"export"` (sibling to `"rhai"`), *not* a `VisualizerKind`
variant — `VisualizerKind` is the chart-renderer set (`compareViewFamily`); export is a file
sink.

- **`compile.rs`** — `compile_kind` gains an `"export"` arm → `NodeKind::Export` (one untyped
  input, zero outputs; validate exactly one incoming edge like `validate_sinks`).
- **`run.rs`** — the `Export` arm writes `input_json(...)` to disk: params `path` (resolved
  relative to the project dir, like the `scriptFile`/linked-source rule) and `format`
  (`json`/`csv`, reusing the M12 `export_analysis` writers where possible).
- **`palette.ts`** — the `results` palette gains an `export` entry; needs a catalog entry so
  `analysisNodeKind`/`list_nodes` see it.
- DOT round-trip: `"export"` is just another kind string — no `dotCodec`/`dotParse` special
  casing beyond its param set (`path`, `format`).

### Validation

`cargo check`; a filtered test that an `export` node writes a file and reports success;
`npm run typecheck`.

## M48.K — Rhai editor tab + console

Remove the inline editor and promote Rhai to a first-class editing surface.

- **`src/components/graphEditor/RhaiNodeFields.tsx`** — drop the embedded `RhaiEditor` and raw
  JSON fields. Instead: port management (buttons/dropdowns adding/removing `params.inputs` via
  `updateAnalysisParam`/`removeAnalysisParam`), the declared `outputs` summary, and an **Edit**
  button that opens the code tab, plus a `scriptFile` field.
- **Dedicated code tab** — a new `RhaiCodeTab.tsx` addressed per-node (`rhai:<nodeId>`,
  mirroring `visualizerPanelId`/`parseVisualizerPanelId`), hosting `RhaiEditor` full-height plus
  a console pane below.
- **Refs relative to project** — `src-tauri/src/audio/analysis_graph/rhai.rs` `read_script_file`
  resolves `scriptFile` relative to the project dir (the M42 linked-source rule,
  `project/mod.rs::resolve_link`); the frontend stores/renders paths relative to the project.
- **print/debug capture** — `rhai.rs` `build_engine()` replaces the no-op
  `on_print`/`on_debug` with a bounded capture buffer (an `Arc<Mutex<Vec<String>>>` cleared
  before each `eval_dynamic`, read after). Extend `RhaiNodeOutput` with `console: Vec<String>`
  so the `run_analysis_graph` envelope carries it to the app and headless MCP alike.
  Frontend: `analysisViz.ts` stores it per node id; `RhaiCodeTab.tsx` renders it below the
  editor; `AnalysisGraphNode.tsx` shows a condensed last-line on the node.

### Validation

`cargo test` (regenerates bindings for the envelope change); `npm run typecheck`; a test that
`print` output is captured and returned.

## M48.L — Rhai engine & editor polish

- **Theme (item 7)** — retune the token→`ChartTheme` mapping in `src/lib/rhaiEditor.ts`
  `rhaiEditorTheme` (`.tok-*` classes) for tasteful contrast; the editor already reconfigures on
  `activeThemeId()`, so light/dark follow once it lives in its own tab.
- **First-class integration + docs link (item 8)** — enable the `rhai` `sync` feature (the
  engine is shared/immutable and analysis runs off-thread; confirm `Send + Sync`), and add an
  *About/Help* affordance in the code tab linking to `https://rhai.rs/book/`.
- **Bundle `rhai-sci` + `rhai-rand` (item 9)** — add both packages and register their functions
  in `build_engine()`; keep the sandbox bounds (`MAX_OPERATIONS`, no `import`/`eval`).
- **Snippets (item 10)** — `src/lib/analysisGraph/snippets.ts`: put a plain empty code node
  **first** as the default (`RHAI_DEFAULT_SNIPPET`), then group the rest by category ("Math",
  "Reshape", "Notes/events", "Random", "Scientific"). `palette.ts` `codeEntries()` currently
  flat — group it like `analyzerGroups()`.

### Validation

`cargo check` (new deps + features); `npm run typecheck`; `npm run maid` (new deps → knip /
dup / size gates).

## M48.M — E2E + polish

WebdriverIO specs (run `npm run test:e2e -- --spec tests/e2e/specs/<file>.spec.ts`), one per changed
surface: raw-samples node (G); single tabbed palette + tab switch (H); results sidebar + node open-chart +
run-does-not-auto-open (I); export writes a file (J); Rhai code tab, port add/remove,
print/debug console (K); theme switch recolors the editor (L).

Add test ids (`sidebar.analysisResult`, `analysis.node.openChart`, `rhai.console`, …) in the
same change as the UI, per the "rename its test id in the same change" rule. Reuse
`tests/e2e/support/session.ts` and `tests/e2e/support/selectors.ts`.

### Validation

The targeted E2E specs; one full `npm run maid` before hand-off.

## M48.N — Docs + tutorial

The merged docs/tutorial item — delivered English-only (item 12); localisation deferred.

- **Manual chapter** `docs/manual/en/014_analysis-graphs.md`: the three node kinds, the edge
  type, authoring a graph in DOT, the Rhai node + `rhai` skill, the *Install skills* action,
  the results sidebar, and the export node.
- **Tutorial case** woven into `012_tutorial.md` with the existing step/shot structure, plus a
  Remotion composition in `video/` (M35.B/C) — e.g. *find every call, then chart pitch against
  loudness*: `noteMetrics` → Rhai (keep the loudest N) → a scatter visualizer.
- **Agent reference** — update `.agents/skills/audio-analysis/*.md` for the new surface
  (raw samples, export, print/debug console).
- **README tables + roadmap check-off**.

### Validation

`npm run check:landing` and `npm run build:landing`. Because the chapter is English-only,
`check:landing` reports the missing `014_analysis-graphs.md` in the other locale trees
until localisation lands; that is the expected state for this milestone.

## Delivery order

1. M48.G (raw samples) — independent; establishes the raw-PCM→family path.
2. M48.H (single tabbed palette: rename + tabs) — independent.
3. M48.I (results sidebar) — builds on the results concept.
4. M48.J (export node) — the results palette gains a file sink.
5. M48.K (Rhai editor tab + console) — the big Rhai UX change.
6. M48.L (Rhai engine + editor polish) — refines K.
7. M48.M (E2E + polish) — rides on G–L.
8. M48.N (docs + tutorial) — delivered; English-only initially.

## Do not

- **Fork the analyzer catalog** — the analysis node table is generated from `AnalyzerId` /
  `family_of`, never a second list (the clone gate and "one list, one place" apply).
- **Restate `Family` / renderer values** in prose — read from `family_of` and
  `compareViewFamily`; counts are never prose.
- **Change the audio `GraphNode`** — the analysis graph is a sibling spec (`AnalysisNode`),
  not a widening of `GraphNode.params`.
- **Make Rhai the compute tier** — DSP stays in the analyzers; Rhai is glue, bounded by
  sandbox limits and by shaping data before it arrives.
- **Add audio edges** in M48 — the source/window are implicit; revisit only if a graph must
  analyze multiple sources or filter chains.
- **Grow existing files past the 400-line maid budget** — new modules (`analysis_graph/…`),
  split rather than raise.
- **Ship `copy_skills` without its capability change** — the directory picker needs the
  `dialog` permission.
- **Model `export` as a `VisualizerKind`** — it is a file sink, not a chart renderer.
- **Let `print`/`debug` capture grow unbounded** — bound the console buffer like every other
  sandbox limit.

## Out of scope / Deferred

- Audio-as-edge (multi-source / filter-chain-in-graph analysis).
- A Rhai node emitting a `Family` other than its declared output (coercion/loose typing).
- A bespoke Lezer Rhai grammar and in-editor docs/completions beyond the declared ports
  (JS highlighting + port/API hints ship first).
- A dedicated `Family::Samples` — deferred unless the raw-samples edge type must read "raw
  PCM" (see M48.G's open decision).
- Any change to analyzer numerics — the graph runs the same `analysis::run_window` the
  MCP/CLI do.

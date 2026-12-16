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
| M48.F | Docs: a manual chapter and an end-to-end tutorial (with film), per the M35.B/C pattern |

## Status

Planned. Nothing below is built; this note is the decision record and delivery plan.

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
(`summaryOnly`/`includeData`/`maxPoints`/`axis`) — which is what bounds the data a
downstream Rhai node sees. Its one output port is typed `family_of(id)`; the few analyzers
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

## M48.F — Docs and tutorial

### F.1 — Manual chapter

`docs/manual/en/014_analysis-graphs.md`: the three node kinds, the edge type, authoring a
graph in DOT, and reading a visualizer tab. The *Install skills* action and the `rhai` skill
go here too (how to make an agent author Rhai).

### F.2 — Tutorial + film

A plausible use case, e.g. *find every call in a recording, then chart pitch against
loudness*: `noteMetrics` → Rhai (keep the loudest N) → a scatter visualizer. Woven into
`012_tutorial.md` (or a new chapter) with the existing step/shot structure, plus a Remotion
composition in `video/` captured by a `capture:tutorial`-style e2e config (M35.B/C).

### F.3 — Localisation

The chapter and tutorial follow the nine-locale manual (M44); the agent-facing `rhai` skill
stays English.

### Validation

`npm run check:landing` and `npm run build:landing`.

## Delivery order

1. M48.A (edge type) — every later phase types against it.
2. M48.B (analyzer node) — unblocks the two-analyzer proof.
3. M48.C (Rhai): C.1–C.2 (node), then C.3 (editor), C.4 (skill), C.5 (install skills).
4. M48.D (visualizer sinks) — needs the typed edges and a chart to bind.
5. M48.E (persistence + surface + edge visuals), including E.3's all-graphs test.
6. M48.F (docs + tutorial + film).

Each phase lands with its E2E: the graph editor interaction (M48.B/D), the Rhai editor
(M48.C), the visualizer tab (M48.D), and the tutorial walkthrough (M48.F) get a WebdriverIO
spec, run with `npm run test:e2e -- --spec e2e/specs/<file>.spec.ts`.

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

## Out of scope / Deferred

- Audio-as-edge (multi-source / filter-chain-in-graph analysis).
- A Rhai node emitting a `Family` other than its declared output (coercion/loose typing).
- A bespoke Lezer Rhai grammar and in-editor docs/completions beyond the declared ports
  (JS highlighting + port/API hints ship first).
- Any change to analyzer numerics — the graph runs the same `analysis::run_window` the
  MCP/CLI do.

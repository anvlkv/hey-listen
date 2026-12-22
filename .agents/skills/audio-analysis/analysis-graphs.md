# Analysis graphs

An analysis graph composes **analyzers** (the roots), **Rhai code nodes** (the glue
tier), **visualizer sinks** (`viz:<kind>`) and an **export** file sink over the project's
current source + analysis window. Edges carry a typed value (`Family` + `Axis`). DOT is
the canonical text form: read it, edit it, send it back.

The filter/synth graphs share the DOT conventions but are a different surface — see
[`graphs.md`](graphs.md). The Rhai node contract is in the `rhai` skill.

## Node kinds

| Kind | Inputs | Outputs | Notes |
| --- | --- | --- | --- |
| an `AnalyzerId` (`spectrum`, `noteMetrics`, `rawSamples`, …) | none | one typed `out`, or `noteMetrics`'s `notes` / `gaps` / `syllables` | Reads the implicit source + window. Its knobs are **params**, not ports. |
| `rhai` | N, declared per instance | M, declared per instance | Ports live in the node's `inputs` / `outputs` params. |
| `viz:<VisualizerKind>` (`viz:series`, `viz:spectrum`, `viz:notes`, `viz:scalar`, …) | one typed `in` | none | A chart sink. Params: `xField`, `yField`, `colorField`, `label`. |
| `export` | one **untyped** `in` | none | Writes the incoming value to a file. Params: `path`, `format` (`json` \| `csv`). |

- Every `VisualizerKind` has a `viz:<kind>` sink; its required input family is the
  renderer's family (exact match enforced; an `Axis` mismatch is only a warning).
- A graph with no visualizer (compute-only) is valid; it is how a headless batch or an
  agent derives values without drawing.
- Visualizer sinks and `export` take exactly one incoming edge. Analyzers take none.
  No cycles, no self-links, one source per input, unknown kinds/params/ports are errors.

## Discovery — never guess

- `list_nodes { graph: "analysis" }` — the combined catalog: every analyzer kind with
  its `inputPorts` / `outputPorts` (`edgeType.family` / `edgeType.axis`), every param
  (`key`, `label`, `default`, `kind`, `min`/`max`/`step`/`unit`, `choices`, `help`),
  then the `viz:*` sinks, `rhai`, and `export`. Omit `graph` for the filter/synth catalog.
- `get_node { graph: "analysis", kind }` — one entry plus its `recordPorts` /
  `labelTemplate` (the exact multi-port `label=`). Reads back as `{ node, dot }`:
  `dot` is a ready-to-paste skeleton with every param at its default (`rhai` has
  `dot: null` because its ports are per instance). Custom `kind` values are errors.
- `get_graph { graph: "analysis" }` — `{ graph, layout, spec, dot, warnings }` in the
  app (the `layout` is the editor canvas positions), `{ graph, dot, spec, warnings }`
  headless. `spec` is the structured form `{ nodes: [{ id, kind, params }], edges: [{ from, fromPort, to, toPort }] }`.
- `set_analysis_graph { graph | graphFile }` — installs and validates (DOT text,
  `graphFile` path, or a legacy JSON spec); `graph: null` clears. An invalid graph fails
  at install without computing anything.
- `run_analysis_graph { graph? | graphFile? }` — computes the **installed** graph, or a
  one-shot graph supplied in the call.

**Pass `graphFile` for anything non-trivial.** A multi-line DOT string passed as a JSON
argument can have `\n` decoded to a real newline before the parser sees it; writing a
`.dot` file and passing `graphFile` avoids the whole class of escaping mistakes.

## DOT format

Same conventions as the audio graph, with keyed params:

```dot
digraph {
    node [shape=record];
    spec [kind="spectrum", includeData=true, maxPoints=256];
    stats [kind="rhai", script="fn main(spec) { ... }", inputs="[\"spec\"]", outputs="{\"total\": {\"family\": \"scalar\", \"axis\": \"scalar\"}}"];
    readout [kind="viz:scalar", label="Spectrum total"];
    spec -> stats;
    stats -> readout;
}
```

- **Node statement** — `id [kind="…", param=value, …];`; strings are quoted, numbers /
  booleans / `null` bare. A `rhai` node accepts only `script` (or `scriptFile`),
  `inputs`, `outputs`; a sink's `label` is a normal param (its display name), not a
  record label. `inputs` and `outputs` are **compact JSON inside a DOT quoted string**
  (the escapes are decoded like any DOT string): `inputs="[\"spec\"]"`,
  `outputs="{\"total\": {\"family\": \"scalar\", \"axis\": \"scalar\"}}"`.
- **Record label** — a multi-port node (`noteMetrics`, or a `rhai` node with more than
  one input or output) must carry the exact `label="<a> a | <b> b | …"` listing its
  ports in **inputs-then-outputs** order. Take the string from `get_node`'s
  `labelTemplate`, or from `get_graph`'s `dot`.
- **Edge endpoints** — `from -> to`, with `node:port` when the endpoint node has more
  than one port on that side (`stats:total -> chart`). A port name starting with a
  compass letter (`n`/`e`/`s`/`w`/`c`, e.g. `notes`, `syllables`, `spec`) **must be
  quoted**: `nm:"notes" -> chart;`. Single-port nodes need no port name.
- `AnalysisGraphSpec → DOT → AnalysisGraphSpec` is identity (types, param order and
  scripts included). Don't hand-minimise the text — send back what `get_graph` gave you.

## Analyzer node params

Each analyzer node carries, in addition to its own per-tool options (the same metadata
`get_analyzer` reports):

- **`start` / `end`** — optional analysis window in source seconds (default `null` =
  the project's current window).
- **Shared params** — `fftSize`, `hop` (fraction of `fftSize`), `randomizedOverlap`,
  `windowFn`, `channel` (`null` = downmix), `resampleTo`, `freqMinHz`, `freqMaxHz`. A
  node's values override the project defaults for that node only.
- **Shaping** — `summaryOnly` (default `false`), `includeData` (default `false`),
  `maxPoints` (`null` = all), `maxPointsMode` (`"poi"` default = extremes, peaks/valleys,
  transitions and richest/dullest frames plus coverage; `"uniform"` = even spacing),
  `axis` (`"array"` \| `"compact"`). This is what bounds
  the data a **downstream** Rhai node or Rhai-fed sink receives: with the default
  compact mode a spectrum arrives as stats, not `{ freqs, magDb }` — set
  `includeData: true` (and `maxPoints` to thin) before a Rhai node needs the arrays.
  `summaryOnly` feeds the canonical summary map instead.

A visualizer sink wired directly to an analyzer still gets the analyzer's **full
result** (the chart needs the arrays) regardless of the node's `includeData`.

## Rhai nodes

See the project `rhai` skill (`.agents/skills/rhai/SKILL.md`) for the exact
`script`/`inputs`/`outputs` schema, the entry function rules, the accepted return
shapes per `Family`, the sandbox limits and the bundled `rhai-sci` / `rhai-rand`
packages. Facts that matter at graph level:

- Output port index order is the **alphabetical key order** of the `outputs` object;
  input port index order is the `inputs` array order.
- One output → return the value directly; several → return a map keyed by the port
  names (`#{ a: …, b: … }`).
- Inputs arrive as the upstream shaped value (see Shaping above), as a plain Rhai
  map/array. An unconnected input arrives as unit `()`.
- `scriptFile` resolves relative to the project directory and must end in `.rhai`;
  `script` and `scriptFile` are mutually exclusive.
- `print` / `debug` lines are captured (bounded) and returned as `console` on the
  node's envelope, shown in the app's Rhai code tab and condensed on the node.

## `export` node

- One untyped input; accepts an analyzer's shaped result (with `includeData` for full
  arrays) or a Rhai port's value.
- `path` — absolute, or relative to the project directory. `format` — `json` (default)
  or `csv`. Missing parent folders are created.
- CSV shapes: a numeric array → one `value` column; an array of objects (events/notes
  records) → header + rows; an object of equal-length arrays (e.g. `{ freqs, magDb }`)
  → columns; any other object → `key,value` rows. A compact preview (no `includeData`)
  therefore writes a `key,value` dump — expected, not a defect. The envelope reports
  `{ path, format, bytes }` under `exports.<nodeId>`.

## `run_analysis_graph` response

```text
{
  graph: "analysis",
  window: { start, end },
  params: { … shared params … },
  nodes:       { <analyzerId>: { kind, edgeType, summary, result? } },
  rhai:        { <nodeId>: { ports: [{ name, edgeType, value }], console: [ … ] } },
  visualizers: { <nodeId>: { kind, edgeType, value? } },
  exports:     { <nodeId>: { path, format, bytes } }
}
```

- The call's own `summaryOnly` / `includeData` / `maxPoints` / `axis` bound this
  **response** (compact by default), independent of each analyzer node's `includeData`
  (which bounds what downstream nodes see). `summaryOnly: true` omits visualizer
  `value`s; `includeData: true` includes them.
- In the app, running an installed graph also populates and opens its visualizer tabs, showing
  its charts in the window; a **one-shot** `run_analysis_graph { graph }` touches no tabs.
  Visualizer tabs are transient — they do not appear in `get_state.openTools`.
- The analysis graph is persisted as `LAYOUT.graphs.analysis` by `save_project` and
  restored by `open_project`; `list_projects` reports whether a project has one.

## Workflow

1. `get_state` — source shape, current window, shared params.
2. `list_nodes { graph: "analysis" }` — choose kinds; `get_node { graph: "analysis", kind }`
   for the exact params and skeleton of the few kinds you use.
3. Compose the graph as DOT (write a file, pass `graphFile`) and `set_analysis_graph`.
4. `run_analysis_graph { summaryOnly: true }` first; escalate to the compact result,
   then `includeData: true` + `maxPoints` only when you need arrays.
5. Keep the numbers you got and the window they were measured over.

## Gotchas

- **`noteMetrics` is gate-sensitive.** Its note/gap detection depends on `gateDb`
  (dB below the window peak), `gateFloorDb`, `hysteresisDb`, `minNoteMs`, `minGapMs`.
  On a quiet recording the default `gateDb` can collapse the result to a handful of
  notes or none — tune the gate for the source rather than concluding "no calls".
- **`includeData` is off by default on analyzer nodes.** A Rhai node fed a compact
  result sees stats, not arrays (`spec.magDb` would be missing). Set `includeData: true`
  (and `maxPoints`) on the analyzer that feeds it.
- **`rawSamples` is sample-rate length.** It is a `Series` at sample resolution, not an
  envelope — thin it with `maxPoints` before a Rhai node or chart sees it, or use
  `waveform` / `frameRms` for an envelope.
- **`rhai` sinks are untyped inputs; `viz:*` sinks are family-checked.** A `viz:notes`
  sink fed a bare notes array works (the app normalizes a bare array or partial map to
  `NoteMetricsResult`); a family mismatch on a `viz:*` edge is a compile error.
- **`summaryOnly` and `includeData` are mutually exclusive** on a call, as on a node.
- **`set_analysis_graph` on the bridge replaces the editor graph.** It clears first;
  a graph that fails validation leaves nothing installed. Re-read with `get_graph`
  before editing an agent-modified graph.
- **No `import` / `eval`, no host functions.** A Rhai node cannot read files, so
  `scriptFile` is the only way to keep a source on disk — and it is read by Rust, not
  by the script.

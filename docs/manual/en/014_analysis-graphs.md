---
slug: 014-analysis-graphs
locale: en
sourceCommit: 1b67552
status: source
---

# 014 — Compose analyzers, code, and charts

**In short.** An **analysis graph** composes the tools in this manual into one typed
dataflow: analyzer nodes read the source and window, a Rhai code node transforms their
results, and a chart sink draws a value or an `export` sink writes a file. One graph runs
together, saves with the project, and is the same graph an agent drives as DOT.

![The analysis graph: analyzer, Rhai code, and chart sink nodes](../assets/014-graph.png)

## Build a graph

1. Open **Graphs** in the activity bar and choose **Analysis graph**. A fresh project
   opens on the default example: a *Spectrum* analyzer node feeding a Rhai gain transform
   feeding a *Spectrum chart* sink.
2. Add a node from the one tabbed palette: **Analyzers** (grouped by the Sidebar's
   sections), **Code** (the `rhai` kind plus its snippets, grouped by category), or
   **Results** (every chart sink, then the *Export to file* sink). Click an entry, or drag
   it onto the canvas.
3. Wire nodes by dragging from an output port to an input port. Each port is labelled
   with its **Family** (`spectrum`, `series`, `notes`, `scalar`, …); the legend at the
   bottom left maps Family to colour and Axis to line pattern. A chart sink is
   family-checked and refuses an incompatible port; a `rhai` or `export` input accepts
   any family.
4. Open a node's **Parameters** on its card to set the optional **Start** / **End**
   window, the shared analysis parameters, the tool's own options, and result shaping.
   A node's values override the project defaults for that node only.
5. Press **Run** in the toolbar. The graph computes over the current source and analysis
   window; a graph with no chart sink still runs, so a compute-only graph works. **Clear**
   (the trash button) resets the graph to the default example.
6. Open a chart from the **Results** section in the Graphs Sidebar — or from the **Open
   chart** button on a sink node. Run does not open charts for you.

![The Rhai code tab, with its Run button and console](../assets/014-rhai.png)

## Write a Rhai node

A `rhai` node is the sandboxed transform tier: it filters, reshapes and derives values
from what an analyzer produces. Its card manages the ports and opens the code tab.

- **Ports** live on the card. Add, rename and remove **Inputs**; add, rename and remove
  **Outputs**, choosing each output's **Family** and **Axis**. Input order is the script's
  parameter order; output port indices follow the alphabetical order of their names.
- **Edit** (the pencil button) opens the node's **Rhai code** tab in the Workbench. It
  holds a full-height editor that offers the declared input ports as completions, its own
  **Run** button, a **Rhai docs** link to [`https://rhai.rs/book/`](https://rhai.rs/book/),
  and the **Console** below.
- **Script file.** A node runs an inline `script` by default. The folder button picks a
  `.rhai` file instead (relative to the project directory); only a file-backed node shows
  the file field, with buttons to browse or return to an inline script. `script` and
  `scriptFile` are mutually exclusive.
- **Run and console.** `print` and `debug` output is captured (bounded) and returned with
  the run: the code tab's **Console** shows every line, and the node card shows the last
  one.
- **Sandbox.** The engine disables `import` and `eval` and registers no host functions — a
  script cannot read files. Operation, depth, string, array and map limits bound every
  run. The bundled **rhai-sci** (statistics and linear algebra) and **rhai-rand** (random
  numbers) packages are available in addition to the language core. The restricted subset,
  the entry-function rules and the accepted return shape per Family are in the `rhai`
  skill: [`.agents/skills/rhai/SKILL.md`](https://github.com/anvlkv/hey-listen/blob/main/.agents/skills/rhai/SKILL.md).

## Write or draw a result

- **Chart sinks** — every chart renderer has a `viz:<kind>` sink (`viz:series`,
  `viz:spectrum`, `viz:spectrogram`, `viz:matrix`, `viz:events`, `viz:notes`,
  `viz:modulation`, `viz:waveform`, `viz:scalar`). It draws the computed value in its own
  tab, addressed per sink node. Double-click a sink's title to name it; the name is its
  **Results** entry and its chart title. Its `xField` / `yField` / `colorField` parameters
  override the renderer's default mapping. A chart wired directly to an analyzer receives
  the full result even when the analyzer's own shaping is compact.
- **Export** (the *Export to file* entry in the Results palette) writes its input to a
  file instead of drawing it: `path` is absolute or relative to the project directory
  (missing folders are created), and `format` is `json` or `csv`. Its input is untyped, so
  it accepts an analyzer's shaped result or a Rhai port's value.

## Advanced — shaping, text, and saving

**Analyzer node parameters.** Every analyzer node carries, besides its own tool options:
`start` / `end` (source seconds; empty uses the project window), the shared parameters
(`fftSize`, `hop` as a fraction of `fftSize`, `randomizedOverlap`, `windowFn`, `channel`,
`resampleTo`, `freqMinHz`, `freqMaxHz`), and the shaping an MCP `run_analysis` call takes:

- **Summary only** (`summaryOnly`) feeds the canonical summary map instead of data.
- **Include data** (`includeData`) returns the raw result arrays instead of the compact
  preview. It is off by default, so a Rhai node fed an analyzer sees stats, not arrays —
  turn it on (and set **Max points** to thin the data) before a script reads `magDb` or
  `values`.
- **Max points** (`maxPoints`) thins series and matrix arrays when data is included.
- **Axis** (`array` or `compact`) spells a uniform time axis as every time or as
  `{ start, hop, length, end }`.

**Rhai values.** An analyzer's shaped result arrives as a plain Rhai map or array; an
unconnected input arrives as unit `()`. One output returns the value directly; several
outputs return a map keyed by port name. The returned value is checked structurally
against the declared Family.

**DOT and the project file.** The graph is project content: it is saved in the `.heyl`
file (`LAYOUT.graphs.analysis`) with its node positions, and undo/redo steps through its
edits with the rest of the project. DOT is the canonical text form for interchange and
for an agent: `get_graph { graph: "analysis" }` reads it back and `set_analysis_graph`
sends an edited graph in. Unlike Filter and Synth, the analysis editor has no DOT
import/export button of its own. A multi-port node's record label must list its ports in
inputs-then-outputs order, and a port name beginning with a compass letter must be quoted;
take the skeleton from `get_node` rather than guessing either.

**Install the agent skills.** In the Toolbar **AI** popover (with **MCP** selected),
**Install skills** copies the bundled `audio-analysis` and `rhai` skills into a folder
you pick, so your agent has the same catalog, DOT conventions and Rhai contract this
chapter describes. The built-in agent already carries them — in **Agent** mode it builds,
validates and runs the same graph from [Chat](016_agent.md).

## With an agent

```text
get_graph          { graph: "analysis" }                  # canonical DOT, layout and spec
list_nodes         { graph: "analysis" }                  # analyzers, viz:* sinks, rhai, export
get_node           { graph: "analysis", kind: "rhai" }    # one kind and its DOT skeleton
set_analysis_graph { graphFile: "graph.dot" }             # install and validate (or graph: null)
run_analysis_graph { summaryOnly: true }                  # compute the installed graph
run_analysis_graph { graphFile: "graph.dot", includeData: true, maxPoints: 256 }
```

- `get_graph` returns DOT, the structured `spec` and the editor `layout` (in the app).
  `set_analysis_graph` validates kinds, parameters, ports and edge types at install, so
  an invalid graph is refused before anything computes.
- `run_analysis_graph` answers `{ graph, window, params, nodes, rhai, visualizers,
  exports }`. `nodes` maps each analyzer id to its summary (and result when asked),
  `rhai` maps each node id to its ports and captured `console`, `visualizers` maps each
  sink id to its value, and `exports` reports each export's path, format and bytes.
- The call's `summaryOnly` / `includeData` / `maxPoints` / `axis` bound the response,
  independent of each node's own shaping. On the bridge, running an installed graph also
  shows its charts in the window; a one-shot `graph` touches no tabs.
- Prefer passing `graphFile` for a multi-line DOT graph: a JSON-string argument can lose
  its newlines before the parser sees it.
- The built-in agent drives the same calls — analyzer nodes, `rhai` transforms, `viz:*`
  and `export` sinks — from the Chat rail; see [016](016_agent.md).

The full surface — node kinds, port and record-label rules, the envelope and the gotchas —
is the agent reference: [Driving the analysis engine](audio-analysis/SKILL.md),
[Analysis graphs](audio-analysis/analysis-graphs.md), [MCP server](audio-analysis/mcp.md),
and [Filter and synth graphs](audio-analysis/graphs.md) for the shared DOT conventions.

## From the command line

The batch CLI has no analysis-graph command yet: `hey-listen-cli` runs one analyzer at a
time (`analyze`), and its `nodes` command lists the filter/synth catalog. For an analysis
graph in a script or CI, use the headless MCP server (`hey-listen-cli --mcp`) with
`set_analysis_graph` and `run_analysis_graph`.

## Where it fits

The analysis graph reuses the same analyzers, window and shared parameters as the rest of
the app — see [Measure what the window contains](005_analyzers.md),
[Do one analysis, end to end](012_tutorial.md), and
[Advanced analysis: split the bands and chart the call](015_advanced_analysis.md) for a
worked case. For the audio graphs, see [Shape the sound](004_graphs.md).

Back to [the manual index](README.md)

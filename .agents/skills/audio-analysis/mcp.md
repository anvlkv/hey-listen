# MCP server (bridge + headless)

Agent-facing interface over the engine the app uses. Every tool takes an optional
`target` (a label from `list_projects`) to address a specific window instead of the focused
one.

## Entry points

Three processes, one job each — the GUI binary is **never** a stdio entry.

- **`heylisten-mcp`** — a pure stdio ⇄ loopback **bridge** to the running app. Turn the
  server on in the Toolbar **MCP** popover first; the bridge errors with *"enable MCP in
  Hey Listen first"* when nothing is serving.
- **`heylisten-mcp --coop`** — bridge to the **co-op endpoint** instead: a dedicated,
  single-tool surface available when **Co-op mode** is toggled on in the Agent settings
  pane (default port `47101`). Its only tool is `delegate_task { task, project, workingDirectory }`:
  it hands a task to the built-in agent on a chosen project (label or display name;
  default focused) sandboxed to an absolute working directory (default the configured
  workspace). The run streams into the app's Chat so the user can watch; the caller gets
  a compact `{ sessionId, status, output, truncated, usage, project, workingDirectory }`
  (output capped at 6000 characters), never the whole thread.
- **`hey-listen-cli --mcp`** — a **headless** stdio server with no GUI. Add `--follow` for a
  human-readable trace of each `tools/call` on **stderr** (stdout stays the JSON-RPC
  stream). It never launches, bridges to, or follows the app.

The popover's **Client config** segment switches between the two snippets, and its **Copy**
button writes the matching `mcpServers` JSON (with the absolute binary path) to the
clipboard.

## Follow or detached (the app)

- **Follow agent actions ON** (default) → each `tools/call` runs through the same
  stores/commands the UI uses; the UI follows (`open_tool` opens a tab — its optional
  `position` splits the Workbench into a grid — `open_audio_file` replaces the timeline).
- **Follow OFF** → the session is **detached**: a per-connection headless engine that never
  touches the loaded project or window. The compute and project-file tools work; app-only
  tools (live preview, annotations, chart export, Workbench layout) answer *"requires the
  app"*, and the window never reacts.

`get_state.server.mode` reports `bridge` (the app, either follow setting) or `headless`
(`hey-listen-cli --mcp`).

## Tool inventory

`tools/list` always answers. Compute tools work headless and bridged; the rest answer
*"requires the app"* headless.

| Group | Tools | Headless? |
| --- | --- | --- |
| Observe | `get_state`, `list_analyzers`, `get_analyzer`, `list_nodes`, `get_node` | yes |
| Source | `open_audio_file`, `close_source`, `render_synth`, `list_input_devices`, `list_output_devices`, `list_processes` | yes |
| Analyze | `run_analysis`, `set_analysis_window`, `set_view`, `set_shared_params`, `set_tool_options`, `set_filter_graph` | yes |
| Tabs | `open_tool`, `close_tool` | yes — headless they maintain `SETUP.openTools`, which `save_project` writes (no layout: `open_tool.position` is ignored) |
| Project | `save_project`, `open_project`, `new_project` | yes (source + setup + annotations + `openTools`; parents created) |
| Project window | `open_project_window` | app-only (opens/raises a window at a `.heyl`, returns its label) |
| Compare | `compare_analysis`, `list_projects` | `compare_analysis` yes (project **path** headless, live label bridged, or `saved: true`) |
| Export (data) | `export_analysis`, `export_all` | yes (`export_all` headless takes an explicit `tools` list) |
| Export (audio) | `export_audio` | yes — writes the source through the filter graph to WAV / FLAC / AIFF (no GUI) |
| Graphs | `get_graph`, `set_synth_graph`, `set_analysis_graph`, `run_analysis_graph` | `get_graph` yes (reads back as DOT); `set_synth_graph` app-only (editor layout); analysis graph tools work headless |
| Preview/capture | `preview`, `stop_preview`, `set_output_gain`, `start_capture`, `stop_capture` | app-only |
| Annotations | `list_annotations`, `get_annotation`, `create_annotation`, `update_annotation`, `delete_annotation`, `set_selected_annotation` | app-only (but `save_project` writes the `annotations` you pass headless) |
| Export (chart) | `export_chart` | app-only (needs the rendered canvas) |
| Themes | `list_themes`, `get_theme`, `set_theme`, `import_theme`, `export_theme` | headless lists bundled only |

Templates (M13) are planned, not yet exposed.

## Run, read, compare

`run_analysis { tool, channels: [0, 1, 2] }` runs the tool once per **output** channel and
returns one envelope each under `channels` (with `channel` on the entry). Use it to compare
a filter graph's bands in one call; it overrides `params.channel` and is always transient.

`compare_analysis` diffs the **same** analyzer on two sides:

- `with` — a project label from `list_projects` (bridged), a project **file path** (`.heyl`,
  headless), or `saved: true` for the owner's stored snapshot.
- `bOffset` (seconds) shifts the reference on the relative axis; `includeData` / `maxPoints`
  / `maxPointsMode` / `axis` / `summaryOnly` shape the sides and delta like `run_analysis`.
  B is read-only.
- **B must be a different project.** A `with` that resolves to the owner's own window/file is
  refused (`… is this project`) rather than returning a perfect match. To compare against the
  owner's own stored baseline, use `saved: true` — that is the only valid self-pair.
- `bOffset` shifts by a **constant** only; there is no time-tolerant matching. A sustained pad
  vs a phrase has no meaningful frame pairing — compare per-band profiles (mean chroma /
  centroid over each window) instead of frame-paired matrices.
- `includeData: true` on a matrix/spectrogram family returns every frame × band cell (thousands
  of values). Prefer `summaryOnly` or `maxPoints` (default POI keeps extremes,
  peaks/valleys, transitions and the richest/dullest frames; a spectrogram cut gains
  `times` for the kept frames), and check `comparability` (`mismatches`,
  `filtersDiffer`) before trusting the delta.
- The last successful comparison is stored in the owner; `save_project` writes it to
  `COMPARE` and the app reopens it as a compare tab.

## Filter, synth & analysis graphs

Author the filter and synth graphs through the one node catalog and the `GraphSpec`/DOT
form — see [`graphs.md`](graphs.md) for the model, the node map and sound design.
Analysis graphs compose analyzers, Rhai code nodes, `viz:*` sinks and `export` — see
[`analysis-graphs.md`](analysis-graphs.md) for the whole surface.

- `list_nodes` / `get_node { kind }` — the catalog; `get_node` returns a ready-to-paste DOT
  skeleton plus `recordPorts` / `labelTemplate` (the exact multi-port `label=`). **Never
  guess a port, key, or record label.** Pass `graph: "analysis"` for the analysis catalog.
- `get_graph { graph: filter|synth|analysis }` — read the current graph back as DOT.
- `set_filter_graph { graph, enabled: true }` — install the filter (runs upstream of preview
  and every analyzer); `graph` is DOT text, a `graphFile` path, or a `GraphSpec` object, and
  `null` / `enabled: false` clears it.
- `render_synth { graph, seconds }` — render a synth graph to 48 kHz mono and **adopt it as
  the source**; `graph` is the same DOT/path/`GraphSpec` forms (headless) or the editor graph
  (bridged).
- `set_synth_graph { graph }` — app-only: set the synth editor's layout.
- `set_analysis_graph { graph | graphFile }` — install (or `null`-clear) the analysis graph;
  validated at install. `run_analysis_graph` computes it (or a one-shot graph) and returns
  `{ graph, window, params, nodes, rhai, visualizers, exports }`.

## Projects, tabs, comparisons from a script

A project = source + `SETUP` (window, params, options, `openTools`) + `LAYOUT` (graphs,
filter, popouts) + annotations + saved comparison snapshots. All scriptable; nothing below
opens a window.

**Headless (no app)** — one session, one project:

```text
open_audio_file { path }                  # or render_synth { graph, seconds }
set_analysis_window { start, end }        # optional
# transient / params / options             # same overrides as run_analysis
set_filter_graph { graph, enabled: true } # a GraphSpec (no editor headless)
open_tool { tool: "spectrum" }            # repeat; records SETUP.openTools
compare_analysis { tool, with: "/abs/reference.heyl", summaryOnly: true }
save_project { path, openTools: [...], annotations: [...], embedSource: true }
get_state                                 # → openTools + savedComparisons + window/params
```

`open_project { path }` loads a project's tabs/comparison into the session;
`compare_analysis { saved: true }` re-runs against the loaded snapshot.

## Workbench layout: tabs vs a grid (app-only)

`open_tool` adds a **tab** to the main group by default. Pass a `position` to place it —
the way to show several analyzers as a grid instead of stacked tabs:

```text
get_state                            # → workbench.groups: [{ id, tools, activeTool }]
open_tool { tool: "spectrogram" }                                    # a tab (default)
open_tool { tool: "spectrum", position: { direction: "right" } }    # split main group
open_tool { tool: "mfcc", position: { referenceGroup: "spectrogram", direction: "below" } }
```

- `direction`: `within` (a tab in that group — the default) or `left` / `right` /
  `above` / `below` (split that group and put the tab on that side). Spellings are
  dockview's.
- `referenceGroup`: a group id from `get_state.workbench.groups`, **or** a tool id already
  open in the group (easier). Omitted = the main group. An unknown value **fails**
  (no silent fallback), so read the groups again if a tab was closed.
- `close_tool` merges nothing back: closing the last tab of a group collapses it.
- **App-only.** Headless has no layout: `position` is ignored, only `SETUP.openTools` is
  recorded, and the app opens those tabs in one group. A grid survives a save only when
  the app saved the project (`LAYOUT.dockview`); a headless `save_project` writes no layout.

**Bridged (app running)** — two live windows:

```text
open_project_window { path: "/abs/reference.heyl" }   # → { label, path, reused }
list_projects                                          # wait until that label is ready
compare_analysis { tool, with: "<label>" }             # live A/B, UI follows
save_project { path }                                  # saves the live tabs + comparison
```

## Data, chart + audio export

- `export_analysis { tool, path?, format: json|csv }` — one analyzer as a JSON provenance
  envelope or wide-matrix CSV (+ `.meta.json` sidecar). Omit `path` to get the `text` back.
- `export_all { dir, formats }` — every open tab (or, headless, an explicit `tools` list).
- `export_chart { tool, path }` — one tab's chart as PNG (app-only).
- `export_audio { path, start?, end?, format?, depth?, channels?, channel?, applyFilter?,
  filter? }` — write the analysis window of the source to a **lossless audio file**
  (WAV / FLAC / AIFF). Works **headless and bridged**; `path` is absolute and parent
  folders are created. `start`/`end` default to the current window; `format` defaults
  `wav`; `depth` defaults `f32` (FLAC/AIFF take `i16`/`i24`); `channels` is
  `all`/`mono`/`single` (+ `channel` for `single`). **This is how you export denoised
  audio:** build the filter graph, `set_filter_graph`, then call `export_audio` with
  `applyFilter: true` (an explicit `filter` `GraphSpec` wins; otherwise the active graph
  is used). The result reports `peak` and `clipping` — if it clipped, back off `gain` and
  re-export.

**Gotchas:** exports capture the current window (set it first); paths must be **absolute**;
missing parent folders are created for you; exports are always full-res — thin via
`run_analysis { maxPoints }` instead.

## Annotations

`create_annotation { time, title, body, tool?, range? }` hangs an annotation off the
timeline (or a tool). The `values` snapshot is captured from the open chart and **may be
stale** — if the values are wrong, create **without `tool`** (or delete + recreate);
`recomputeValues` does not fix it.

## Auditioning (app-only)

`preview { start?, end? }` plays the window (or range) through the core; loops by default;
accepts `speed` (0.25–4) and `loop`. To audition a candidate loop, `set_analysis_window` to
it and `preview`. `preview` **returns immediately** — there is no completion signal, so you
can't tell when one pass ended.

## Gotchas

- **Mutating tools** (`open_tool` / `close_tool` / `set_*` / `create_annotation`)
  read-modify-write shared state. Call them **sequentially**, not in parallel — updates race
  and the last writer wins.
- **Analysis has no absolute time.** Every result is relative to the **current** source: when
  a synth render or `open_audio_file` replaces the source, an instant that was 56 s is now the
  new source's 0 s. There is no cross-source timeline — don't compare a synth's 0 s against
  the old loop's 56 s.
- **`save_project` bridge vs headless.** `annotations`, `openTools` and `embedSource` are
  **headless-only**; in the app they error (the live project is saved as-is). Pass only
  `path`/`name` when bridging.
- **`server shut down`** → the bridge died (it does not auto-reconnect). Re-enable the
  `hey-listen` context server in the client. The port may be **ephemeral** (differs from the
  default `47100`); the bridge discovers it automatically.
- **Analyzer ids are case-sensitive.** Use exact ids from `list_analyzers` (`framerms` →
  "unknown analyzer").
- **`set_shared_params` is a patch:** a key you omit keeps its current value, and an
explicit `null` clears `channel` (Downmix) or `resampleTo`.

## What still needs the app

Visual work only: rendered tabs, Workbench **layout** (`open_tool.position` — the tab
itself is recorded headless, the grid is not), editor-layout graph editing
(`get_graph`/`set_synth_graph`), live preview/capture, annotations (`create_annotation`
& co.), chart-image export, and live two-window comparison. Everything else is scriptable
without a window.

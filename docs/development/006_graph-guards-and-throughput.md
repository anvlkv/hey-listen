# Graph guards, throughput, and agent-surface fixes (M45)

A soundtrack agent's report (`agent-reports/001_music.md`) surfaced a cluster of related
problems: a DOT round-trip bug, silent graphs from unwired control inputs, slow renders in
a debug build, and help/skill text that contradicted the engine. This milestone fixes the
engine first, then makes the agent-facing surfaces describe the fixed behaviour.

One rule drives it: **a graph that cannot make sound should fail at compile time (or be
given a sensible default), not render silence.** And **a graph that only needs one tool's
result should not recompute its signal conditioning per tool.**

## Scope

Independently deliverable sub-milestones. The DOT fix (M45.C.1) lands first because
M45.D and M45.E describe its behaviour; the rest may proceed in parallel where their write
sets are disjoint.

| Part | What |
| --- | --- |
| M45.A | Compile-time graph input guards + reachability warnings |
| M45.B | Analysis throughput: build profile, condition-once, parallel units |
| M45.C | Confirmed bugs: DOT port round-trip, `synth` source header |
| M45.D | MCP + CLI help text |
| M45.E | The `audio-analysis` skill |

## Status

Delivered: **M45.A**, **M45.C**, **M45.D**, **M45.E**, and M45.B parts **B.1** (dev-profile
`fundsp` opt-level), **B.3 files** (CLI `analyze --jobs N`) and **B.3 channels** (the
`channels:[…]` sweep runs on a bounded thread pool, numerically identical to a per-channel
run). Deferred: B.2, the `--windows`/multi-tool halves of B.3, and B.4 — see *Deferred*.

`InputRule` lives on `NodeDef` (serialized into `nodeCatalog.json`); `enforce_inputs` runs
inside `compile::build_with_ids`, so every caller (render, CLI, `set_filter_graph`, project
open) gets the hard error while `SynthSession::sync` keeps the previous net on `Err`.

## M45.A — Graph input guards

### Model

Add one parallel table to `NodeDef` (one place; everything else derives):

```rust
pub enum InputRule {
    Optional,        // 0 is meaningful (Q, trigger, time, morph)
    Required,        // unwired = silence/NaN -> GraphError
    Defaulted(f32),  // unwired -> compiler inserts a `dc` node
}
```

`def!` defaults `input_rules` to `&[]` (all Optional), so the existing entries do not
change. Curated kinds opt in with a `controls!` wrapper.

Curate:

- **Required**: `audio` on every control-input node, `cut` on every `*_cv` filter, the `B`
  operand of `multiply` / `divide` (0 and NaN respectively).
- **Defaulted**: `Q` → `1`, `bell_cv`/`lowshelf_cv`/`highshelf_cv` `gain` → `1`.
- Leave `morph`, `time`, `trigger` Optional.

`cut` stays `Required` rather than defaulted: there is no truthful default cutoff, and an
explicit wire teaches the author. (If a default is ever preferred, it is a one-line change
to `Defaulted(1_000.0)`.)

### Check

The hook already exists: `build_with_ids` step 3 builds `occupied: HashSet<(NodeId, usize)>`
while connecting edges (`audio/graph/compile.rs`). Extract that edge walk into a shared
`plan_connections()` that both the compiler and a new validator use, so the two cannot
disagree (no copied block).

`compile.rs` is at the 400-line budget; put the new code in `audio/graph/validate.rs`:

- `validate(spec, global_inputs) -> Result<(), GraphError>` — no `Net` allocation; checks
  anchors, port indices, input conflicts, required ports, and reachability.
- `GraphError::UnconnectedInput { node, port, hint }` with an actionable message
  (`"…wire a control signal into 'cut'; an unwired cutoff is 0 Hz and silences the filter"`).

### Policy

- **Hard** (validate before use): `cli/src/batch/inputs.rs::read_synth_graph` /
  `read_filter_graph`, `render_pcm`, `commands/graph.rs::set_filter_graph`, project open.
- **Lenient** (warn, keep the previous net): `SynthSession::sync` — the GUI recompiles on
  every edit, so a mid-drag error is hostile.
- **Reachability warnings**: a node whose output never reaches an `output` node, and an
  `output` node with no incoming edge (currently a silently silent channel). Reverse walk
  from `output` nodes; surface in `get_graph`/editor, not a hard error.

### Compatibility

Saved `.heyl` graphs that relied on unwired inputs will start failing validation on
open/render. Decide per call site: error on `render_synth`/CLI, warn on `open_project`;
state the change in the release note.

### Validation

`cargo test -p hey-listen graph` (one case per required port, a fully-wired graph still
builds, the previously-silent graph now errors) plus `cargo check`.

## M45.B — Analysis throughput

The engine re-conditions the window per tool and runs every unit serially. None of the
MCP-side work has a timeout, so the observed timeouts are client-side per tool call —
reduce per-call work and overlap independent work.

### B.1 — Build profile (biggest, lowest risk)

`render_frames` is a serial per-sample `net.tick`, and `fundsp` is unoptimized in the dev
profile (only `oxiaudio-*`/`oxifft` are). Add `[profile.dev.package.fundsp] opt-level = 3`
in `src-tauri/Cargo.toml`; stage/run the **release** CLI for agent batch runs
(`scripts/prepareSidecar.mjs` already does when `TAURI_ENV_DEBUG=false`). This alone
addresses the "75 s render takes minutes".

### B.2 — Condition once per window

`run_analysis` re-slices and re-conditions (mixdown → filter → resample) for every tool.
Add `audio/analysis/batch.rs` (new module; `mod.rs` is at budget):

- slice + condition once per `(window, params.channel, params.resample_to, filter)`;
- run each tool with `tools::run` over the shared mono buffer;
- preserve input order; keep the `spatial` tool special-cased (it reads stereo before
  mixdown).

### B.3 — Parallel independent units

For each of these, collect in input order, share one `Cancel`, and bound the pool by
`available_parallelism` (memory: each tool allocates its own STFT):

- `channels: […]` sweep (currently a serial loop in `mcp/dispatch/channels.rs`);
- `--windows` entries (compute concurrently, write cache/settings serially);
- files in the CLI `analyze` (one `HeadlessSession` per worker);
- tools within one batch (B.2).

Add `--jobs N` to the CLI (`analyze` files and windows); default bounded, `1` for strict
determinism.

### B.4 — Optional: share the STFT

The spectral tools each build their own STFT. One magnitudes buffer can feed centroid,
flux, rolloff, flatness, bandwidth, entropy, crest, tonality and contrast. Larger refactor;
verify against saved snapshots before landing.

### Do not

Chunk a single global analyzer (`loudnessIntegrated`, `tempo`, whole-window stats and
gating are window-global; splitting changes normalization and breaks compare/saved
snapshots). Chunk only tools with a documented local guarantee.

### Validation

`cargo check`; a manual timing note before/after for a multi-tool window; `cargo test` for
any analyzer result that changes.

## M45.C — Confirmed bugs

### C.1 — DOT emitter drops port quoting

`dot/emit.rs::endpoint()` writes `node:cut` unquoted; the parser reads compass `c` and
leaves `ut`, so `lp:out -> lp2:cut` becomes node `ut`. Breaks `GraphSpec → DOT → GraphSpec`
for any port beginning with a compass letter — `cut` (all `*_cv`), `center`
(`resonator_cv`), `coef` (`schroeder_cv`).

- Quote port names in `endpoint()`.
- Add a round-trip test that wires a **non-zero** port (`to_port: 1` / `from_port: 1`) for
  `lowpass_cv`, `resonator_cv` and `schroeder_cv`; the current tests only touch port 0.
- Correct the `get_graph` description ("`GraphSpec → DOT → GraphSpec` is identity") in the
  same change.

### C.2 — `synth` discards the rendered-source summary

`cli/src/batch/synth.rs` computes the source summary from `render_synth` but emits it only
when no tool was requested. Emit a `{ file, source: summary }` line before the tool
envelopes (or attach `source` to each), so rate/channels/duration are visible while
analyzing.

### Validation

`cargo test -p hey-listen graph`; `cargo test -p hey-listen-cli` for the `synth` output.

## M45.D — MCP + CLI help text

The schemas (`src-tauri/src/mcp/tools/*.rs`) and the clap help (`cli/src/batch/clap_args/`)
must state the fixed behaviour:

- `run_analysis` — default `channel` is the **downmix** (`null`), not 0; `channels:[…]`
  sweeps; long windows are costly, start with `summaryOnly`.
- `render_synth` — renders `seconds` (default 5) and **replaces the source**; returns the
  source summary; use short renders to level-check.
- `get_node` / `list_nodes` — edge ports that begin with a compass letter must be quoted
  (`a -> lp:"cut"`).
- `get_graph` — the identity claim, corrected with C.1.
- CLI `analyze` — default channel is the downmix; `--windows` runs sequentially until
  B.3; `--jobs` once it exists.
- CLI `synth` — with tools it prints the source summary first; render cost.
- CLI `nodes` — the printed skeleton is node-only; quote compass-initial edge ports.
- Node `hint` strings (`filters_cv.rs`, `filters.rs`, `control.rs`, `generators.rs`) — carry
  the `cut` wiring, `sine_lfo` range, `convolve` wet/quiet and `pluck` decay notes. The
  `hint` is the one place; both `nodes KIND` and MCP `get_node` read it.

### Validation

`cargo check`; any schema-shape test suite; `npm run typecheck` if a binding changes.

## M45.E — The `audio-analysis` skill

The skill is the router in `SKILL.md`; content stays in the file that owns the topic
(`graphs.md`, `cli.md`) per the `create-skill` guidance — do not duplicate `AGENTS.md`.

- `SKILL.md` Gotcha — correct the channel default to **downmix** (`null`).
- `graphs.md` Gotchas — quote compass-initial ports; `*_cv` cutoff must be wired; `sine_lfo`
  is `±amp + offset` (scale with `multiply` + `add` a `dc`); `convolve` is fully wet,
  noise-based and energy-normalised (prefer `reverb_stereo` for tails); `pluck` decay ≤ ~4
  (self-oscillates higher).
- `graphs.md` Sound design — the stereo check (two `levels` runs at `channel=0/1`; a peak
  difference proves real stereo) and "keep peaks ≥3 dB below 0; limiter is a safety net".
- `graphs.md` Workflow / `cli.md` — short renders for level checks; debug builds render
  `fundsp` slowly; `synth` now prints the source summary; `levels` analyses the downmix
  unless `channel` is set; `--windows` is sequential.

### Validation

`npm run check:landing` and `npm run build:landing` (the skill publishes beside the manual).

## Delivery order

1. M45.C.1 (DOT) — unblocks D and E.
2. M45.A (guards) — independent of C.1.
3. M45.C.2 (`synth` header).
4. M45.B.1 (build profile), then B.2, then B.3, then B.4.
5. M45.D, then M45.E — written against the delivered behaviour.

## Deferred

B.2 (condition-once) and the `--windows`/multi-tool halves of B.3 share one blocker: the
assembly lives in `session::run_analysis_one`, which mutates `&mut HeadlessSession`
(`effective_params`/`effective_options`, `self.window`, and the result cache). The channels
sweep was tractable because it resolves those once, slices once (`analysis::batch::slice_window`)
and fans out `run_region_with` over read-only data; the general case also needs the envelope
builder (now `dispatch::envelope::analysis_envelope`) plus a **conditioned-buffer cache** keyed
on `(source revision, start/end, channel, resample_to, filter)` — `AudioState.revision` already
bumps on source *and* filter change, so it is a safe stand-in. Compute on threads, collect in
input order, store on one thread (the cache is `&mut self`).

B.4 (one shared STFT feeding the spectral tools) is the largest refactor and must be
bit-identical to saved snapshots; verify against them before landing.

Follow-up found during delivery: the **app-side** `get_graph` (TypeScript,
`src/state/mcp/dispatch.ts`) still returns only `{graph, layout, dot}` — it does not yet
surface the `warnings` array the headless path computes. The graph editor should show them.

## Out of scope

- Graph editor UI changes for the new warnings beyond surfacing the compile result.
- Any change to analyzer numerics (B.4 must be bit-identical or explicitly justified).
- Localisation of the new help text (M44 owns the catalogue).

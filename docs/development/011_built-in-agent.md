# Built-in agent (Rig) + reworked MCP surface (M49)

An agent that lives *inside* Hey Listen, built on [Rig](https://rig.rs) (`rig = "0.44.0"`,
Rust **1.95+**). Today an agent reaches the engine only over MCP — a stdio client in
another process driving the bridge or the headless server. This milestone puts the loop in
the app itself, so the agent gets the one thing no external client can: **the app's own
state and audio**, with no serialization, no stdio, and no re-decoding.

Three changes land together, because they are one surface:

1. **The MCP tool surface is reworked** — fewer, more composable tools, one list one place.
2. **A Rig agent loop** runs in the Rust core, wrapping that same surface, with a
   **relevance filter** and **audio passthrough** that only an in-process agent can have.
3. **A 3-state switch** — **Off / MCP / Agent** — replaces the MCP button.

## The invariant: visibility is code-controlled, never agent-visible

Whether the user watches the agent work is a property of the **execution backend**, fixed
by the switch when the run is constructed. It is never a tool, a parameter, or a line of
the preamble. The model has exactly zero surface that changes it, and the tool schemas must
never emit a `follow`/`visibility` field — that is the regression to guard against.

The two on-states each carry a *Follow* setting:

- **Follow on** — every chart, window and action is reflected live in the UI.
- **Follow off** — the user only gets the final result.

The follow-off *meaning* differs by mode, and that asymmetry is the product:

| Mode | Follow off backend | Why |
| --- | --- | --- |
| **MCP** | detached `HeadlessSession` — never touches the loaded project | an *external* client is driving its own loop and reading every tool result; "off" = "run it over there, don't touch my project" |
| **Agent** | **silent-live** — the live stores/commands, view side-effects gated | the user asked it, in the window, to do something *to their project*; "off" = "just do it, don't make me watch" |

So the deliverable is **three backends**, not two:

| Backend | Follow | Dispatch | New? |
| --- | --- | --- | --- |
| live-visible | on | forward → focused window frontend (`mcp:request` → stores/commands) | existing |
| detached | (MCP off) | per-connection `HeadlessSession` | existing |
| silent-live | (Agent off) | live stores/commands, view-following side-effects gated | **new** |

The silent-live path is mostly latent: `run_analysis { display: false }` already computes
without opening a tab, headless `open_tool` already records a tab without a webview, and
headless `save_project` already writes annotations + open tools. Silent-live is the
frontend dispatch path with a **view-following gate**: `open_tool` / `run_analysis` /
`create_annotation` / `set_selected_annotation` / `set_view` / `open_project_window` skip
their *focus-and-reveal* side effects, not their *state* side effects.

## Shape

```text
  hey-listen (GUI)
  ┌───────────────────────────────────────────────────────────────┐
  │  Surface switch:  Off · MCP · Agent          (replaces the popover) │
  │  ─ agent mode adds the Chat + Sessions sidebars ─                 │
  │                                                               │
  │  ┌───────────────────┐   ┌──────────────────────────────────┐ │
  │  │ MCP server         │   │ Agent loop (Rig)                 │ │
  │  │  loopback + bridge │   │  one global session, tokio task  │ │
  │  │  + headless CLI    │   │  provider/model from settings    │ │
  │  └─────────┬─────────┘   └───────────────┬──────────────────┘ │
  │            │  one dispatch entry          │                    │
  │            ▼                             ▼                    │
  │   ┌────────────────────────────────────────────────────────┐  │
  │   │  dispatch(tool, args, backend, target)                 │  │
  │   │    live-visible  → mcp:request → window stores/commands│  │
  │   │    detached      → HeadlessSession (engine, no window) │  │
  │   │    silent-live   → stores/commands, views gated        │  │
  │   └────────────────────────────────────────────────────────┘  │
  └───────────────────────────────────────────────────────────────┘
```

The **MCP server** keeps its three processes (GUI loopback, `heylisten-mcp` bridge,
`hey-listen-cli --mcp` headless) exactly as M46 left them; only the tool *catalog* it serves
is reworked. The **agent** reuses the same dispatch entry, so its tools are byte-identical
to MCP's in every backend — the only difference the agent adds is *which* tools it offers
and *what context* it assembles.

## Global sessions, "this" project

The agent is **app-global, not per-project** — one loop and one conversation, so it can
compare across windows the way `compare_analysis` already does. It must still know which
project is *"this"*: that is the **focused window**, surfaced in context the same way the
MCP `target` model already works (`list_projects` + an optional `target` on every tool,
defaulting to focused). Nothing new to invent — the agent inherits the multi-project MCP
surface and addresses "this" as the focused label, or any other label by name.

A **session** is a Rig *conversation*: a durable `ConversationMemory` backend keyed by a
session id, attached with `.memory(backend)` + `.conversation(id)`. The **Sessions sidebar**
lists these ids (open a past run, fork a new one); the **Chat sidebar** is the live
streaming turn view. Both appear only when *Agent* mode is on.

## Secrets & configuration

- **API keys live in Stronghold** (`tauri-plugin-stronghold`), not the store and not the
  project file. The plugin is initialised with `Builder::with_argon2(&salt_path)`. The
  Rust core owns the agent vault (`AgentSecrets`, `agent-vault.hold`) and the frontend
  writes/checks keys through IPC commands, so a saved key is never returned to the
  webview. Add the `[profile.dev.package.scrypt] opt-level = 3` recommendation from its
  docs.
- **Configuration lives in the store plugin** (`tauri-plugin-store`, already used for MCP
  settings): `provider`, `model`, modality flags, follow state, and the **workspace**
  directory — everything that is *not* a secret. Stronghold holds keys; the store holds
  everything else. The workspace is the agent's filesystem sandbox: every path argument
  (and nested graph `scriptFile` / `export` `path`) must resolve inside it; with no
  workspace configured, path tools refuse.
- **Models are fetched from the provider** where the client supports it (`list_models()` /
  `verify()` on OpenAI/Anthropic/Gemini). OpenAI-compatible vendors (qwen, fish, higgs)
  may have no listing endpoint, so the picker falls back to a **manually-entered model id**
  — the configured model is never a hardcoded list.

## Superoptimized surface: one list, one place

The rework is a cleanup, not a second surface. Today a tool's name + schema live in
`src-tauri/src/mcp/tools/` (static catalog) while its implementation lives in *two* places:
the frontend (`src/state/mcp/`, the bridged path) and the core
(`src-tauri/src/mcp/dispatch/`, the headless path). Both must stay in sync by hand.

- **Collapse the granular `set_*` tools into the composable overrides they already
  support.** `run_analysis` already accepts `window` / `params` / `options` inline; the
  separate `set_analysis_window` / `set_shared_params` / `set_tool_options` exist only for
  stateful follow-the-window work. They stay (stateful clients need them), but the catalog
  presents the *composable* form as the primary path and the `set_*` tools as the
  "keep this window state" verbs.
- **Tighten every schema** to the agent-facing guidance already written in the skill:
  `summaryOnly`/`includeData`/`maxPoints`/`axis` envelopes, `min`/`max`/`step`/`unit` from
  the analyzer catalogue, and the `oneOf` vs `required` discipline. A tool's schema is
  generated from the same Rust table that feeds the editor palette (`list_nodes`), never
  restated.
- **One dispatch entry.** `dispatch(tool, args, backend, target)` is the single `match`
  every backend routes through; the frontend handlers and the headless impl become two arms
  of one table, keyed by the same tool ids.

The **relevance filter** is where the agent benefits *profoundly* from being in-process:

- **State-gated tools (deterministic).** The agent is offered only what is valid for the
  live project — no analysis tools before a source is open, no capture tools in the
  silent-live/detached backends, app-only tools only in the live-visible backend. This is
  the existing "requires the app" distinction, promoted from a runtime error to a *filter*:
  the ineligible tools are simply **not added to the builder**. (Rig's `retrieved_tools`
  embedding selection is reserved for when the surface grows large enough to need it.)
- **Live-state context (a hook, not RAG).** Rig's `dynamic_context(n, index)` is RAG — a
  vector search — so it is *not* the mechanism here. Instead, `.context(text)` sets the
  static snapshot at build, and an `on_completion_call` hook returns
  `CompletionCallAction::patch(RequestPatch{ context, .. })` to refresh it each turn (the
  agent mutates state mid-run, so it must be refreshed). The snapshot is compact: source
  name/shape/duration, window, params, active graphs, open tabs, recent results, and the
  focused ("this") project label.
- **Audio passthrough** (below) — the capability an external client cannot match.

## The agent loop

```rust
use rig::prelude::*;

// model from settings: a native client, or an OpenAI-compatible `OpenAIConfig` endpoint.
// The backend (live-visible / detached / silent-live) and the "this" project are resolved
// once, at run construction, from the switch state and the focused window.
let agent = AgentBuilder::new(model)
    .preamble(PREAMBLE)
    .context(live_state_snapshot())   // static at build…
    .tools(state_gated_tools())        // …the deterministic relevance filter
    .memory(session_memory())          // global sessions
    .add_hook(LiveStateHook)           // …refreshed per turn via RequestPatch.context
    .build();

let run = agent
    .prompt(question)
    .conversation(session_id)          // the selected session
    .stream();                         // MultiTurnStreamItem → the Chat sidebar
```

- **Tools are shims over the dispatch entry**, not a new implementation. Each is a
  `#[rig_tool]` fn (or a `DynamicTool`) that calls `dispatch(tool, args, backend, target)`
  with the backend and target closed over at run construction. The model sees the same
  names and schemas as MCP, in every backend — visibility is invisible to it. Rig's `rmcp`
  (MCP *client*) is rejected: the dispatch is already a direct function, so shims are
  simpler than standing up an in-process MCP server just to re-consume it.
- **Streaming** turns surface in the Chat sidebar via `agent.prompt(..).stream()`; tool
  calls, results and the final answer are rendered as they happen (`MultiTurnStreamItem`).
- **Provider / model** are reached through Rig's clients (OpenAI, Anthropic, Gemini,
  Ollama, …) or an OpenAI-compatible `OpenAIConfig` endpoint for qwen / fish / higgs and
  self-hosted gateways. Keys are in Stronghold; config in the store.

## Audio passthrough

The one thing an in-process agent can do that MCP cannot: hand the model **the actual
audio**. Audio-capable models (qwen-omni, Gemini audio, Higgs, Fish Audio) reason over the
source itself rather than only its numeric summaries.

- **Audio in — `listen`.** A `listen { start?, end?, channels?, format? }` tool encodes the
  window (or region) and returns it as an **audio content block**
  (`ToolOutput::content(vec![ToolResultContent::audio(..)])`, the `audio` feature). The
  model *hears* the source and answers about it. Gated: offered only when the configured
  model declares audio input.
- **Audio out — adopt.** For generation models (`client.audio_generation(model)`), an
  agent-produced clip can be adopted as the source (the way `render_synth` adopts a render),
  so "make me a test tone / voice line" becomes "make me a source." Forward-looking; the
  primary scope is audio in.

Both directions reuse the existing decode / encode path (`export_audio`, `render_synth`)
rather than a parallel one.

## Scope

| Part | What |
| --- | --- |
| M49.A | Rework the tool catalog — one list, one place; tighten schemas from the Rust tables |
| M49.B | Three-backend dispatch — `dispatch(tool, args, backend, target)`; the silent-live view gate |
| M49.C | Rig + Stronghold + `AgentConfig` — dependency, provider/model (fetched) + keys, modality flags |
| M49.D | The agent loop — tool shims, the state hook, state-gated tools, global sessions, streaming |
| M49.E | Audio passthrough — `listen` (audio in); generation-adoption (audio out, secondary) |
| M49.F | UI — the 3-state switch, Chat + Sessions sidebars, follow wiring |
| M49.G | Docs — agent reference, `audio-analysis` skill `mcp.md`, manual chapter, localisation |

## M49.A — Rework the tool catalog

- The static catalog (`src-tauri/src/mcp/tools/`) and the two implementations
  (`src/state/mcp/`, `src-tauri/src/mcp/dispatch/`) are reconciled behind one dispatch
  entry; `tools::list()` shapes `tools/list` and the agent's tool set from the same table.
- `set_*` tools are documented as the stateful verbs; the composable `run_analysis`
  overrides are the primary path. No tool is removed (the M21 hardening tests pin the
  surface); schemas are tightened, not dropped.
- Counts stay prose-free: "every analyzer in `AnalyzerId`", never a numeral.
- See `docs/development/agent-reports/002_bird_vocalization_analysis.md` for reference.

**Delivered.** `McpTool` (`src-tauri/src/mcp/tools/id.rs`, via `id_enum!` + `wire_id!`)
is the one id list: catalog entries, the exhaustive headless dispatch match, and the
 generated `src/bindings/McpTool.ts` union all key off it, and `src/state/mcp/handlers.ts`
 is a `Record<McpTool, Handler>` the compiler checks for completeness. Schemas draw the
 analyzer/tool/export/storage enums, `previewRecords` bounds and the shared-params object
 from the Rust tables (`AnalyzerId`, `ToolId`, `SourceStorage`, `ExportFormat`,
 `AnalysisParamDef`, `MAX_PREVIEW_RECORDS`), and a test guards that no schema exposes
 `follow` or `visibility`.

## M49.B — Three-backend dispatch

- A single `dispatch(tool, args, backend, target)` entry in `src-tauri/src/mcp/`; `backend`
  is a new `strum` + `serde` + `ts_rs::TS` enum (`Backend { LiveVisible, Detached,
  SilentLive }`) with a round-trip test — never a parallel `String`.
- `silent-live` threads a view-following gate through the frontend handlers: the mutating
  tools keep their state side effects and skip focus-and-reveal. `run_analysis` already has
  `display: false`; the gate generalizes it.

**Delivered.** `Backend` (`src-tauri/src/mcp/backend.rs`, via `id_enum!` + `wire_id!`,
`kebab-case`) and `route::dispatch(host, tool, args, backend, target)`
(`src-tauri/src/mcp/route.rs`) are the single entry: `live-visible` and `silent-live`
forward to the target window (the `mcp:request` payload carries the backend) and
`detached` runs the connection's `HeadlessSession`. Both the loopback server and the
headless `--mcp` server route through it, and `src/bindings/Backend.ts` is generated.
On the frontend `src/state/mcp/context.ts` decides the gate (`followsView`): silently, tabs
open inactive without raising a popout, `run_analysis` forces `display: false`,
`run_analysis_graph` skips opening visualizer tabs, `set_view` leaves the viewport alone,
and `open_project_window` passes `focus: false` so the core neither focuses a new window
nor raises a reused one. `create_annotation` and `set_selected_annotation` already had no
reveal side effects.

## M49.C — Rig + Stronghold + `AgentConfig`

- `rig = "0.44.0"` with the `audio` feature; `tokio` (or Tauri's runtime) to drive the
  loop. Note the toolchain: Rig 0.44 needs Rust 1.95+, Stronghold needs 1.94+.
- `tauri-plugin-stronghold` (`with_argon2`) for keys; `tauri-plugin-store` for the
  non-secret `AgentConfig` (`provider`, `model`, `audio_input`/`audio_output` flags, follow).
  The `audio_*` flags are derived from the model, not hand-set.
- The model picker is fed by `list_models()` / `verify()` where available, with a
  manually-entered model id as the fallback for OpenAI-compatible vendors.
- `src/bindings/AgentConfig.ts` regenerated via `cargo test`.

**Delivered.** The foundation lives in `src-tauri/src/agent/`:
`AgentProvider` (`provider.rs`, `id_enum!` + `wire_id!`, wire ids
`openai`/`anthropic`/`gemini`/`ollama`/`openai-compatible`), `AgentConfig` (`config.rs`,
persisted as `agent-settings.json`, with an optional `base_url` for OpenAI-compatible
endpoints and `audio_input`/`audio_output` recomputed from the model on every read and
write), Rig-backed model discovery (`models.rs`, `AgentModels { models, manual }`, manual
for `openai-compatible`), and `AgentSecrets` (`secrets.rs`, a Rust-owned Stronghold vault
at `agent-vault.hold` with an Argon2-derived key from `agent-salt.txt`). Capabilities come
from Rig's built-in catalog (`input.audio`) plus a model-id fallback for unlisted audio
models (`omni`/`audio`/`tts`/…), so the flags are never hand-set. The frontend talks to
`get_agent_config`, `set_agent_config`, `list_agent_models`, `agent_has_key`,
`set_agent_key`, `clear_agent_key`; keys are write-only over IPC and never leave the
vault. `src/bindings/AgentConfig.ts` (plus `AgentProvider`, `AgentModel`, `AgentModels`)
is generated by `cargo test`.

## M49.D — The agent loop

- `src-tauri/src/agent/` — `run.rs` (loop), `tools.rs` (shims), `context.rs` (the live-state
  snapshot + `LiveStateHook`), `memory.rs` (durable `ConversationMemory`). One global loop,
  a tokio task started/stopped with the switch.
- Each run: resolve `backend` + "this" project at construction; build the agent with the
  state-gated tools; `.context(..)` static + the hook for per-turn refresh; stream into the
  Chat sidebar; route each tool call through `dispatch(.., backend, target)`.

**Delivered.** The loop lives in `src-tauri/src/agent/`: `run.rs` (`build_agent`,
`drive_stream`, and the one-active-run `AgentController`), `host.rs` (`ToolDispatch`, the
seam between the shims and `route::dispatch`), `tools.rs` (`ToolGate` + dynamic-tool shims
over the MCP catalog), `context.rs` (compact live-state snapshot + `LiveStateHook` via
`RequestPatch.extra_context`), `memory.rs` (`FileMemory`, a durable `ConversationMemory`
plus session metadata under `agent-sessions/`), `usage.rs` (`AgentUsage` persisted per
session), `events.rs` (`agent:event` feed), `prompt.rs` (compact preamble: app scope,
cheapest-first workflow, analysis-graph/Rhai contract, workspace rule, token discipline —
never mentioning the run backend), `sandbox.rs` (workspace containment for every path
argument, including paths nested in analysis-graph node params, with symlink-escape checks
and a refusal for path-bearing installed graphs), `skills.rs` (the agent-only `read_skill`
tool: the bundled `audio-analysis` / `rhai` docs are fetched on demand instead of loaded
into context), and `model.rs` (Rig client/model builder, reusing one per-provider client
helper with `models.rs`; the E2E-only scripted mocks live in the feature-gated
`model_mock.rs`). Tools are state-gated at build:
no analysis/export tools before a source exists, playback/capture/editor-layout tools only
in `live-visible`, and theme chrome excluded. Each run fixes its backend from
`AgentConfig.follow`, resolves the focused "this" project, folds the compact state in
before every model call, and streams text/reasoning/tool/usage events, ending with `Done`
(or `Error`). Commands `agent_new_session` / `agent_list_sessions` /
`agent_delete_session` / `agent_send` / `agent_cancel` back the M49.F UI. Offline tests in
`agent/loop_tests.rs` use Rig's `MockCompletionModel` / `MockStreamEvent` to pin the
preamble, live-state context, state-gated tools, target/backend routing, sandbox refusal,
streaming events, durable memory and usage; the other agent modules keep their unit tests
and the TS bindings are regenerated by `cargo test`.

## M49.E — Audio passthrough

- `listen` encodes the window to a compact format and returns an audio content block;
  gated on `audio_input`.
- Audio-out adoption (secondary): an `audio_generation` model's clip becomes the source.

## M49.F — UI

- Replace `src/components/McpPopover.tsx` with a **3-state switch** (Off / MCP / Agent) and
  the follow toggle folded into the on-states; the MCP port/config stays where it is.
- **Chat sidebar** (`src/components/AgentPanel.tsx`) — the streaming turn/tool view, and a
  **Sessions sidebar** — the global conversation list. Both render only in *Agent* mode.
- `src/state/agent.ts` — the store (sessions, follow, streaming); `src/state/mcpSettings.ts`
  carries the switch state.

**Delivered.** `SurfacePopover.tsx` replaces `McpPopover.tsx`: a segmented Off / MCP /
Agent switch whose panes are `surface/McpPanel.tsx` (the old MCP controls, including
follow) and `surface/AgentSettingsPanel.tsx` (provider, fetched or manual model,
endpoint, write-only Stronghold key, workspace picker, follow, derived audio
capabilities). `state/mcpSettings.ts` persists the surface mode in localStorage, keeps
the MCP server enabled exactly in MCP mode, and opens the agent rails on Agent; the
follow bit stays in each mode's own settings. Agent mode adds **Chat** and **Sessions**
tabs to the activity bar; `agent/ChatPanel.tsx` renders the streaming transcript,
tool rows, usage summary and composer (send / stop / new chat), and
`agent/SessionsPanel.tsx` lists the global sessions with select / delete. `state/agent/`
splits config (`config.ts`) from sessions + event feed (`sessions.ts`), `lib/agentChat.ts`
is the pure transcript reducer shared by live `agent:event`s and reopened sessions, and
`agent_session_messages` (backed by `agent/transcript.rs`) projects Rig messages into
display-ready `AgentTranscriptItem`s. Non-English catalogues carry the English copy for
the new chrome until localisation; unit tests pin the reducer and transcript projection,
and `tests/e2e/specs/l-mcp-ui.spec.ts` covers the three-state switch plus Agent rails.
The `e2e` Cargo feature also enables Rig's `test-utils` feature and two e2e-only sentinel
models (`e2e-mock`, `e2e-mock-error`) in the feature-gated `agent/model_mock.rs`;
`tests/e2e/specs/v-agent.spec.ts`
drives the real Chat/Sessions UI and agent loop over them without a key or network. A
capture-only alias (`deepseek-r1:8b`) serves the same script so screenshots show a plausible
local model; the scene answers a real question about the example loop (peaks ~2022 Hz around
59.2 s, dark near 63.9 s) with the live `spectralCentroid` chart and a clean workspace.

The UI follow-up keeps the transcript borderless with left/right message alignment and
collapsed reasoning/tool rows, shows context remaining and compact counts, moves history
behind a back button (history rows name the focused project), adds the composer's model
and thinking-effort pickers, and constrains the activity bar's minimum height. A
`run_analysis` result with `includeData` renders through the **existing** analyzer charts
via `VisualizerBody` rather than a bespoke plot: `parseAnalyzerChart` maps the result's
tool id to its `VisualizerKind` (adapting loudness/masking to the series/spectrum guards)
and the chart components take a `thumbnail` prop that hides axes, legends, readouts and
zoom chrome while keeping the plot. `agent/thinking.rs` owns the effort vocabulary and
per-model options (`AgentConfig.thinking`), and `AgentUsage.contextTokens` carries the
latest context load for the remaining-token readout.

Decimated tool responses now default to **POI** (point of interest) selection via
`maxPointsMode` (`poi` default, `uniform` for legacy even spacing): the shared shaper
(`shape/poi.rs`) keeps endpoints, each column's global minimum and maximum, local peaks
and valleys ranked by normalised prominence, abrupt transitions, and both the richest and
the dullest frames of a matrix/spectrogram (frame richness and level), then spends the
rest of the budget on the largest gaps for axis coverage. Nested grids
(contribution/candidate/rate matrices) reuse the parent's kept frames; a non-uniform
spectrogram cut gains a `times` array so its frames stay locatable. The same strategy
threads through `run_analysis`, `run_analysis_graph`, `compare_analysis`, graph analyzer
nodes, the headless dispatcher and the live MCP bridge (`maxPointsMode` on the typed
`AnalysisRequest` / graph / compare requests).

The **stop button** aborts the whole run, not just the stream: `cancelAgentRun` sends
`agent_cancel` (the loop's cancel token) and aborts the in-flight frontend tool call via
`state/mcp/cancel.ts`, which makes the MCP bridge answer `cancelled` immediately so the
loop ends without waiting for compute. Analysis, comparison and analysis-graph runs carry a
`requestId` and issue `cancel_analysis` on abort, so the core computation stops too. While a
run is in flight the composer stays editable and **Send queues** the message (the user entry
is appended right away); `sessions.ts` drains the FIFO queue after the terminal `done`/
`error` (the controller releases before the terminal event is emitted). Stopping does not
discard queued messages — they are sent once the cancelled run ends.

**Co-op mode** (MCP delegation) adds a dedicated loopback endpoint beside the main MCP
server (`mcp::coop`, default port `47101`, persisted toggle + port in `mcp-settings.json`).
It serves exactly one tool, `delegate_task { task, project?, workingDirectory? }`: `project`
accepts a window label or display name (default focused), and `workingDirectory` is the
per-run sandbox root (default the configured workspace). A call creates a fresh global
session, runs the same built-in agent loop with a per-run `RunOptions` override and waits
for its outcome; the external client gets a compact response (`sessionId`, `status`
(`done` | `cancelled`), a final `output` truncated at 6000 characters with `truncated`, the
`usage` counters, and the resolved project/working directory) instead of the whole thread.
Observability is preserved: the run streams the usual `agent:event`s (now tagged with
`origin: "coop"`), and the frontend loads and selects the new session on `started` so the
delegated work is live in Chat and persisted in History; Stop cancels it like any other run.
The bridge attaches with `heylisten-mcp --coop`, which reads the co-op advertisement keys
in the same store file.

**Review follow-ups.** The one-active-run `AgentController` now hands out a unique run id
from `begin` and only `finish(run_id)` releases that exact run, so an earlier run's cleanup
cannot clear a replacement for the same session. Deleting a session cancels its active
run first, and `FileMemory`'s mutation paths (`append`, `add_usage`, `set_project`) never
recreate a missing session file, so a late write from an in-flight turn cannot resurrect
it. The co-op response resolves and reports the actual project (explicit, or the focused
window) and working directory (per-call override, or the configured workspace) rather than
echoing the raw optional arguments. The built-in agent reads the bundled `audio-analysis`
and `rhai` skills through `read_skill`, so its preamble no longer claims to carry them
implicitly. The E2E scripted models moved out of `model.rs` into `agent/model_mock.rs`,
compiled only with the `e2e` feature.

## M49.G — Docs ✅

- Agent reference (`docs/manual/…`/README) and the `audio-analysis` skill's `mcp.md` gain a
  "built-in agent" section; manual chapter `016_agent.md` covers the switch + sidebars,
  settings, workspace sandbox, stop/queue and co-op, and is translated into every locale.
- The reworked MCP surface updates the "With an agent" layers (three-state AI switch,
  `maxPointsMode: "poi"` default, co-op delegation) in the English chapters and every
  locale tree; the landing's Agent & CLI feature carries the built-in agent too.
- Localisation runs incrementally now: `translate_ui.py` reuses unchanged keys and
  `translate_docs.py` aligns each locale chapter with its `sourceCommit`, billing only
  new/changed strings (`scripts/i18n/README.md`).

## Validation

| You changed | Run |
| --- | --- |
| Tool catalog / dispatch (Rust) | `cargo check` in `src-tauri/`; `cargo test` (regenerates `src/bindings/`) |
| Agent loop / Rig (Rust) | `cargo check`; a `cargo test -p hey-listen` filter for the shim + gating round-trips |
| Stronghold wiring | `cargo check`; a key round-trip test with `Mock` (never a real key in the suite) |
| Frontend (switch, sidebars, gate) | `npm run typecheck`; `npm run test:unit -- src/tests/<suite>.test.ts` |
| E2E-visible (switch, follow) | `npm run test:e2e -- --spec tests/e2e/specs/<file>.spec.ts` |
| New dependency (rig + audio, stronghold) | `cargo check` confirms the `audio` feature builds on all targets |

The M21/M45 hardening tests stay green — the rework tightens schemas, never removes a tool
or changes an envelope.

## Delivery notes

- **Security.** An in-process LLM with a key and engine access is a new trust boundary.
  Keys are in Stronghold, config in the store, neither in the project file nor committed;
  provider calls are outbound. Update `docs/development/010_security-assessment.md` with the
  agent's surface (prompt-injection: a tool is the only thing between the model and the
  engine, and auth is enforced inside the tool, not in the preamble).
- **Follow is folded in.** There is no longer a third popover knob; the switch owns the
  backend and the follow setting is the high bit of each on-state.
- **The external MCP path is unchanged in transport** — only its catalog is reworked. No
  client migration beyond re-reading `tools/list`.
- **Sessions are global.** The agent is one loop over all open projects; "this" is the
  focused window, addressable like any `target` in the MCP surface.

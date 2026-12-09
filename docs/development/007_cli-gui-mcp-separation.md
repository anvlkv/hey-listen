# CLI / GUI / MCP process separation (M46)

One rule: **each binary has one job, and the GUI binary is never a stdio entry.** The
latent launch bug (the installed app "opened only from MCP") came from `hey-listen --mcp`
running the GUI binary as a windowless process: building the Tauri app for the stdio entry
initialised `NSApplication`, so macOS registered that process as the bundle's running
(accessory) application and delivered later launches to it as a "reopen". The previous fix
routed the flags before `tauri::Builder` in `main.rs` — a band-aid on a wrong split. This
milestone removes the split: three processes, one role each, and "follow" is a user-facing
toggle rather than the agent's per-call choice.

## Shape

```text
 hey-listen (GUI only)                        hey-listen-cli (console sidecar)
 ┌─────────────────────────────┐              ┌──────────────────────────────────┐
 │ popover: Enabled · Follow   │              │ analyze / analyzers / … (batch) │
 │ in-app MCP server (loopback)│              │ --mcp        → headless stdio   │
 │   follow ON  → focused window              │ --mcp --follow → + stderr trace │
 │   follow OFF → detached HeadlessSession    │ (never launches / reaches the UI)│
 └──────────────┬──────────────┘              └──────────────────────────────────┘
                ▲ advertise (port/pid)
                │
 heylisten-mcp (pure stdio ⇄ loopback bridge)   ← errors when the app is not serving
```

Three binaries:

1. **`hey-listen`** — the GUI. No `--mcp`, no `--headless`. The popover's *Enabled* toggle
   runs the in-app loopback MCP server; a new *Follow agent actions* toggle (default on)
   decides how an incoming session is served.
2. **`hey-listen-cli`** — the console sidecar (batch subcommands) plus the headless stdio
   MCP entry (`--mcp`, with `--follow` for a stderr trace). It never launches, bridges to,
   or reads the advertisement of the GUI.
3. **`heylisten-mcp`** — a pure stdio ⇄ loopback bridge. It connects to the GUI's
   advertised port and pumps bytes; when nothing is advertising it errors with "enable MCP
   in Hey Listen first". No headless fallback, no auto-start (that machinery is deleted).

Two MCP providers, two independent transports:

- **CLI `--mcp`** — headless stdio MCP over the shared `HeadlessSession`. `--follow` adds a
  human-readable per-call trace to **stderr** (stdout stays the JSON-RPC stream).
- **GUI toggle** — the in-app loopback server, reached by `heylisten-mcp`. *Follow ON*
  forwards each `tools/call` to the focused window (today's behaviour); *Follow OFF* serves
  a **detached** `HeadlessSession` that never touches the loaded project (decision B).

## Scope

| Part | What |
| --- | --- |
| M46.A | Remove `--mcp` / `--headless` from the GUI binary |
| M46.B | `heylisten-mcp` → pure bridge; `headless::run` gains the `--follow` trace |
| M46.C | `hey-listen-cli --mcp` / `--mcp --follow` |
| M46.D | GUI *Follow agent actions* toggle (default on; off = detached headless) |

M46.A and the `mcp/launch` removal are the "clear the ground" step (deletions first, the
codebase may not compile until B–D land); B–D are the implementation on the cleared field.

## M46.A — The GUI binary is the GUI, nothing else

- `src-tauri/src/main.rs`: `fn main() { hey_listen_lib::run() }`. The `--mcp`/`--headless`
  routing block and its comment are deleted.
- `src-tauri/src/lib.rs`: delete `pub fn run_mcp` and `pub fn init_cli_logging`. The
  `cli::handle_help_and_version` call in `setup` stays (the plugin still serves `--help` /
  `--version`).
- `src-tauri/src/cli/mod.rs`: rewrite the module doc — the only thing left for the plugin
  is `--help` / `--version`; `handle_help_and_version` itself is unchanged.
- `src-tauri/src/logging.rs`: delete `init_stderr` (it existed only for the CLI entries) and
  its doc reference; `targets()` is the GUI-only answer.
- `src-tauri/tauri.conf.json`: remove the `mcp` and `headless` entries from
  `plugins.cli.args` (leave the `cli` plugin + `description` for `--help`/`--version`).

## M46.B — A pure bridge, and a traced headless server

- `src-tauri/src/mcp/mod.rs`: delete `pub fn run`, the `attach` helper, `DISCOVER_GRACE`,
  and `pub mod launch;`. Keep `bridge`, `dispatch`, `headless`, `protocol`, `server`,
  `settings`, `tools`, `advertise`, `Pending`, and the `REQUEST_EVENT`/`HELLO`/timeout
  constants. Rewrite the module doc to the new shape.
- Delete `src-tauri/src/mcp/launch/` (mod.rs, app.rs, tests.rs) — the auto-start
  `AppTarget`/`decide`/`Launcher` machinery.
- `src-tauri/src/mcp/bridge/endpoint.rs`: keep only `read_advertisement` /
  `read_advertisement_at`; delete `AppState`, `app_state`, `wait_for_live`, `is_live`,
  `probe`, `live_until`, `advertises` and their tests.
- `src-tauri/src/mcp/bridge/mod.rs`: drop `pub use endpoint::{app_state, wait_for_live,
  AppState}`; add `pub fn run() -> std::io::Result<()>` that does `attach().and_then(pump_stdio)`.
  Update the module doc (the bridge no longer starts the GUI; it errors when nothing is
  serving).
- `src-tauri/src/mcp/headless.rs`: `pub fn run(trace: bool)`. When `trace` is true, print one
  line to **stderr** per `tools/call` — the tool name and a compact outcome (the `Ok` value
  summarised, or the `Err` message). The trace is `eprintln!`, not the `log` facade (the
  console binaries install no logger).
- `src-tauri/mcp/src/main.rs`: `hey_listen_lib::mcp::bridge::run()`, printing
  `heylisten-mcp: {err}` and exiting `1` on error. No `--headless`. Update the doc comment.

## M46.C — `hey-listen-cli --mcp` / `--mcp --follow`

- `src-tauri/cli/src/main.rs`: before the batch path, scan `std::env::args_os()` for
  `--mcp`; when present, resolve `--follow` and call
  `hey_listen_lib::mcp::headless::run(follow)`, exiting `1` on error. The batch path is
  untouched (it keeps writing JSONL to a `BufWriter`). The flags are documented in the
  crate's `about`/module docs; they intentionally do not go through the batch subcommand
  parser.

## M46.D — Follow agent actions (GUI)

- `src-tauri/src/mcp/settings.rs`: add `follow: bool` to `McpConfig` and `McpStatus`
  (serde default `true`; default `true` in `Default`; persisted under the `follow` key).
  Add `McpController::follow(&self) -> bool`. `read_config` / `write_config` carry it.
- `src-tauri/src/mcp/server.rs`: in `serve`, read the follow state once; when **off**,
  dispatch each call through a per-connection `HeadlessSession` instead of forwarding to a
  window (decision B — the agent's session is detached and never touches the loaded
  project). When **on**, keep the current `dispatch` → window path.
- `src-tauri/src/commands/mcp.rs`: no signature change (`get_mcp_status` / `set_mcp_config`
  already carry `McpConfig` / `McpStatus`); the new field flows through.
- `src/state/mcpSettings.ts`: carry `follow` through `applyMcpConfig` and add a
  `setMcpFollow(enabled: boolean)` helper; the `McpConfig` object sent to `set_mcp_config`
  includes `follow`.
- `src/components/McpPopover.tsx`: add a **Follow agent actions** switch (default on,
  `data-testid="mcp.follow"`), wired to `setMcpFollow`, beside the Enabled switch.
- `src/bindings/McpConfig.ts` / `McpStatus.ts` regenerate via `cargo test` — never hand-edited.

## Validation

- Rust: `cargo check` in `src-tauri/`; then `cargo check --features e2e`.
- Console crates: `cargo check -p hey-listen-cli -p heylisten-mcp`.
- Frontend: `npm run typecheck`.
- Tests: `cargo test` (regenerates `src/bindings/` — commit the result); the relocated
  stdio integration test (`cli/tests/headless_mcp.rs`) exercises the headless path through
  `hey-listen-cli --mcp`.
- One command per concern; run `npm run sidecar` once on a fresh checkout before `cargo`.

## Delivery notes

- **The bridge ships as a sidecar.** `heylisten-mcp` joins `hey-listen-cli` in
  `bundle.externalBin`, so an installed app carries the bridge beside its binary (macOS
  `Contents/MacOS`) and an agent can reach the in-app server — this reverses ADR-35's
  "don't ship `heylisten-mcp`" non-goal, which assumed `--mcp` on the app binary (now
  removed) was the installed-user path. `scripts/prepareSidecar.mjs` stages both binaries.
- **Two snippet entries.** The popover's *Client config* offers a two-way segment:
  `heylisten-mcp` (the bridge → the running app, follow toggle applies) and
  `hey-listen-cli --mcp` (headless). `McpStatus` gains a `cli_binary` field, resolved by
  the same `beside_binary` helper as `bridge_binary` in `server.rs`.

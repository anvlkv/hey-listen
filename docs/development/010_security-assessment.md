# Security assessment and threat model

Last reviewed: 2026-12-18. Review again when a decoder, Tauri command, plugin capability,
MCP tool or workflow permission changes, and at each release.

## Scope and assets

Hey Listen is a local desktop application (Tauri 2 shell, SolidJS frontend, Rust core), a
CLI, and a stdio MCP bridge. The assets it handles are:

- the user's audio files, live capture (microphone, system, per-process, mix) and
  generated synth audio;
- `.heyl` project files (postcard-encoded sections plus PCM data), theme and template
  files, analysis graphs (DOT and JSON) and sandboxed Rhai scripts;
- release artifacts: installers, the `latest.json` updater feed, `SHA256SUMS` with its
  signature, and the SBOM;
- repository credentials and the release signing keys (GitHub Actions secrets).

The app has no telemetry and makes no outbound request of its own other than the Tauri
updater fetching the feed and bundle from GitHub Releases over HTTPS.

## Actions and actors

| Actor / input | Trust | Boundary |
| --- | --- | --- |
| The user, and an MCP agent the user connects | Trusted to operate the app | Desktop OS, Tauri IPC |
| Audio files, `.heyl` projects, themes, graphs, Rhai scripts | Untrusted data | Parsed by the Rust core |
| Local clients of the MCP server | Local processes, unauthenticated | Loopback TCP server, enabled opt-in from the MCP popover |
| GitHub Releases / updater origin | Trusted through its signature | HTTPS and the minisign public key in `tauri.conf.json` |
| Contributors through issues and pull requests | Untrusted code until reviewed | Branch protection, code review, DCO check |
| Release pipeline | Trusted | GitHub Actions, pinned actions, least-privilege tokens |

## Most likely and most impactful problems

| Surface | Threat | Mitigation | Residual |
| --- | --- | --- | --- |
| Audio decoding (`symphonia`, `oxiaudio`) and capture | A malformed media file causes a panic, excessive memory/CPU, or exploits a parser flaw | Rust memory safety; decoders are pure-Rust crates updated through Dependabot; errors are reported to the UI | Decoder issues are inherited from upstream; there is no per-file size cap |
| `.heyl` projects, themes, templates | A crafted file corrupts state or exhausts resources; `postcard` is not self-describing | Typed section decoding that rejects malformed lengths and dimensions (tests cover huge length fields); files are only opened from paths the user picks; bad sections return errors | Memory use is proportional to the project file size |
| Analysis graphs and Rhai nodes | A script escapes the sandbox or consumes unbounded CPU/memory | DOT input only builds a graph spec; the Rhai engine disables `import` and `eval`, uses `rhai_sci` without its file `io` feature, bounds operations, expression depth, call depth, string/array/map sizes, and keeps `print`/`debug` in a bounded buffer (`src-tauri/src/audio/analysis_graph/rhai.rs`) | A script can still spend its bounded operation budget |
| MCP server and bridge | Any local process can drive the app while the toggle is on | Binds `127.0.0.1` only; enabled opt-in; requires the bridge greeting; at most 8 sessions, bounded handshake and message length, handshake timeout; with "follow" off the session is a detached headless copy instead of the user's project | No authentication: loopback access trusts other local processes |
| Tauri webview and IPC | A compromised or injected page calls native commands | Capabilities allow only the needed plugins (`core:default`, updater, clipboard write, process restart, opener, log); commands validate arguments | `withGlobalTauri` is on and the CSP is currently `null`; the webview loads bundled assets only |
| Imports and exports | A malformed request or an agent writes to an unintended path or overwrites a file | Import and export act on paths the user or agent names; importing a theme or template with an existing id overwrites it (documented in the tool description); nothing privileged runs automatically | A user-approved agent can write anywhere the user's account can |
| Update and release integrity | A malicious update or tampered asset | The updater checks the minisign signature against the key in `tauri.conf.json`; releases publish `SHA256SUMS` with an Ed25519 signature, verification steps in `SECURITY.md`, and a CycloneDX SBOM; the release workflow uses least-privilege tokens and pinned actions | macOS builds are unsigned and not notarised (stated in each release); releases published before signing have no signature |
| Supply chain and CI | A compromised dependency or action, or a token leak from an untrusted pull request | Dependabot with automated security fixes; CodeQL on pull requests; OpenSSF Scorecard; secret scanning push protection; actions pinned to commit SHAs; read-only default workflow token; pull-request workflows hold no secrets; the release job validates the tag input | Open dependency advisories remain in the lockfiles and are tracked as Dependabot and Scorecard findings |

## Follow-ups

- Restrict the webview CSP.
- Add blocking dependency and static-analysis gates once the open advisories are triaged.
- Record VEX statements for dependency advisories that do not affect shipped code paths.

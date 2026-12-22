---
slug: 000-install
locale: en
sourceCommit: e254eb3
status: source
---

# 000 — Install, and build from source

**In short.** Hey Listen is a desktop application for macOS, Windows, and Linux. Take the
bundle for your platform from GitHub Releases, or build it yourself from the source with
Rust and Node.js.

## Install a release

1. Open the [latest release](https://github.com/anvlkv/hey-listen/releases/latest).
2. Download the bundle for your platform under *Assets*:

   | Platform | Bundle |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` or `.AppImage` |

3. Install it — drag the app to *Applications* on macOS, run the installer on Windows, or
   install the package on Linux — and open it.

The macOS builds are not signed or notarised yet, so the first launch is blocked with
"Apple could not verify … is free of malware that may harm your Mac". Open **System
Settings → Privacy & Security**, allow the app, and launch it again, as described in
[Apple's instructions](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac).

Installed copies update themselves from **Help → Check for Updates…**, which reads the
`latest.json` feed published with every release. The same menu installs the command-line
tool ([010](010_appearance_and_log.md)).

## Build from source

Requirements:

- Rust 1.90+
- Node.js 22.19+
- Linux only: the Tauri and audio backend development headers, from Ubuntu 24.04 or newer:

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

Then, from the repository root:

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

`npm run sidecar` must run before **any** `cargo` command, because Tauri resolves
`bundle.externalBin` on every cargo invocation, not only on `tauri build`. The finished
bundle lands in `src-tauri/target/release/bundle/`.

## Advanced — what you are installing

The desktop app is one of three binaries; the other two ship beside it:

- **`hey-listen`** — the window, and the in-app MCP server when it is enabled.
- **`hey-listen-cli`** — the batch engine and the headless stdio MCP entry.
- **`heylisten-mcp`** — a stdio bridge to the running app's MCP server.

[Development note 007](../development/007_cli-gui-mcp-separation.md) explains the split.
The CLI and the bridge are staged by `npm run sidecar`, so a source build has them too.

## With an agent

Installing needs no MCP call — but once the app is open, an agent drives it. Open **AI**
in the Toolbar and pick **MCP** to point an external agent at the app, or pick **Agent**
to chat with the built-in agent ([016](016_agent.md)); [Driving the analysis
engine](audio-analysis/SKILL.md) covers the two external surfaces (live app or headless)
and where to start.

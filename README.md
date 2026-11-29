# Hey Listen

**An audio analysis workbench. Hear more. Spend less time searching.**

Open a recording, capture live audio, or create a sound with a synthesizer. Explore it by hand, or ask an agent to surface moments worth a closer listen. Then inspect the measurements and decide what they mean.

<p align="center">   <img src="landing/public/images/analysis-workbench.png" alt="Hey Listen audio analysis workbench" width="100%"> </p>

<p align="center">   <a href="https://github.com/anvlkv/hey-listen/releases/latest">Download Hey Listen</a> ·   <a href="https://anvlkv.github.io/hey-listen/docs/">User manual</a> ·   <a href="https://anvlkv.github.io/hey-listen/roadmap/">Roadmap</a> </p>

<p align="center">   Free and public domain · macOS · Windows · Linux </p>


> **AI assistance:** This project was developed with the help of AI
> coding agents. AI-generated code and documentation should be reviewed before
> relying on it.

## Install

### From GitHub releases

Download the bundle for your platform from the
[latest release](https://github.com/anvlkv/hey-listen/releases/latest):

- **macOS** — `.dmg` (Apple Silicon and Intel). The app is not signed or notarised
  yet, so macOS blocks the first launch. Allow it in **System Settings → Privacy &
  Security**, then open it again. See
  [Apple's instructions](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac).
- **Windows** — `.msi` installer.
- **Linux** — `.deb` / `.AppImage`.

Releases also publish the `latest.json` updater feed, so an installed copy can
update itself from **Help → Check for Updates**.

### Build from source

Requirements:

Two processes, one boundary: a Rust core (all audio I/O, decode, analysis, the
project file, and cross-window UI state) and a SolidJS frontend (layout, tabs,
graph editing, charts). They talk only over the Tauri IPC boundary; PCM crosses
solely through ordered `tauri::ipc::Channel` streams. Analysis runs off the main
thread with debounced auto-run.

## Documentation

`docs/` is organised into three areas — see [`docs/README.md`](docs/README.md):

- [`docs/manual/en/`](docs/manual/en/) — how to use the app, chapter by chapter (`ru/` and
  `zh-CN/` are the translated trees).
- [`docs/development/`](docs/development/) — compact, current notes; start with the
  [roadmap](docs/development/000_roadmap.md).
- `docs/archive/` — frozen design history. Do not edit it; write the current answer
  under `development/`.

Also useful: [Agent skill — audio analysis](.agents/skills/audio-analysis/SKILL.md).

## Build and dependencies

Requires Rust ≥ 1.90 and Node ≥ 22.19 (the E2E toolchain's `undici` uses
`zlib.createZstdDecompress`, added in Node 22.19). Prefer the npm Tauri CLI over a
`cargo`-installed one (they drift).

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars (once per checkout)
npm run tauri dev      # run the app
npm run tauri build    # produce a release bundle in src-tauri/target/release/bundle
```

`npm run sidecar` is required before any `cargo` command, because Tauri resolves
`bundle.externalBin` on every build.

The manual's first chapter, [Install, and build from source](docs/manual/000_install.md),
walks through the same steps with the app's own terms.

## Explore sound

**Bring your audio.** Open audio files, record from a microphone, capture system audio or an individual application's output, or generate sound using a synthesizer.

**See what you're hearing.** Explore your audio through six groups of analysis tools:

- **Time** — waveform, levels, and amplitude envelope.
- **Spectral** — spectrum, spectrogram, mel bands, chroma, and spectral descriptors.
- **Pitch** — pitch tracking and note segmentation.
- **Rhythm** — tempo, onsets, and downbeats.
- **Loudness** — programme loudness and loudness range.
- **Perception** — auditory models, sharpness, roughness, masking, and spatial cues.

**Shape the signal.** Build visual Filter graphs to process audio before playback and analysis. Create Synth graphs to generate audio directly in the timeline.

**Compare and keep your findings.** Compare measurements across projects, annotate interesting moments, and save your work in a `.heyl` project.

**Take your data with you.** Export audio as WAV, FLAC, or AIFF. Export analysis results as JSON or CSV, and charts as PNG.

## Work with agents and scripts

Hey Listen can be explored interactively or operated programmatically.

- **MCP** — an AI agent can interact with the running application, explore sources, run analyses, modify graphs, preview audio, compare projects, and save results.
- **CLI** — run the same analysis engine from a terminal, without opening the application.

The tools provide measurements and data for further exploration. An agent can help interpret them, but its explanations are not a substitute for inspecting the results.

## For developers

Hey Listen is built with **Rust, Tauri 2, SolidJS, and TypeScript**.

The Rust core handles audio input, decoding, processing, analysis, projects, and the CLI/MCP interfaces. The SolidJS frontend provides the application interface, graph editors, and visualizations.

### Useful commands

```sh
npm run build       # Build the frontend
npm run typecheck   # Check TypeScript
npm run test:unit   # Run unit tests
cargo check --manifest-path src-tauri/Cargo.toml
```

### Project layout

```text
src/         SolidJS frontend
src-tauri/   Rust application and audio engine
docs/        User manual and development notes
landing/     Website and published documentation
```

See the [development documentation](docs/development/000_roadmap.md) for the current project direction and technical notes.

## Contributing

Contributions are welcome in every form: bug reports, feature ideas, and code
changes as pull requests.

- **Report a problem or propose a feature** in
  [GitHub Issues](https://github.com/anvlkv/hey-listen/issues).
- **Send a code change** as a pull request. Small fixes can go straight to a PR;
  open an issue first for anything larger or for a behaviour change.
- **Work with an AI agent.** The repository is built to be edited by agents:
  [`AGENTS.md`](AGENTS.md) holds the project rules and lists the skills to load for
  each area, and [`.agents/skills/`](.agents/skills/) carries the in-repo skills
  (`audio-analysis`, `i18n`, the `remotion-*` video skills). Point your agent at the
  repository and it can follow the same workflow.
- **Work manually.** The [contributing guide](CONTRIBUTING.md) covers setup,
  conventions, and validation for both paths.

Before opening a PR, run the narrowest check that covers your change — the guide
maps each kind of change to one command — and make sure `npm run maid` is green
once before handing off.

## Project status

Hey Listen is in active development. AI agents have contributed to its code and documentation. Check each analyzer's description and settings when interpreting measurements.

## License

[Unlicense](LICENSE) — a public-domain dedication.

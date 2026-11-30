# Hey Listen

**An audio analysis workbench. Hear more. Spend less time searching.**

Open a recording, capture live audio, or create a sound with a synthesizer. Explore it by hand, or ask an agent to surface moments worth a closer listen. Then inspect the measurements and decide what they mean.

\<p align="center">   \<img src="landing/public/images/analysis-workbench.png" alt="Hey Listen audio analysis workbench" width="100%"> \</p>

\<p align="center">   \<a href="[https://github.com/anvlkv/hey-listen/releases/latest](https://github.com/anvlkv/hey-listen/releases/latest)">Download Hey Listen\</a> ·   \<a href="[https://anvlkv.github.io/hey-listen/docs/](https://anvlkv.github.io/hey-listen/docs/)">User manual\</a> ·   \<a href="[https://anvlkv.github.io/hey-listen/roadmap/](https://anvlkv.github.io/hey-listen/roadmap/)">Roadmap\</a> \</p>

\<p align="center">   Free and public domain · macOS · Windows · Linux \</p>


> **AI assistance:** This project was developed with the help of AI
> coding agents. AI-generated code and documentation should be reviewed before
> relying on it.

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

### Build from source

Hey Listen is built with **Rust, Tauri 2, SolidJS, and TypeScript**.

The Rust core handles audio input, decoding, processing, analysis, projects, and the CLI/MCP interfaces. The SolidJS frontend provides the application interface, graph editors, and visualizations.

### Run locally

Requirements: Rust 1.90+ and Node.js 22.19+.

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars (once per checkout)
npm run tauri dev      # run the app
npm run tauri build    # produce a release bundle in src-tauri/target/release/bundle
```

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

Bug reports, ideas, and feature proposals are welcome in [GitHub Issues](https://github.com/anvlkv/hey-listen/issues).

## Project status

Hey Listen is in active development. AI agents have contributed to its code and documentation. Check each analyzer's description and settings when interpreting measurements.

## License

[Unlicense](LICENSE) — a public-domain dedication.

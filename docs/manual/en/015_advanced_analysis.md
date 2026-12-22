---
slug: 015-advanced-analysis
locale: en
sourceCommit: 323fbd2
status: source
---

# 015 — Advanced analysis: split the bands and chart the call

**In short.** A second case on a different recording: a **multi-output filter** splits a
noisy bird capture into three bands on three output channels, and an **analysis graph**
pins its analyzers and a Rhai transform to the band that matters, then draws the
spectrum, the peak frequency and the pitch track as named results.

## The case

The recording is 25.2 seconds of mono audio at 22.05 kHz (a bird call in a noisy field
capture). The question is concrete:

- Which band carries the call?
- What frequency does the call peak at, over the loudest calls?
- What pitch does the call hold — and where does the tracker hear nothing?

Frame **10.0 → 16.0 seconds** on the Timeline: that is where the calls are clearest.
Everything below measures only that window; type the bounds with the pencil beside the
window readout so Start, End and Duration commit together.

## 1. Split the recording into bands

Open **Graphs → Filter graph**. The filter graph is one input routed to **several
`output` nodes**, each on its own channel:

```text
digraph {
    node [shape=record];
    in   [kind="input"];
    low  [kind="lowpass", freq=800, q=0.8];
    high [kind="highpass", freq=2500, q=0.8];
    top  [kind="lowpass", freq=8000, q=0.8];
    air  [kind="highpass", freq=9000, q=0.8];
    rumble [kind="output", channel=0];
    call   [kind="output", channel=1];
    hiss   [kind="output", channel=2];
    in -> low; low -> rumble;
    in -> high; high -> top; top -> call;
    in -> air; air -> hiss;
}
```

The three outputs are **bands**: channel 0 is the rumble below 800 Hz, channel 1 is the
call band (2.5–8 kHz), channel 2 is the air above 9 kHz. Import the graph from a `.dot`
file with the folder button, or wire the ports by hand — the ports are typed and an
incompatible link is refused. See [Shape the sound](004_graphs.md) for the graph editor
and the node catalog.

**Turn Filter on** in the Timeline toolbar so every analyzer, the preview and the
waveform read the graph's output. Because the graph declares more than one output, the
filter tab offers an **Output** selector; it sets the shared analysis `channel`:

| Output | Band | What a spectrum shows |
| --- | --- | --- |
| Output 1 (channel 0) | rumble, below 800 Hz | a low peak near 86 Hz, about 32 dB down |
| Output 2 (channel 1) | call band, 2.5–8 kHz | the bird call — a peak near 5.37 kHz |
| Output 3 (channel 2) | air, above 9 kHz | almost nothing |

Analyse one band at a time by picking its output: the same Spectrum tab re-runs on
another channel without changing the source, the window or the graph. This is the point
of a multi-output filter — separation you can measure, not a mix you have to guess at.

## 2. Compose the call band in one graph

Open **Graphs → Analysis graph**. The saved graph walks the same pass as one typed
dataflow ([Compose analyzers, code, and charts](014_analysis-graphs.md)):

```text
digraph {
    node [shape=record];
    spectrum [kind="spectrum", channel=1, includeData=true, maxPoints=512];
    peak [kind="rhai", inputs="[\"spec\"]",
          outputs="{\"peakHz\": {\"family\": \"scalar\", \"axis\": \"scalar\"}}",
          script="fn main(spec) { ... }"];
    band_spectrum [kind="viz:spectrum", label="Call band spectrum"];
    call_peak [kind="viz:scalar", label="Call peak (Hz)"];
    pitch [kind="pitchYin", channel=1];
    pitch_track [kind="viz:series", label="Call band pitch"];
    spectrum -> band_spectrum;
    spectrum -> peak;
    peak -> call_peak;
    pitch -> pitch_track;
}
```

The `rhai` node's script is the *Peak frequency* example from the Code palette
(`fn main(spec)` over `freqs` and `magDb`; the full script is on the node's code tab).

- **Analyzer nodes pin their own channel.** Both `spectrum` and `pitchYin` carry
  `channel: 1` (the call band), so the graph does not depend on whichever Output the
  filter tab happens to show. A node's shared parameters override the project's for
  that node alone.
- **Shaping is a node parameter.** `spectrum` sets `includeData: true` (and `maxPoints`
  to thin) because the Rhai node reads its `magDb` and `freqs` arrays; `pitchYin` feeds
  its chart sink directly, so the sink receives the full result regardless of shaping.
- **Rhai is the glue tier.** Its script returns the frequency of the strongest bin as a
  typed `scalar`; `print` output lands in the code tab's **Console** and on the node
  card. The exact contract is in the `rhai` skill (`skills/rhai/SKILL.md`).
- **Sinks are named results.** Double-click a sink's title to name it; the name is the
  **Results** entry in the Graphs Sidebar and the chart title. Running the graph does
  not open charts — open a result from the Sidebar, or with **Open chart** on the node.

Press **Run** in the graph toolbar (or in the Rhai code tab — both run the whole graph).
The three readings are one pass over one window:

| Result | Value over 10.0–16.0 s | Why it is trustworthy |
| --- | --- | --- |
| *Call peak (Hz)* | 5372.53 | the strongest bin of the call-band spectrum, read by Rhai |
| *Call band spectrum* | peak −32.07 dBFS | the full spectrum of channel 1, drawn by the spectrum sink |
| *Call band pitch* | median 889.31 Hz, 42.75 % voiced | YIN reports a fundamental only on voiced calls |

The pitch track's gaps are part of the answer: on a polyphonic or noisy source a voiced
fraction well below 100 % is a truthful reading, not a failure. Check the window and the
channel before believing any of the numbers — the graph shows both.

## Advanced — what to watch

- **The channel rule.** The filter tab's **Output** sets the shared `channel`; an analyzer
  node's own `channel` overrides it for that node. A graph that pins its channels still
  gives the same answer when the filter tab's Output changes — and that is the reason to
  pin them.
- **`includeData` is for Rhai, not for sinks.** A chart sink wired straight to an
  analyzer always receives the full result; a Rhai node sees the compact preview (stats,
  no arrays) unless `includeData` is on.
- **One filter, three views.** The filter graph runs upstream of preview and every
  analyzer; the timeline lanes show one lane per output channel, so you can see the bands
  the graph is producing.
- **Save it.** The filter graph and the analysis graph both live in the `.heyl` file with
  the window, the parameters and the annotations — reopen the project and the pass is
  where you left it.

## The film, by mark

| Mark | Covers |
| --- | --- |
| 0:06 | The recording, the Sources rail, the 10–16 s window |
| 0:18 | Typing Start / End / Duration |
| 0:27 | The three-band filter graph: one input, three outputs |
| 0:38 | Switch Filter on, pick Output 2 (the call band) |
| 0:49 | The call-band spectrum peaks near 5.4 kHz |
| 0:59 | Output 1 — the rumble — in the same spectrum tab |
| 1:09 | The call-band analysis graph: channel-pinned analyzers, Rhai, sinks |
| 1:21 | The Rhai code tab: magDb and freqs in, peakHz out |
| 1:33 | Run the whole graph; three named results in the Sidebar |
| 1:43 | The Call peak readout: 5372.5 Hz |
| 1:51 | The call-band spectrum chart |
| 2:01 | The call-band pitch track, gaps and all |

## With an agent

The same case, one call per move:

```text
open_audio_file     { path: "tests/reference/recordings/bird.wav" }
set_analysis_window { start: 10.0, end: 16.0 }
set_filter_graph    { graphFile: "tests/e2e/fixtures/bird-bands.dot", enabled: true }
set_analysis_graph  { graphFile: "tests/e2e/fixtures/bird-analysis.dot" }
run_analysis_graph  { summaryOnly: true }
run_analysis        { tool: "spectrum", params: { channel: 1 }, summaryOnly: true }
run_analysis        { tool: "pitchYin", params: { channel: 1 }, summaryOnly: true }
```

`set_analysis_graph` validates kinds, parameters, ports and edge types at install, so an
invalid graph is refused before anything computes. `run_analysis_graph` answers each
node's summary and each sink's value; the full surface is the agent reference:
[Analysis graphs](audio-analysis/analysis-graphs.md) and
[Filter and synth graphs](audio-analysis/graphs.md).

## From the command line

The batch CLI does the same pass headless:

```sh
hey-listen-cli analyze tests/reference/recordings/bird.wav \
  --start 10 --end 16 --filter tests/e2e/fixtures/bird-bands.dot \
  -p channel=1 -t spectrum -t pitchYin --summary
```

`channel=0` is the rumble and `channel=1` is the call band; the output channels are the
filter graph's `output` nodes, exactly as the app reads them.

## Where it fits

This case puts [Shape the sound](004_graphs.md) and
[Compose analyzers, code, and charts](014_analysis-graphs.md) together on a real
recording; [Do one analysis, end to end](012_tutorial.md) is the first pass through the
same workbench.

Back to [the manual index](README.md)

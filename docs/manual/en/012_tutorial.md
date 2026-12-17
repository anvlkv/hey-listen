---
slug: 012-tutorial
locale: en
sourceCommit: e254eb3
status: source
---

# 012 — Do one analysis, end to end

**In short.** The chapters each teach one region of the window. This one puts them in
order: one recording, one question, one pass — say what the sound is, frame the part that
matters, characterise it, prove the loop on more than one tool, write the evidence down,
listen, compare, and take the data out.

It is the written form of the film above, and every screen in it was recorded from the
app. Follow it in the example project and the numbers in one picture will match the next.

![The example's analysis window, measured by the spectrum](../assets/005-spectrum.png)

## The shape of a pass

Five moves, repeated until the question is answered:

| Move | Question it answers | Where |
| --- | --- | --- |
| **Ask** | What am I listening for? | your own head, then [003](003_timeline.md) |
| **Frame** | Which part of the recording is the question? | the analysis window |
| **Measure** | What do the numbers say about that part? | the analyzers |
| **Check** | Do two independent readings agree? | a second tool, then your ear |
| **Keep** | What do I want to be able to show later? | annotations, the project, an export |

An analysis is not a pipeline: a check that fails sends you back to frame a different
window, and a framing you cannot defend sends you back to ask a smaller question.

## 1. Say what the sound is

Open a source — a file, a capture, or a synth render ([002](002_sources.md)). Before you
measure anything, check the Sources rail: the file name, the sample rate, the channel
count, and how a save will keep the audio (**embedded** in the `.heyl` file, or **linked**
to the path).

Two facts decide what the rest of the numbers can mean. Sample rate sets the highest
frequency you are allowed to see. Channel count decides whether you analyze a lane or the
downmix. A recording you cannot describe in one line is a recording you will misread.

## 2. Frame the question

The Timeline holds the whole recording; the shaded band is the **analysis window**, and it
is the only part any tool is allowed to measure ([003](003_timeline.md)).

![The Timeline, the window, and the channel rail](../assets/003-timeline.png)

1. Drag across the waveform to select, the way you select text; drag an edge to adjust.
2. Or type exact bounds: the pencil beside the readout opens **Start**, **End** and
   **Duration**.
3. The arrows beside it step back and forward through recent windows, so candidate framings
   are cheap to compare.

The film's example frames **1:00.00 → 1:31.20** — a 31.2-second loop of a Grieg prelude.
Small enough to listen to twice, long enough to contain a phrase.

**Zoom is not framing.** Scroll to zoom, press `0` to fit the source, `Z` to zoom to the
window. Zoom changes what you see, never what is measured.

## 3. Characterise it

Start broad, then narrow. Each of these answers a different question about the same window,
and all of them share one grid of settings.

| Tool | Tells you | Watch for |
| --- | --- | --- |
| *Spectrum* | which frequencies carry energy, over the whole window | it averages time away |
| *Spectrogram* | where that energy moves, and where it holds | brightness is not loudness |
| *Loudness (momentary)* | the push and pull, in LUFS | it needs no calibration to be meaningful |
| *Pitch (pYIN)* | the fundamental as a line | on dense chords it mostly reports no pitch |
| *Tempo* / *Onsets* | the pulse, and where the attacks are | read the confidence before the number |

Open a tool from the section in the activity bar, or search the Sidebar by keyword —
"brightness" finds *Spectral centroid*. A tool opens once: clicking it again focuses its
tab.

**Read the line under the chart title first.** It states the peak, the settings actually
used and the frame count. If those are not what you expected, the chart is not answering
your question yet.

![The shared analysis parameters, which every open tool reads](../assets/005-params.png)

**One grid.** Toolbar → sliders: **FFT size**, **Hop / overlap**, **Window**, **Analysis
rate**, **Randomized overlap**, **Frequency range**, plus the model parameters. Editing one
re-runs every open tool, because they describe the same signal. A tool's own **Params**
button holds options that belong to that measurement alone — a gate in dB, a YIN threshold
— and never touches another tool.

## 4. Make the question specific

Once you know roughly where the sound changes, stop browsing: type the window. Every open
tool re-runs on that span alone, and its chart re-fits instead of showing a stale view.

The Timeline also answers in place: right-click the waveform for *Set window start here*,
*Set window end here*, *Add an annotation here*, *Window: whole source*, *Zoom to window*,
*Fit all*, and *Snap to grid and markers*.

![The Timeline's right-click menu](../assets/003-menu.png)

**Snapping** is off by default. Turn it on when a handle should land on the ruler grid or a
marker; leave it off when you want the exact frame you dragged to.

**Then make a loop.** A loop is only a loop if its two edges match. Three readings, three
tools:

| Check | Tool | What would give it away |
| --- | --- | --- |
| Level | *Frame RMS* | the first and last envelope frames differ in level |
| Brightness | *Spectral centroid* | the centroid jumps in Hz across the seam |
| Pitch | *Pitch (pYIN)* | the fundamental changes, or goes unreported, at an edge |

`frameRms` shows sample-level detail only on a short window — a 31-second window widens the
hop to milliseconds, so use it as an envelope, not as a sample-accurate meter. On a
polyphonic source, a pitch track that reports nothing is a truthful answer, not a failure.

## 5. Write the evidence down

An **annotation** is your note attached to a moment or a span, with the values and settings
that produced it frozen inside ([006](006_annotations.md)).

![A selected annotation, drawn on the Timeline and every time-based chart](../assets/006-annotations.png)

1. Press `N` to add one at the playhead, or use **+** in the rail, the Timeline toolbar, or
   a chart's right-click.
2. Write it in Markdown; the first line becomes the title.
3. Press `Cmd/Ctrl+Enter` to save. Writing a note never moves the window or the playhead.
4. Select it to see it drawn in the rail, on the Timeline's annotation lane, and on every
   time-based chart at once.

The frozen snapshot is the point. Change the FFT later or re-run the tool, and the card
keeps what you saw; when the live reading drifts, it is shown struck through beside the
frozen one.

## 6. Listen

The numbers narrow the candidates; the ear decides ([008](008_preview.md)).

- `Space` plays the analysis window on a loop; `Shift+Space` stops and keeps the playhead.
- `L` toggles the loop, `F` follows the playhead, the position readout is
  `playhead / source duration`.
- Slow it down in the speed popover: the scale is logarithmic, and speed changes what you
  hear, never what is measured.
- The shared playhead is drawn on every time-based chart, so a moment you hear is a moment
  you can read.

If a loop survives the three seam checks and sounds continuous, it is a loop. If it clicks,
go back to step 4 with a tighter window.

## 7. Drive it by keyboard

Every command has a chord. `?` opens **Keyboard Shortcuts**, which lists each command by
category with its current binding; a rebind takes effect at once, and a chord already used
in an overlapping scope is refused rather than silently stolen.

`Cmd/Ctrl+K` opens the command palette: every command, including tools you have not opened
yet, runs from one search.

## 8. Compare, export, keep

**Compare.** A comparison is the same analyzer across two **projects**, each with its own
window, filter and options ([007](007_compare.md)). Open the second recording in its own
window, then right-click the analyzer tab → **Compare with…**. Read the badge first: when
it says **Aligned** and the notice strip is quiet, the delta is a difference in sound. When
the grids differ, the filters differ, or the windows barely overlap, it is only an
indicator.

![A comparison, with its delta and its caveats](../assets/007-compare.png)

**Export the evidence.** Each analyzer tab exports *JSON* (a self-describing envelope),
*CSV* (a matrix plus a metadata sidecar), the chart as a *PNG*, or **Export all open
analyses** into one folder ([009](009_projects.md)). The **Export** activity tab writes the
analysis window itself — Format, Depth, Channels, optionally through the filter graph — and
never changes the source, the switch or the window.

**Keep the project.** `Cmd/Ctrl+S` writes one `.heyl` file: the source and its storage mode,
the graphs, the parameters and per-tool options, the window, the annotations, the open tabs
and any saved comparisons. Open it later and the pass is where you left it.

## 9. Compose the analysis

When a question needs more than one reading at once, put the tools in one **analysis
graph** ([014](014_analysis-graphs.md)). Open **Graphs → Analysis graph**: the default
example is a *Spectrum* analyzer feeding a Rhai transform feeding a *Spectrum chart*.

- The one tabbed palette holds the node kinds: **Analyzers** (grouped by section),
  **Code** (the `rhai` kind and its snippets), and **Results** (chart sinks and
  **Export to file**). Nodes are wired port to port; each port carries a Family, and a
  chart sink refuses an incompatible one.
- A Rhai node's pencil button opens its **Rhai code** tab: edit the script, press its own
  **Run**, and read captured `print` output in the **Console** below. On the card, the
  ports are declared per node, and a `.rhai` file can stand in for the inline script.
- **Run** computes the graph but does not open charts. Each chart sink is a named entry
  in the Graphs Sidebar's **Results** section — or **Open chart** on the node — and opens
  when you ask.

The graph is saved in the `.heyl` file with the rest of the pass, and DOT is the same
graph for an agent (`get_graph`, `set_analysis_graph`, `run_analysis_graph`).

## The film, by mark

| Mark | Covers |
| --- | --- |
| 0:00 | Cover, then the window, the source and the question |
| 0:35 | Characterise: spectrum, spectrogram, loudness, pitch, tempo |
| 1:13 | One grid of shared settings |
| 1:22 | Exact bounds, window history, zoom, the right-click menu |
| 1:57 | Annotations: the note and its frozen values |
| 2:15 | Prove the seam on level, brightness and pitch |
| 2:42 | Listen, transport, shortcuts, the command palette |
| 3:17 | Compare, export the data, export the audio, save the project |
| 3:51 | Compose the analysis graph: nodes, the tabbed palette, Rhai code tab and a result |

## Advanced — the keys this pass uses

| Key | Does |
| --- | --- |
| `0` / `Z` / `=` / `-` | Fit the source / zoom to the window / zoom in / out |
| `[` / `]` | Set the window start / end at the playhead |
| `PageUp` / `PageDown` | Previous / next analysis window |
| `Space` / `Shift+Space` | Play or pause / stop |
| `L` / `F` | Loop the window / follow the playhead |
| `N` / `E` | Add an annotation at the playhead / edit the selected one |
| `Cmd/Ctrl+Enter` | Save an annotation, or analyze the selected one |
| `?` / `Cmd/Ctrl+K` | Keyboard Shortcuts / command palette |
| `Cmd/Ctrl+S` / `Cmd/Ctrl+Z` | Save / undo |

## With an agent

The same pass, one call per move. Start cheap and escalate only when the summary is not
enough:

```text
get_state          { }                                      # source, window, params, mode
set_analysis_window { start: 60.0, end: 91.2 }
run_analysis       { tool: "spectrum", summaryOnly: true }
run_analysis       { tool: "spectralCentroid", summaryOnly: true }
run_analysis       { tool: "pitchPyin", summaryOnly: true }
create_annotation  { time: 60.0, tool: "spectralCentroid", title: "Seam, brightness",
                     body: "First and last centroid agree within the window." }
preview            { start: 60.0, end: 91.2, loop: true }
compare_analysis   { tool: "spectrum", with: "reference-1", summaryOnly: true }
export_analysis    { tool: "spectrum", format: "json", path: "out/spectrum.json" }
save_project       { path: "pass.heyl" }
```

An agent gets the same window, the same settings and the same numbers — and it should
report the window it measured, because a reading without its window is not evidence. The
reference for the whole surface is [the agent skill](audio-analysis/SKILL.md).

## From the command line

The parts of a pass that need no window or speaker batch cleanly:

```sh
hey-listen-cli analyze song.heyl -t spectrum --start 60 --end 91.2 --summary
hey-listen-cli analyze song.heyl -t spectralCentroid --start 60 --end 91.2 --format csv --out pass/
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli project pass.heyl --source song.wav --start 60 --end 91.2 \
  --open-tool spectrum --annotations notes.json
```

Playback and the chart image stay in the app: a batch must not depend on a device, and a
PNG needs a canvas.

## Where each chapter goes deeper

| Wanted | Chapter |
| --- | --- |
| The regions, tabs and popouts of the window | [001](001_shell.md) |
| Files, captures, synth renders, storage modes | [002](002_sources.md) |
| The window, lanes, snapping, zoom | [003](003_timeline.md) |
| Filter and synth graphs, DOT | [004](004_graphs.md) |
| Every analyzer, and where it is the wrong tool | [005](005_analyzers.md) |
| Annotations, ranges, the frozen trail | [006](006_annotations.md) |
| A/B, alignment, when a delta lies | [007](007_compare.md) |
| Transport, speed, rebinding | [008](008_preview.md) |
| The `.heyl` file, undo, every export | [009](009_projects.md) |
| Themes, updates, the log | [010](010_appearance_and_log.md) |
| When something goes wrong | [011](011_errors.md) |
| Analyzer, Rhai and chart nodes in one typed graph | [014](014_analysis-graphs.md) |

Back to [the manual index](README.md)

---
slug: readme
locale: en
sourceCommit: c028c68
status: source
---

# Hey Listen — user manual

Hey Listen measures a sound, and keeps what you learn beside it. This manual follows the
app you can open today, one task per chapter.

## Start with the question

| You want to… | Read |
| --- | --- |
| Install Hey Listen, or build it from source | [000](000_install.md) |
| See one whole analysis, start to finish | [012](012_tutorial.md) |
| Split bands with a multi-output filter and chart them in a graph | [015](015_advanced_analysis.md) |
| Find where something happens in a recording | [001](001_shell.md), then [003](003_timeline.md) |
| Know what a moment sounds like by the numbers | [005](005_analyzers.md) |
| Clean up or isolate part of the signal | [004](004_graphs.md) |
| Compose analyzers, code, and charts into one graph | [014](014_analysis-graphs.md) |
| Keep a decision you made, with its evidence | [006](006_annotations.md) |
| Check one recording against another | [007](007_compare.md) |
| Hear the window and work without the mouse | [008](008_preview.md) |
| Save the project, or take the data elsewhere | [009](009_projects.md) |
| Bring in audio, or make it | [002](002_sources.md) |
| Let an agent do the first pass | [the built-in agent](016_agent.md), the *With an agent* layer in any chapter, then [the agent reference](audio-analysis/SKILL.md) |
| Report a bug, propose a feature, or send a patch | [013](013_contributing.md) |

## How each chapter is layered

Read the top once; afterwards, jump to the layer you need. The middle section is named
for the task it completes, not for a fixed stage.

| Layer | What it gives you |
| --- | --- |
| **In short** | The question the chapter answers, in a few sentences. |
| **The task** (chapter-named) | The steps that get the job done, in the order you do them. |
| **Advanced — options and keys** | Every control in that area, and only the shortcuts that belong to it. |
| **With an agent** | The built-in agent and the Model Context Protocol (MCP) tools that do the same work. |
| **From the command line** | The `hey-listen-cli` command for a batch, a script, or CI. |

The agent is optional: an outside MCP client can drive the app, or the **built-in agent**
can chat beside you in the window inside a workspace you choose ([016](016_agent.md)).
Manual use of the window and the CLI are complete on their own. Where a model is involved
— the psychoacoustic analyzers — the manual says so, and says what the number depends on.

## Chapters

| Chapter | Answers |
| --- | --- |
| [000 — Install, and build from source](000_install.md) | Where to get the app, and how to build it yourself |
| [001 — Find your way around the window](001_shell.md) | Which region holds what, and how tabs behave |
| [002 — Open, record, or synthesize a source](002_sources.md) | Where the audio comes from, and where it is stored |
| [003 — Frame the question on the Timeline](003_timeline.md) | What the analysis window is; zoom, channels, snapping |
| [004 — Shape the sound](004_graphs.md) | Filter, Synth, subsystems, and DOT interchange |
| [005 — Measure what the window contains](005_analyzers.md) | Which tool answers which question, and how to read it |
| [006 — Keep what you find](006_annotations.md) | Annotations: the note, the frozen values, the trail |
| [007 — Compare two projects](007_compare.md) | A/B and Δ, alignment, and when a delta is unreliable |
| [008 — Listen, and drive by keyboard](008_preview.md) | Transport, speed, shortcuts, and rebinding |
| [009 — Keep, undo, and take the data out](009_projects.md) | The `.heyl` file, undo, JSON/CSV/PNG/audio export |
| [010 — Change the look, update, read the log](010_appearance_and_log.md) | Themes, updates, the CLI install, the app log |
| [011 — When something goes wrong](011_errors.md) | Where a failure appears, and how to get back |
| [012 — Do one analysis, end to end](012_tutorial.md) | The chapters in order: one recording, one question, one pass |
| [013 — Contribute ideas, issues, and code](013_contributing.md) | Issues, pull requests, and working with an agent |
| [014 — Compose analyzers, code, and charts](014_analysis-graphs.md) | One typed graph: analyzer nodes, Rhai code, chart and export sinks |
| [015 — Advanced analysis: split the bands and chart the call](015_advanced_analysis.md) | A real case: a multi-output filter and an analysis graph on a bird recording |
| [016 — Work with the built-in agent](016_agent.md) | Agent mode: provider, model, workspace, Chat and History, co-op |

012 is a capstone, not a new region: it walks a single analysis from "what is this
sound" to "here is the file", and links back to the chapter that owns each step.

## A project to follow along

The chapters that teach the window are also available as a narrated video guide: each is
replayed against the running app, with captions, keyboard shortcuts and the real cursor. It
is recorded from the app itself, so it cannot drift from the written page. There are also two
longer films: [Do one analysis, end to end](012_tutorial.md), which runs the chapters in
order, and [Split the bands and chart the call](015_advanced_analysis.md), an advanced
case on a bird recording; both are written out as well, so you can follow them without
sound.

The examples come from one recording: a Grieg prelude with a 31-second loop framed as the
analysis window, and the annotations that record why that loop was chosen. When you open
that project and follow a chapter, the numbers in one picture match the next. The
comparison chapter adds a second, shorter project so there is something to compare
against.

## The same work, for an agent

An agent drives the same engine over the Model Context Protocol (MCP) or the batch CLI.
The reference for that surface sits with this manual, so the two never disagree:

| Page | Covers |
| --- | --- |
| [Driving the analysis engine](audio-analysis/SKILL.md) | Which surface to use, and the workflow both share |
| [MCP server](audio-analysis/mcp.md) | Tools, tabs, windows, projects, annotations, export |
| [Batch CLI](audio-analysis/cli.md) | `analyze`, `nodes`, `synth`, `compare`, `project`, `annotations` |
| [Analyzers](audio-analysis/analyzers.md) | What each tool is for, and where it is not the right one |
| [Filter and synth graphs](audio-analysis/graphs.md) | Node catalog, DOT, subsystems, sound design |
| [Analysis graphs](audio-analysis/analysis-graphs.md) | Analyzer → Rhai → `viz:*` / `export` nodes, DOT, `get_graph` / `set_analysis_graph` / `run_analysis_graph` |
| [Built-in agent](016_agent.md) | The in-app agent: settings, Chat/History, sandbox, co-op delegation |

Each chapter below ends with the one or two calls that do its work, so the agent layer is
never far from the place you learned the task.

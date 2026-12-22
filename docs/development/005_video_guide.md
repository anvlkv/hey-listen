# Video how-to guide (M35.B)

The manual's chapters, replayed as a narrated video. The written manual stays the source
of truth; the film is another surface over the same app, captured the same way the
manual's screenshots are. **One video per chapter**, rendered to
`video/output/manual/manual-<id>.mp4`.

## Shape

```
tests/e2e/manual/guide/001_shell.spec.ts … 014_analysis_graphs.spec.ts  one spec per chapter (frames)
tests/e2e/manual/tutorial/tutorial.spec.ts                     the capstone tutorial film (`tutorial`)
tests/e2e/manual/advanced/tutorial.spec.ts                     the advanced-analysis tutorial (`tutorial-advanced`)
tests/e2e/manual/audio/manual_audio.spec.ts                    one data-driven spec: every film's soundtrack
tests/e2e/support/guideCapture.ts                              steps, bursts, timetable, chapter manifest
tests/e2e/support/guideSession.ts                              shell prep + runChapter
tests/e2e/support/manualAudio.ts                               render_synth -> export_audio
tests/e2e/configs/manual-video.wdio.conf.ts                    npm run capture:manual-video
tests/e2e/configs/manual-tutorial.wdio.conf.ts                 npm run capture:tutorial
tests/e2e/configs/manual-audio.wdio.conf.ts                    npm run capture:manual-audio
video/story-assets/manual/<id>/{music,click,ding}.dot     agent-composed synth graphs (committed)
video/src/manual/                                        Remotion ManualChapter compositions
video/src/tutorial/                                      Remotion Tutorial compositions (one per tutorial)
video/scripts/merge-manual.mjs                           chapters -> one manifest (+ events, audio)
video/scripts/stage-manual.mjs                           manifest + PNGs + WAVs + logo -> public/manual
video/scripts/render-manual.mjs                          one video per chapter / tutorial
```

## Tutorials

A **tutorial** is a standalone film with its own capture directory and its own composition
(`kind: "tutorial"` in the chapter manifest). The capstone tutorial is `tutorial` (the
basic pass, chapter `012`); `tutorial-advanced` is the advanced-analysis case on the
bird recording ([chapter `015`](../../docs/manual/en/015_advanced_analysis.md)).

- `video/story-assets/advanced-example.heyl` — the advanced tutorial's project: the
  `tests/reference/recordings/bird.wav` source, the 10–16 s window, the three-band filter
  graph (`tests/e2e/fixtures/bird-bands.dot`) and the call-band analysis graph
  (`tests/e2e/fixtures/bird-analysis.dot`). It was saved by the headless MCP (`open_audio_file`
  → `set_filter_graph` → `set_analysis_graph` → `save_project`); the app opens the same
  `LAYOUT.graphs.analysis` layout the GUI writes.
- Compositions are derived from the manifest: `tutorial` → `AudioAnalysisTutorial`,
  `tutorial-advanced` → `AdvancedAnalysisTutorial`; `render-manual --chapter=<id>` renders
  one, and the file lands beside the chapters as `tutorial.mp4` /
  `tutorial-advanced.mp4` with its own upload blurb.

A **chapter spec** is declarative: a title, a one-sentence promise, and steps. A step is
a caption, optional shortcut chips, an optional `focus` rect, and a **burst**
(`frames` + `act`) rather than a still, so the shot contains real motion — the pointer
moves, panels respond, tabs open. `before` puts the app in the state the shot needs;
`after` puts it back.

## The timetable

Every step is logged while it is captured: a `step` event when it begins, and explicit
`markGuide("interaction" | "success", label)` calls inside `before`/`act` when something
meaningful happens. `captureChapter` writes these with each step's wall-clock span;
`merge-manual.mjs` folds them into a capture-independent **`at` fraction** (0–1 inside
the step). The film maps that fraction onto the step's edited length, so a re-capture with
different timing does not churn the committed manifest.

The timetable drives everything that must line up with the picture:

- an **interaction** → a click sound and a cursor ripple at that frame;
- a **success** → a ding;
- the same fractions place the caption's emphasis without hand-timing the edit.

Accents are **thinned, not sprayed**: `assignSpacedEvents` keeps the events a viewer can
hear as separate, dropping any two that land within ~1.25 s (a success wins over a nearby
click), so a minute of footage never machine-guns ticks.

## Film rules

- **Same window, same look.** Chapters are captured at a fixed window size and in Dark
  mode, on the example project (`analysis-example.heyl`) unless the chapter is about a
  different source. A step captured in another window (the shortcuts or log dialog)
  keeps its own viewport; the film uses each shot's geometry.
- **Bursts, not stills.** Each step captures a sequence of consecutive real states, so the
  film plays an interaction instead of faking a push-in.
- **Captions are the manual's words, shortened.** A step's duration is the longer of its
  intended `seconds` and its reading time (~2.7 words/s), so nothing flashes past.
- **Push in and spotlight.** `focus` names a rect recorded with the frame; the camera
  centres and enlarges it, and a spotlight dims the surroundings around a glowing outline.
  Full-width bands (Toolbar, Timeline) are not spotlit — the whole window already reads.
- **Cross-dissolve, never a dip to black.** Adjacent step sequences overlap by
  `STEP_OVERLAP` frames, so the outgoing and incoming framings dissolve into each other.
  The chapter's cover is fully lit from frame 0 (with the app logo) and only fades into
  the first step at its end.
- **The cursor is recorded, not faked.** Bursts sweep a real hover, and the manifest
  carries the pointer per frame; a step that does not hover one records none.
- **Shortcuts are chips, not prose.** Each step lists only the chords that belong to it.
- **System chrome is synthesized.** A webview capture cannot contain the macOS menu bar
  or a second window, so the film draws them: `menu` renders the bar and open dropdown
  (`MacMenuBar`), and `chrome: "mac"` puts a captured dialog inside a rounded window
  with traffic lights (`MacWindow`).
- **The cover carries the mark.** The title card is fully lit from frame 0 (no fade from
  black) and sets the app icon large in the bottom-right corner.
- **Every video ships its upload blurb.** `render:manual` writes `manual-<id>.txt` beside
  the video: the title, the chapter's promise and the website links, ready for Vimeo or
  YouTube.

## Soundtrack

One **agent per chapter** composes three fundsp synth graphs with the `audio-analysis`
skill, checked in beside the shots:

- `music.dot` — a stereo ambient bed for focus/learning (two `output` nodes, so the
  render is genuinely stereo);
- `click.dot` — a soft interaction tick;
- `ding.dot` — a bell-like success.

`npm run capture:manual-audio` parses each graph with `graph_from_dot`, renders it with
`render_synth` and writes it with `export_audio` (32-bit float WAV). The bed is rendered
longer than the chapter; the accents are placed from the timetable, and the film **fades
the bed out over its last ~2.4 s** so it never stops on a hard cut. One data-driven spec
(`tests/e2e/manual/audio/manual_audio.spec.ts`) renders every chapter directory that carries a
`music.dot`, so a new chapter is a folder drop rather than another near-duplicate spec.

If a chapter has no capture, `ManualGuide` renders an empty state naming
`npm run capture:manual-video`, so a fresh checkout never shows a broken frame. A chapter
with frames but no WAVs simply plays silent.

## Commands

```sh
npm run capture:manual-video   # WebdriverIO + the desktop app; frames + timetable
npm run capture:manual-audio   # render each chapter's synth graphs to WAV
cd video && npm run merge:manual
cd video && npm run dev        # preview HeroFilm, ManualGuide and every ManualChapter
cd video && npm run render:manual   # one output/manual/manual-<id>.mp4 + .txt per chapter
cd video && npm run render:manual -- --chapter=001   # just one chapter (`-- --webm` for VP9)
```

`render:manual` runs `stage:manual` first (npm's `prerender:manual` hook), which merges the
chapters and copies the PNGs, WAVs and `public/icon.png` into `public/manual/`. It renders
at **1920×1080** (`--scale=1.2` over the 1600×900 composition) and writes the
`manual-<id>.txt` upload blurb beside each video.

## Validation

- `npm run test:e2e:typecheck` covers the chapter specs and the capture helpers.
- `cd video && npx tsc --noEmit` covers the composition (it also needs a captured hero
  manifest, as `HeroFilm` always has).
- `npm run capture:manual-video` / `capture:manual-audio` are the real gates: they drive
  the app the way the manual describes and fail on a stale selector or a bad graph.

# Video how-to guide (M35.B)

The manual's chapters, replayed as a narrated video. The written manual stays the source
of truth; the film is another surface over the same app, captured the same way the
manual's screenshots are.

## Shape

```
e2e/manual/guide/001_shell.spec.ts … 011_errors.spec.ts   one spec per chapter (frames)
e2e/manual/audio/manual_audio.spec.ts                       one data-driven spec: every chapter's soundtrack
e2e/support/guideCapture.ts                               steps, bursts, timetable, chapter manifest
e2e/support/guideSession.ts                               shell prep + runChapter
e2e/support/manualAudio.ts                                render_synth -> export_audio
e2e/configs/manual-video.wdio.conf.ts                     npm run capture:manual-video
e2e/configs/manual-audio.wdio.conf.ts                     npm run capture:manual-audio
video/story-assets/manual/<id>/{music,click,ding}.dot      agent-composed synth graphs (committed)
video/src/manual/                                         Remotion ManualChapter compositions
video/scripts/merge-manual.mjs                            chapters -> one manifest
video/scripts/stage-manual.mjs                            manifest + PNGs -> public/manual
video/scripts/render-manual.mjs                           one video per chapter
```

A **chapter spec** is declarative: a title, a one-sentence promise, and steps. A step is
a caption, optional shortcut chips, an optional `focus` rect, and either a still (with a
cursor target) or a burst (`frames` + `act`). The step's `before` hook puts the app in
the state the shot needs; `after` puts it back.

`captureChapter` writes `video/story-assets/manual/<id>/shots/` and
`video/story-assets/manual/chapters/<id>.json` (both gitignored). `merge-manual.mjs`
sorts the chapters, strips capture-time bookkeeping and writes the committed
`story-assets/manual/manifest.json`; the Remotion composition imports that file.

Accents are **thinned, not sprayed**: `assignSpacedEvents` keeps the events a viewer can
hear as separate, dropping any two that land within ~1.25 s (a success wins over a nearby
click), so a minute of footage never machine-guns ticks.

## Film rules

- **Same window, same look.** Chapters are captured at a fixed window size and in Dark
  mode, on the example project (`analysis-example.heyl`) unless the chapter is about a
  different source. A step captured in another window (the shortcuts or log dialog)
  keeps its own viewport; the film uses each shot's geometry.
- **Captions are the manual's words, shortened.** A step's duration is the longer of its
  intended `seconds` and its reading time (~2.7 words/s), so nothing flashes past.
- **Push into the subject.** `focus` names a rect recorded with the frame (the activity
  bar, an analyzer panel, a popover); the camera centres and enlarges it. A step without
  a focus shows the whole window with a slow drift.
- **The cursor is recorded, not faked.** Bursts sweep a real hover (`heroHover`), and the
  manifest carries the pointer per frame.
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
(`e2e/manual/audio/manual_audio.spec.ts`) renders every chapter directory that carries a
`music.dot`, so a new chapter is a folder drop rather than another near-duplicate spec.

If a chapter has no capture, `ManualGuide` renders an empty state naming
`npm run capture:manual-video`, so a fresh checkout never shows a broken frame.

## Commands

```sh
npm run capture:manual-video   # WebdriverIO + the desktop app; writes per-chapter assets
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
- `npm run capture:manual-video` is the real gate: it drives the app the way the manual
  describes and fails on a stale selector.

# Video how-to guide (M35.B)

The manual's chapters, replayed as a narrated video. The written manual stays the source
of truth; the film is another surface over the same app, captured the same way the
manual's screenshots are.

## Shape

```
e2e/manual/guide/001_shell.spec.ts … 011_errors.spec.ts   one spec per chapter
e2e/support/guideCapture.ts                               steps, shots, chapter manifest
e2e/support/guideSession.ts                               shell prep + runChapter
manual-video.wdio.conf.ts                                 npm run capture:manual-video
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

If a chapter has no capture, `ManualGuide` renders an empty state naming
`npm run capture:manual-video`, so a fresh checkout never shows a broken frame.

## Commands

```sh
npm run capture:manual-video   # WebdriverIO + the desktop app; writes per-chapter assets
cd video && npm run merge:manual
cd video && npm run dev        # preview HeroFilm, ManualGuide and every ManualChapter
cd video && npm run render:manual   # one output/manual/manual-<id>.mp4 per chapter
cd video && npm run render:manual -- --chapter=001   # just one chapter (`-- --webm` for VP9)
```

## Validation

- `npm run test:e2e:typecheck` covers the chapter specs and the capture helpers.
- `cd video && npx tsc --noEmit` covers the composition (it also needs a captured hero
  manifest, as `HeroFilm` always has).
- `npm run capture:manual-video` is the real gate: it drives the app the way the manual
  describes and fails on a stale selector.

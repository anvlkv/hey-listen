# Landing

The public landing and the published manual, built with Astro and Solid islands.
GitHub Pages serves `landing/dist` under `/hey-listen/`.

## Commands

```sh
npm run dev:landing      # sync screenshots + astro dev
npm run check:landing    # sync + astro check (types and .astro diagnostics)
npm run build:landing    # sync + astro build → landing/dist
npm run preview:landing  # serve the build locally
npm run help             # build the in-app manual → ../public/help
```

`npm run help` (from the repository root) is the in-app **Help → Hey Listen Manual**
window: the same chapters with docs-only chrome, rooted at `/help/` and bundled with the
app. `npm run dev` / `npm run build` refresh it only when the manual or this project
changed (`scripts/build-help.mjs --if-needed`).

## What comes from the repository

| Source | Where it appears |
| --- | --- |
| `docs/manual/{locale}/*.md` | `/{locale}/docs/` pages, sidebar and pager |
| `docs/manual/en/audio-analysis/` | `/{locale}/docs/audio-analysis/` under `en` (English-only agent reference) |
| `landing/src/lib/videos.ts` | the chapter film above each `/docs/` page |
| `docs/manual/assets/*.png` | English screenshots, copied to `public/manual-assets/` by `scripts/sync-assets.mjs` |
| `docs/manual/assets/{locale}/*.png` | localized manual captures, copied under `public/manual-assets/{locale}/` |
| `docs/manual/assets/{locale}/004-filter.png` | the graphs feature image on the landing (English fallback when uncaptured) |
| `video/` (Remotion) | the film embedded from Vimeo; `npm run render:hero` is the source render |
| running app captures | `public/images/analyzers/`, `sources/`, `export-popover.png` (English) and `public/images/{locale}/…` |
| `docs/development/000_roadmap.md` | `/{locale}/roadmap/` timeline |
| `ACKNOWLEDGEMENTS.md` | `/{locale}/acknowledgements/` |
| `package.json` | the download version |
| OpenSSF Scorecard API (fetched at build time) | the security score and each check's explanation after the download section; the `Scorecard` workflow publishes it |

`public/manual-assets/` is generated and git-ignored. `scripts/sync-assets.mjs`
runs before `dev` and `build`, so a fresh checkout needs no extra step.

The analyzer, source and export images under `public/images/` are element crops
from the running app. Regenerate them with `npm run capture:landing` (needs the
release binary and WebDriver, like the manual captures). Both capture commands loop
over every locale in `src/i18n/locales.ts`; English stays at the existing root paths
and each other locale writes its own subdirectory. Until a locale has been captured,
the site serves the English image.

## Hero film

The landing embeds the film from Vimeo (`1250801590`) rather than shipping the
file: it autoplays muted on a loop (`HeroVideo.tsx`) and keeps its controls, so a
visitor can unmute it at any point.

The film itself is produced in the `video/` Remotion project — see
`video/README.md` for the edit, the capture manifest and the per-file layout:

```sh
cd video && npm run dev           # preview HeroFilm
cd video && npm run render:hero   # render to video/output/hero/ (upload source)
```

The music is Grieg's *Holberg Suite — Praeludium* (CC BY-SA 3.0), credited under the
film.

## Chapter films

Every manual chapter has its own walkthrough film (`docs/manual/` → one video per
chapter). `DocsLayout` puts it above the chapter text from the map in
`src/lib/videos.ts` — chapter number → Vimeo id and runtime — so adding or
replacing a chapter film is a one-line edit there, never a page edit. Nothing
autoplays: the films carry a soundtrack, and the frame is the player's own poster.

The in-app manual (`npm run help`) deliberately embeds none of them: it is the
offline copy and must not reach for Vimeo.

## Notes

- Every page lives under `/{locale}/` (all locales in `src/i18n/locales.ts`); `/` redirects to
  `/en/`.
  `scripts/check-i18n.mjs` verifies the UI dictionaries, the manual trees and the
  `locales.ts` copy.
- The deployment base is `/hey-listen`; internal links go through `src/lib/site.ts` and
  `src/lib/i18n.ts`. The help build uses `/help` and the manual tree under
  `/help/{locale}/docs/`, with `src/layouts/HelpLayout.astro` instead of the landing
  chrome (`PUBLIC_HELP=1`).
- `scripts/astro.mjs` disables Astro telemetry so builds work in CI and in a sandbox.
- The manual link rewriter falls back to the chapter with the same number when a
  `.md` link names a file that is being renamed.
- The landing uses captured app screenshots only, never exported charts.

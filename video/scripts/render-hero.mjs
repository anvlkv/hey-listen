// Renders the landing **hero film** from the captured manifest.
//
// The composition is `HeroFilm` in `src/Root.tsx`; this script renders it at 1920x1080
// (`--scale=1.2` over the 1600x900 composition) to `video/output/hero/hero.mp4`, writes a
// VP9 `hero.webm` unless `--mp4-only` is passed, and drops `hero.txt` beside them: the
// title, the one-paragraph description and the site links a Vimeo/YouTube upload wants.
//
// The landing embeds the film from Vimeo, so `output/` is the deliverable rather than
// `landing/public/media/` (which stays build output).
//
// Usage: npm run render:hero [-- --mp4-only]
//        node scripts/render-hero.mjs --skip-render   (rewrite the blurb from an existing render)

import {execFileSync} from "node:child_process";
import {existsSync} from "node:fs";
import {mkdir, writeFile} from "node:fs/promises";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const media = resolve(root, "output", "hero");
await mkdir(media, {recursive: true});

/** Where the upload points a viewer who wants the app, and the written guide. */
const SITE_URL = "https://anvlkv.github.io/hey-listen/";
const MANUAL_URL = `${SITE_URL}docs/`;

/** 1600x900 authored; 1.2 is the 1920x1080 deliverable. */
const OUTPUT_SCALE = "1.2";

// `@remotion/cli` may be hoisted to the repo root (npm workspaces) or live here.
const candidates = [
  join(root, "node_modules", ".bin", "remotion"),
  join(root, "..", "node_modules", ".bin", "remotion"),
];
const bin = candidates.find((path) => existsSync(path)) ?? "remotion";

const formats = [["mp4", []]];
if (!process.argv.includes("--mp4-only")) formats.push(["webm", ["--codec", "vp9"]]);

if (!process.argv.includes("--skip-render")) {
  for (const [extension, extra] of formats) {
    const output = join(media, `hero.${extension}`);
    console.log(`[render-hero] HeroFilm -> ${output}`);
    execFileSync(
      bin,
      [
        "render",
        "src/index.ts",
        "HeroFilm",
        output,
        `--scale=${OUTPUT_SCALE}`,
        ...extra,
        "--overwrite",
      ],
      {cwd: root, stdio: "inherit"},
    );
  }
}

const description = [
  "Hey Listen — the hero film",
  "",
  "One 31.2 s pass through a real analysis session: open a track, read the spectral " +
    "centroid, pin the loop, compare a rejected take, shape a filter graph, export the " +
    "data, and hand the app to an agent over MCP.",
  "",
  `Hey Listen: ${SITE_URL}`,
  `Written guide: ${MANUAL_URL}`,
].join("\n");
await writeFile(join(media, "hero.txt"), `${description}\n`);

console.log(`[render-hero] rendered -> ${media}`);

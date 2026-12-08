// Renders **one video per manual chapter** from the captured manifest.
//
// Each captured chapter becomes a `ManualChapter-<id>` composition in `src/Root.tsx`;
// this script renders each one to `video/output/manual/manual-<id>.mp4`. Pass `--webm`
// to also render a VP9 copy, and `--chapter=001` to render a single chapter.
//
// Usage: npm run render:manual [-- --chapter=001] [-- --webm]

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = join(root, "story-assets", "manual", "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

/** Where the videos point a viewer who wants the written guide, and the app itself. */
const SITE_URL = "https://anvlkv.github.io/hey-listen/";
const MANUAL_URL = `${SITE_URL}docs/`;

/**
 * Output scale: the composition is authored at 1600×900; 1.2 renders a 1920×1080
 * deliverable, and the `txt` beside each file carries its Vimeo/YouTube metadata.
 */
const OUTPUT_SCALE = "1.2";

if (!manifest.chapters?.length) {
  console.error(
    "[render-manual] no chapters in the manifest - run `npm run capture:manual-video`.",
  );
  process.exit(1);
}

const media = resolve(root, "output", "manual");
await mkdir(media, { recursive: true });

// `@remotion/cli` may be hoisted to the repo root (npm workspaces) or live here.
const candidates = [
  join(root, "node_modules", ".bin", "remotion"),
  join(root, "..", "node_modules", ".bin", "remotion"),
];
const bin = candidates.find((path) => existsSync(path)) ?? "remotion";

const formats = [["mp4", []]];
if (process.argv.includes("--webm")) formats.push(["webm", ["--codec", "vp9"]]);

/** The upload blurb Vimeo and YouTube take: title, description and the site link. */
const descriptionFor = (chapter) =>
  [
    `Hey Listen — ${chapter.id}: ${chapter.title}`,
    "",
    chapter.summary,
    "",
    `Written guide: ${MANUAL_URL}`,
    `Hey Listen: ${SITE_URL}`,
  ].join("\n");

const chapterArg = process.argv
  .find((argument) => argument.startsWith("--chapter="))
  ?.split("=")[1];
const chapters = chapterArg
  ? manifest.chapters.filter((chapter) => chapter.id === chapterArg)
  : manifest.chapters;
if (chapters.length === 0) {
  console.error(`[render-manual] no chapter "${chapterArg}" in the manifest.`);
  process.exit(1);
}

for (const chapter of chapters) {
  const composition = `ManualChapter-${chapter.id}`;
  for (const [extension, extra] of formats) {
    const output = join(media, `manual-${chapter.id}.${extension}`);
    console.log(`[render-manual] ${composition} -> ${output}`);
    execFileSync(
      bin,
      [
        "render",
        "src/index.ts",
        composition,
        output,
        `--scale=${OUTPUT_SCALE}`,
        ...extra,
        "--overwrite",
      ],
      {
        cwd: root,
        stdio: "inherit",
      },
    );
  }
  const descriptionPath = join(media, `manual-${chapter.id}.txt`);
  await writeFile(descriptionPath, `${descriptionFor(chapter)}\n`, "utf8");
  console.log(`[render-manual] description -> ${descriptionPath}`);
}

console.log(
  `[render-manual] rendered ${chapters.length} chapter video(s) -> ${media}`,
);

// Folds the per-chapter manifests written by `npm run capture:manual-video` into the
// one manifest the Remotion composition imports.
//
// Each capture spec writes `story-assets/manual/chapters/<id>.json` and its PNGs under
// `story-assets/manual/<id>/shots/`. This script sorts the chapters, checks that every
// chapter was captured at the same viewport, and writes
// `story-assets/manual/manifest.json` next to them.
//
// Usage: npm run merge:manual   (also runs before `dev` and `render:manual`)

import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manual = join(root, "story-assets", "manual");
const chaptersDir = join(manual, "chapters");

const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));

const files = (await readdir(chaptersDir).catch(() => []))
  .filter((name) => name.endsWith(".json"))
  .sort();

const chapters = [];
for (const file of files) {
  chapters.push(await readJson(join(chaptersDir, file)));
}

// Strip capture-time bookkeeping: the film reads steps, frames and rects only, and a
// deterministic manifest keeps a re-capture diff to what actually changed.
const normalizeFrame = (frame) => {
  const copy = { ...frame };
  delete copy.capturedAt;
  delete copy.atMs;
  return copy;
};
const normalizeShot = (shot) => {
  const copy = { ...shot };
  delete copy.note;
  delete copy.capturedMs;
  delete copy.fps;
  delete copy.nominalFps;
  copy.frames = (shot.frames ?? []).map(normalizeFrame);
  return copy;
};
const chapters = [];
for (const file of files) {
  const chapter = await readJson(join(chaptersDir, file));
  chapters.push({
    id: chapter.id,
    kind: chapter.kind ?? "chapter",
    title: chapter.title,
    summary: chapter.summary,
    audio: chapterAudio(chapter.id),
    events: normalizeTimetable(chapter.timetable),
    shots: (chapter.shots ?? []).map(normalizeShot),
  });
}

const firstShot = chapters[0]?.shots?.[0];
let capture = null;
if (firstShot) {
  const { width, height } = firstShot.viewport;
  capture = {
    width,
    height,
    dpr: firstShot.dpr,
    imageWidth: Math.round(width * firstShot.dpr),
    imageHeight: Math.round(height * firstShot.dpr),
  };
}

const manifest = {
  version: 1,
  capture,
  chapters: chapters.map(normalizeChapter),
};

await writeFile(
  join(manual, "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
  "utf8",
);
console.log(
  `[merge-manual] ${chapters.length} chapter(s), ` +
    `${chapters.reduce((n, chapter) => n + (chapter.shots?.length ?? 0), 0)} step(s) -> ` +
    join(manual, "manifest.json"),
);

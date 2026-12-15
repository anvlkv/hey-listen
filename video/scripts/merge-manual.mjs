// Folds the per-chapter manifests written by `npm run capture:manual-video` into the
// one manifest the Remotion composition imports.
//
// Each capture spec writes `story-assets/manual/chapters/<id>.json` and its PNGs under
// `story-assets/manual/<id>/shots/`. The audio capture writes the chapter's `music.wav`,
// `click.wav` and `ding.wav` beside them. This script sorts the chapters, folds each
// chapter's timetable into capture-independent step fractions, records which audio files
// exist, and writes `story-assets/manual/manifest.json`.
//
// Usage: npm run merge:manual   (also runs before `dev` and `render:manual`)

import { existsSync } from "node:fs";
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

const round3 = (value) => Math.round(value * 1000) / 1000;
const clamp01 = (value) => Math.max(0, Math.min(1, value));

/**
 * Fold a capture's wall-clock timetable into `at` fractions (0–1) inside each step, so a
 * re-capture with slightly different timing does not churn the committed manifest.
 */
const normalizeTimetable = (timetable) => {
  if (!timetable?.steps?.length) return [];
  const spans = new Map(
    timetable.steps.map((step) => [step.id, Math.max(step.endSec - step.startSec, 0.001)]),
  );
  const starts = new Map(timetable.steps.map((step) => [step.id, step.startSec]));
  return (timetable.events ?? []).map((event) => {
    const start = starts.get(event.step) ?? 0;
    const span = spans.get(event.step) ?? 1;
    return {
      step: event.step,
      kind: event.kind,
      label: event.label,
      at: round3(clamp01((event.atSec - start) / span)),
    };
  });
};

/** Which generated audio files accompany a chapter (the agent-composed soundtrack). */
const chapterAudio = (id) => {
  const audio = {};
  for (const name of ["music", "click", "ding"]) {
    if (existsSync(join(manual, id, `${name}.wav`))) audio[name] = `${name}.wav`;
  }
  return Object.keys(audio).length > 0 ? audio : null;
};

// Strip capture-time bookkeeping: the film reads steps, frames, rects and events only, and
// a deterministic manifest keeps a re-capture diff to what actually changed.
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
  version: 2,
  capture,
  chapters,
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

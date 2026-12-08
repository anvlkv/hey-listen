import { buildChapterScenes, type GuideScene } from "../manual/plan";
import { FPS, manifest } from "../manual/manifest";
import type { GuideChapter } from "../manual/manifest";

/**
 * The standalone tutorial's edit (M35.C).
 *
 * It is the same scene language as a chapter — a title card, then one scene per captured
 * step — with one addition: the film opens on its own **cover** (the chapter card scene,
 * drawn by `TutorialCard`) and closes on a **summary card**, so a three-minute film does
 * not stop dead on its last screenshot.
 */
export type TutorialScene =
  | GuideScene
  | { kind: "close"; from: number; durationInFrames: number };

/** The captured tutorial, when `npm run capture:tutorial` has run. */
export const tutorialChapter: GuideChapter | undefined = manifest.chapters.find(
  (chapter) => chapter.kind === "tutorial",
);

/** How many written chapters the tutorial follows (the count, never a literal). */
export const manualChapterCount = manifest.chapters.filter(
  (chapter) => chapter.kind === "chapter",
).length;

const CLOSE_SECONDS = 7;
/** The cover holds long enough to read the promise (a chapter card is only 4.6 s). */
const OPEN_SECONDS = 7.2;

/** The furthest frame any scene reaches (steps overlap, so durations do not add up). */
function endOf(scenes: { from: number; durationInFrames: number }[]): number {
  return scenes.reduce(
    (end, scene) => Math.max(end, scene.from + scene.durationInFrames),
    0,
  );
}

export function buildTutorialScenes(chapter: GuideChapter): TutorialScene[] {
  // `chapterTotal = 1`: the tutorial is not one of the numbered chapters.
  const scenes = buildChapterScenes(chapter, 0, 1);
  const openFrames = Math.round(OPEN_SECONDS * FPS);
  // Stretch the cover, and push every step back by the same amount so the cross-dissolve
  // between the cover and the first step is unchanged.
  const shift = openFrames - (scenes[0]?.durationInFrames ?? 0);
  const shifted = scenes.map((scene, index) =>
    index === 0
      ? { ...scene, durationInFrames: openFrames }
      : { ...scene, from: scene.from + shift },
  );
  return [
    ...shifted,
    {
      kind: "close",
      from: endOf(shifted),
      durationInFrames: Math.round(CLOSE_SECONDS * FPS),
    },
  ];
}

export function tutorialDurationInFrames(chapter: GuideChapter): number {
  return endOf(buildTutorialScenes(chapter));
}

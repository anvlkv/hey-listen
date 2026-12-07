import { FPS, manifest, type GuideChapter, type GuideShot } from "./manifest";

/**
 * The guide's edit: a title card per chapter, then one scene per captured step.
 *
 * A step's length is the longer of the capture's intended `seconds` and the time a
 * viewer needs to read its caption (about 2.7 words a second, plus a beat). Nothing is
 * timed to music: the guide is read at reading speed, chapter by chapter.
 */

const CARD_SECONDS = 3.6;
const MIN_STEP_SECONDS = 2.6;
const MAX_STEP_SECONDS = 12;

export type GuideScene =
  | {
      kind: "chapter";
      chapter: GuideChapter;
      chapterIndex: number;
      chapterTotal: number;
      from: number;
      durationInFrames: number;
    }
  | {
      kind: "step";
      chapter: GuideChapter;
      shot: GuideShot;
      stepIndex: number;
      stepTotal: number;
      from: number;
      durationInFrames: number;
    };

/** How long a caption takes to read, in seconds (clamped per step). */
export function readingSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return 1.1 + words / 2.7;
}

function stepSeconds(shot: GuideShot): number {
  const seconds = Math.max(
    shot.seconds || 0,
    readingSeconds(shot.caption),
    MIN_STEP_SECONDS,
  );
  return Math.min(seconds, MAX_STEP_SECONDS);
}

/** The scenes of one chapter, starting at frame 0 (a per-chapter video). */
export function buildChapterScenes(
  chapter: GuideChapter,
  chapterIndex: number,
  chapterTotal: number,
): GuideScene[] {
  const scenes: GuideScene[] = [];
  let from = 0;

  const cardFrames = Math.round(CARD_SECONDS * FPS);
  scenes.push({
    kind: "chapter",
    chapter,
    chapterIndex,
    chapterTotal,
    from,
    durationInFrames: cardFrames,
  });
  from += cardFrames;

  const stepTotal = chapter.shots.length;
  for (let stepIndex = 0; stepIndex < stepTotal; stepIndex++) {
    const shot = chapter.shots[stepIndex];
    const durationInFrames = Math.max(
      Math.round(MIN_STEP_SECONDS * FPS),
      Math.round(stepSeconds(shot) * FPS),
    );
    scenes.push({
      kind: "step",
      chapter,
      shot,
      stepIndex,
      stepTotal,
      from,
      durationInFrames,
    });
    from += durationInFrames;
  }
  return scenes;
}

/** Length of one chapter's video, in frames. */
export function chapterDurationInFrames(chapter: GuideChapter): number {
  return buildChapterScenes(chapter, 0, 1).reduce(
    (total, scene) => total + scene.durationInFrames,
    0,
  );
}

/** Flatten every chapter into an absolute-frame timeline (the combined preview). */
export function buildScenes(chapters: GuideChapter[]): GuideScene[] {
  const scenes: GuideScene[] = [];
  let offset = 0;
  for (let chapterIndex = 0; chapterIndex < chapters.length; chapterIndex++) {
    const local = buildChapterScenes(
      chapters[chapterIndex],
      chapterIndex,
      chapters.length,
    );
    for (const scene of local) {
      scene.from += offset;
      scenes.push(scene);
    }
    offset += local.reduce((total, scene) => total + scene.durationInFrames, 0);
  }
  return scenes;
}

export const SCENES = buildScenes(manifest.chapters);

export const GUIDE_DURATION_IN_FRAMES = Math.max(
  FPS * 3,
  SCENES.reduce((total, scene) => total + scene.durationInFrames, 0),
);

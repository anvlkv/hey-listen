import { FPS, manifest, type GuideChapter, type GuideShot } from "./manifest";

/**
 * The guide's edit: a title card per chapter, then one scene per captured step.
 *
 * A step's length is the longer of the capture's intended `seconds` and the time a
 * viewer needs to read its caption (about 2.7 words a second, plus a beat). Nothing is
 * timed to music: the guide is read at reading speed, chapter by chapter.
 */

const CARD_SECONDS = 4.6;
const MIN_STEP_SECONDS = 2.6;
const MAX_STEP_SECONDS = 12;

/**
 * Frames each step's sequence overlaps the one after it, so adjacent framings
 * **cross-dissolve** instead of both fading to the backdrop (a black flash at every cut).
 */
const STEP_OVERLAP = 12;

/** One interaction/success placed on the step's edited timeline. */
export type GuideStepEvent = {
  /** Frame inside the step (the step starts at frame 0 of its own sequence). */
  frame: number;
  kind: "interaction" | "success";
  label: string;
};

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
      /** Clicks and dings the capture logged for this step, on its edited timeline. */
      events: GuideStepEvent[];
    };

/** Map a chapter's `at` fractions onto one step's edited length. */
function stepEvents(
  chapter: GuideChapter,
  shotId: string,
  durationInFrames: number,
): GuideStepEvent[] {
  return (chapter.events ?? [])
    .filter((event) => event.step === shotId && event.kind !== "step")
    .map((event) => ({
      frame: Math.max(
        0,
        Math.min(durationInFrames - 1, Math.round(event.at * durationInFrames)),
      ),
      kind: event.kind as "interaction" | "success",
      label: event.label,
    }));
}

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
  // The first step starts before the card ends, so the two cross-dissolve.
  from = cardFrames - STEP_OVERLAP;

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
      events: stepEvents(chapter, shot.id, durationInFrames),
    });
    from += durationInFrames - STEP_OVERLAP;
  }
  return scenes;
}

/** The end of a scene list, in frames (overlapping starts mean durations do not add up). */
export function scenesEndInFrames(scenes: GuideScene[]): number {
  return scenes.reduce(
    (end, scene) => Math.max(end, scene.from + scene.durationInFrames),
    0,
  );
}

/** Length of one chapter's video, in frames. */
export function chapterDurationInFrames(chapter: GuideChapter): number {
  return scenesEndInFrames(buildChapterScenes(chapter, 0, 1));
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
    offset += scenesEndInFrames(local);
  }
  return scenes;
}

export const SCENES = buildScenes(manifest.chapters);

export const GUIDE_DURATION_IN_FRAMES = Math.max(
  FPS * 3,
  scenesEndInFrames(SCENES),
);

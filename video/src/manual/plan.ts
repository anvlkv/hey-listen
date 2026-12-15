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

/**
 * The smallest gap between two accents, in seconds. The capture logs every click and
 * success, but a minute of footage should not machine-gun ticks: neighbouring accents
 * this close are thinned to one.
 */
const MIN_ACCENT_GAP_SECONDS = 1.25;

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
type TimedEvent = {
  sceneIndex: number;
  frame: number;
  absFrame: number;
  kind: "interaction" | "success";
  label: string;
};

/**
 * Place the chapter's interactions and successes on the edited timeline, thinning accents
 * that would land too close together (across step boundaries too, since steps overlap).
 *
 * The capture logs every meaningful click and success; the film keeps the ones a viewer can
 * hear as separate events. When a success and an interaction collide, the success wins — a
 * ding marks the point of the step.
 */
function assignSpacedEvents(chapter: GuideChapter, scenes: GuideScene[]): void {
  const gap = Math.round(MIN_ACCENT_GAP_SECONDS * FPS);
  const timed: TimedEvent[] = [];
  scenes.forEach((scene, sceneIndex) => {
    if (scene.kind !== "step") return;
    for (const event of chapter.events ?? []) {
      if (event.step !== scene.shot.id || event.kind === "step") continue;
      const frame = Math.max(
        0,
        Math.min(
          scene.durationInFrames - 1,
          Math.round(event.at * scene.durationInFrames),
        ),
      );
      timed.push({
        sceneIndex,
        frame,
        absFrame: scene.from + frame,
        kind: event.kind as "interaction" | "success",
        label: event.label,
      });
    }
  });

  timed.sort((a, b) => a.absFrame - b.absFrame);
  const kept: TimedEvent[] = [];
  for (const event of timed) {
    const previous = kept[kept.length - 1];
    if (!previous || event.absFrame - previous.absFrame >= gap) {
      kept.push(event);
    } else if (event.kind === "success" && previous.kind === "interaction") {
      // Replace a nearby click with the success it was leading to.
      kept[kept.length - 1] = event;
    }
  }

  for (const event of kept) {
    const scene = scenes[event.sceneIndex];
    if (scene.kind === "step") {
      scene.events.push({ frame: event.frame, kind: event.kind, label: event.label });
    }
  }
  for (const scene of scenes) {
    if (scene.kind === "step") scene.events.sort((a, b) => a.frame - b.frame);
  }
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
      events: [],
    });
    from += durationInFrames - STEP_OVERLAP;
  }
  assignSpacedEvents(chapter, scenes);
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

/** The numbered manual chapters (the tutorial is its own film, not a chapter). */
export const CHAPTERS = manifest.chapters.filter((chapter) => chapter.kind === "chapter");

export const SCENES = buildScenes(CHAPTERS);

export const GUIDE_DURATION_IN_FRAMES = Math.max(
  FPS * 3,
  scenesEndInFrames(SCENES),
);

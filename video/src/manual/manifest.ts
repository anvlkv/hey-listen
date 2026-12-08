import raw from "../../story-assets/manual/manifest.json";
import {
  burstProgress,
  cursorPoint as sharedCursorPoint,
  type CursorPoint,
} from "../shared/geometry";

/**
 * The manual video guide's manifest (M35.B).
 *
 * Each chapter is captured at the same viewport; the film maps the capture's
 * **normalized** rects and cursor points onto `APP_W` × the shot's own height (the
 * screenshot drawn at frame width), never onto the PNG's device pixels. `focus` names a
 * rect recorded with the step, and the film pushes into it so the caption's subject is
 * readable.
 */

export type Rect = { x: number; y: number; width: number; height: number };

export type GuideFrame = {
  /** Path relative to the chapter directory (`shots/…`). */
  image: string;
  imageSize: { width: number; height: number };
  atMs: number;
  rects: Record<string, Rect>;
  cursor?: CursorPoint;
};

export type GuideMenu = {
  menu: string;
  items: string[];
  selected: string;
};

/** One logged interaction/success, timed as a fraction (0–1) inside its step. */
export type GuideEvent = {
  step: string;
  kind: "step" | "interaction" | "success";
  label: string;
  at: number;
};

/** The chapter's generated soundtrack files (present once the audio capture ran). */
export type GuideAudio = {
  music?: string;
  click?: string;
  ding?: string;
};

export type GuideShot = {
  id: string;
  kind: "still" | "burst";
  theme: "dark" | "light";
  caption: string;
  shortcut?: string[];
  focus?: string;
  /** Draw the captured window inside synthesized macOS window chrome. */
  chrome?: "mac";
  chromeTitle?: string;
  /** Draw a synthesized macOS menu bar + dropdown over the app. */
  menu?: GuideMenu;
  /** The window this shot was captured in (a popout or dialog can differ). */
  viewport: { width: number; height: number };
  dpr: number;
  /** Retimed length of the shot on the film timeline. */
  seconds: number;
  frames: GuideFrame[];
};

export type GuideChapter = {
  id: string;
  /** A manual chapter, or the one standalone tutorial film. */
  kind: "chapter" | "tutorial";
  title: string;
  summary: string;
  /** The agent-composed soundtrack, when the audio capture has run. */
  audio?: GuideAudio | null;
  /** Every interaction and success, as an `at` fraction inside its step. */
  events?: GuideEvent[];
  shots: GuideShot[];
};

export type GuideManifest = {
  version: number;
  capture: { width: number; height: number; dpr: number } | null;
  chapters: GuideChapter[];
};

export const manifest = raw as unknown as GuideManifest;

export const FILM_W = 1600;
export const FILM_H = 900;
export const FPS = 30;

const first = manifest.chapters[0]?.shots[0];
const fallback = first?.viewport ?? { width: 1440, height: 900 };

/** App content width in composition px: every screenshot is drawn to this width. */
export const APP_W = FILM_W;

/** App content height for one shot, from the **window it was captured in**. */
export const shotHeight = (shot: GuideShot): number =>
  (APP_W * (shot.viewport?.height ?? fallback.height)) /
  (shot.viewport?.width ?? fallback.width);

export const shotSrc = (chapterId: string, image: string) =>
  `manual/${chapterId}/${image}`;

/** A chapter's soundtrack file, staged under `public/manual/<id>/`. */
export const chapterAudioSrc = (chapterId: string, file: string) =>
  `manual/${chapterId}/${file}`;

/** Cursor position in app px for a fractional frame of a shot. */
export const cursorPoint = (
  shot: GuideShot,
  progress: number,
  appHeight: number,
) => sharedCursorPoint(shot, progress, APP_W, appHeight);

export { burstProgress };

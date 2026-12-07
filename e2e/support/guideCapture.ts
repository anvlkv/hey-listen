/**
 * Capture primitives for the **manual video guide** (M35.B).
 *
 * The hero film records stills and interaction bursts; the guide reuses those exact
 * primitives but hangs a **caption**, an optional **focus rect** and the **shortcut
 * chips** off every step. Each manual chapter becomes its own spec, its own directory
 * and its own manifest file, so a chapter can be re-recorded alone and the Remotion
 * composition can be built from whatever chapters exist.
 *
 * A step is one screen of the guide: the app state after `before` (if any), the frame(s)
 * captured by the still or burst, and the words that explain it. `focus` names a rect
 * recorded on the frame (the chapter spec supplies it in `extraRects`), which the film
 * uses to push into the region the caption is talking about.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  captureHeroBurst,
  captureHeroShot,
  clearRecordedCursor,
  type CursorTarget,
  type HeroShot,
} from "./heroCapture.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** `video/story-assets/manual` — the committed source of truth for the guide. */
export const GUIDE_DIR = path.resolve(HERE, "..", "..", "video", "story-assets", "manual");

/** A synthesized macOS menu the step is talking about. */
export interface GuideMenu {
  /** The menu bar's menu name, e.g. `File`. */
  menu: string;
  /** Every item in the open dropdown, top to bottom. */
  items: string[];
  /** The item to highlight. */
  selected: string;
}

/** One step of a chapter, as the spec drives it. */
export interface GuideStep {
  /** Shot id, unique inside the chapter directory. */
  id: string;
  /** The explanatory line shown under the app while this shot holds. */
  caption: string;
  /** Keyboard chords worth showing as chips for this step. */
  shortcut?: string[];
  /** A rect name from the frame to push into (see `extraRects`). */
  focus?: string;
  /** Draw the captured window inside synthesized macOS window chrome. */
  chrome?: "mac";
  /** The title shown in that window's title bar. */
  chromeTitle?: string;
  /** Draw a synthesized macOS menu bar + dropdown over this step. */
  menu?: GuideMenu;
  /** Extra `name → selector` rects to record with this step's frames. */
  extraRects?: Record<string, string>;
  /** Minimum on-screen seconds; the film lengthens it to fit the caption. */
  seconds?: number;
  /** Hover this element before a still, so the frame carries a cursor. */
  cursor?: CursorTarget;
  /** Settle time before a still (ms). */
  settleMs?: number;
  /** Frames to capture; when set the step is a burst and `act` drives it. */
  frames?: number;
  intervalMs?: number;
  /** The interaction to drive before frame `index` (a burst). */
  act?: (index: number, total: number) => Promise<void>;
  /** Run before the step's capture (open a tab, show a rail). */
  before?: () => Promise<void>;
  /** Run after the step's capture (close a popover, restore a window). */
  after?: () => Promise<void>;
}

export interface GuideChapter {
  /** The manual chapter number, e.g. `001`. */
  id: string;
  title: string;
  /** The chapter's one-sentence promise, shown on its title card. */
  summary: string;
  steps: GuideStep[];
}

/** A captured step: the hero shot plus the guide's own metadata. */
export interface GuideShot extends HeroShot {
  caption: string;
  shortcut?: string[];
  focus?: string;
  chrome?: "mac";
  chromeTitle?: string;
  menu?: GuideMenu;
}

export interface GuideChapterManifest {
  version: 1;
  id: string;
  title: string;
  summary: string;
  shots: GuideShot[];
}

/**
 * Capture every step of `chapter` into `<dir>/<id>/shots/` and write
 * `<dir>/chapters/<id>.json`.
 *
 * The caller owns the app state: `runChapter` (in `guideSession.ts`) prepares the shell
 * and the project, and each step's `before` hook opens whatever it needs.
 */
export async function captureChapter(
  chapter: GuideChapter,
  dir: string = GUIDE_DIR,
): Promise<GuideChapterManifest> {
  const chapterDir = path.join(dir, chapter.id);
  await mkdir(path.join(chapterDir, "shots"), { recursive: true });
  await mkdir(path.join(dir, "chapters"), { recursive: true });

  const shots: GuideShot[] = [];
  for (const step of chapter.steps) {
    await step.before?.();
    // A step with no hover must not inherit the previous step's pointer.
    clearRecordedCursor();
    const common = {
      id: step.id,
      theme: "dark" as const,
      note: step.caption,
      seconds: step.seconds,
      extraRects: step.extraRects,
    };
    const shot = step.act
      ? await captureHeroBurst(chapterDir, {
          ...common,
          frames: step.frames ?? 10,
          intervalMs: step.intervalMs ?? 20,
          act: step.act,
        })
      : await captureHeroShot(chapterDir, {
          ...common,
          cursor: step.cursor,
          settleMs: step.settleMs,
        });
    shots.push({
      ...shot,
      caption: step.caption,
      ...(step.shortcut ? { shortcut: step.shortcut } : {}),
      ...(step.focus ? { focus: step.focus } : {}),
      ...(step.chrome ? { chrome: step.chrome } : {}),
      ...(step.chromeTitle ? { chromeTitle: step.chromeTitle } : {}),
      ...(step.menu ? { menu: step.menu } : {}),
    });
    await step.after?.();
  }

  const manifest: GuideChapterManifest = {
    version: 1,
    id: chapter.id,
    title: chapter.title,
    summary: chapter.summary,
    shots,
  };
  await writeFile(
    path.join(dir, "chapters", `${chapter.id}.json`),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );
  return manifest;
}

/**
 * Build the shell rects a step usually wants on top of the shared base set.
 *
 * The hero frame already records the fixed regions and the analyzer panel; the guide
 * adds the popovers and graph chrome it pushes into, keyed by the names its `focus`
 * field uses.
 */
export function guideRects(extra: Record<string, string> = {}): Record<string, string> {
  return {
    "popover.panel": ".pop-panel",
    "popover.about": ".pop-panel-about",
    "popover.export": ".pop-panel-export",
    "popover.menu": ".reframe-menu",
    "graph.palette": ".graph-palette",
    ...extra,
  };
}

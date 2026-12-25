/**
 * Session helpers for the **manual video guide** chapters (M35.B).
 *
 * One spec per manual chapter calls `runChapter`: it prepares the same shell every
 * chapter assumes (100 % UI scale, the dark look, `main`, no open tabs, no stray
 * windows), opens the example project, captures the chapter's steps, then cleans up.
 *
 * The example project is the manual's own subject — the 31.2 s Grieg loop with its
 * annotations — so the video shows the same numbers the written chapter describes.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

import { newEmptyProject, waitForApp, waitForShell } from "./app.ts";
import { closeAllTabs } from "./tabs.ts";
import { dismissPopovers } from "./popups.ts";
import { mockReturn, menuAction } from "./ipc.ts";
import { waitForSourceLoaded } from "./source.ts";
import { closeWindowsMatching } from "./windows.ts";
import { pinUiScale, setThemeMode } from "./hero.ts";
import { captureChapter, type GuideChapter } from "./guideCapture.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STORY = path.resolve(HERE, "..", "..", "..", "video", "story-assets");

/** The recording every chapter is illustrated with. */
export const EXAMPLE_PROJECT = path.join(STORY, "analysis-example.heyl");
/**
 * The advanced-analysis tutorial's project: the bird recording with its multi-output
 * filter graph and the call-band analysis graph already saved (`bird-analysis.dot`).
 */
export const ADVANCED_PROJECT = path.join(STORY, "advanced-example.heyl");
/** The shorter project the comparison chapter opens in a second window. */
export const REFERENCE_PROJECT = path.join(STORY, "testdrive-melody.heyl");
/** The original audio, for chapters that start from a file instead of a project. */
export const EXAMPLE_AUDIO = path.join(STORY, "Grieg_Holberg_Suite_1_Praeludium.ogg");

/** The window size the guide is recorded at; the manifest stores the real viewport. */
const GUIDE_WINDOW = { width: 1440, height: 940 };

/** Every transient window the guide may open, so a chapter starts clean. */
const TRANSIENT_WINDOWS = /^(popout|compare|project|shortcuts|log)-\d+$/;

/**
 * Bring the shell to the state every chapter assumes: 100 % UI scale, the dark look,
 * `main`, no open tabs, no stray windows, and an **empty project**.
 *
 * The empty project matters beyond cleanliness: every chapter's setup opens the example
 * project with `openProject`, which waits for the Timeline to show a source. If a source
 * from the previous chapter were still loaded, that wait would pass immediately and the
 * chapter's first `openTool` could race the incoming project's saved-layout restore (the
 * restore then replaces the tool tab it just opened). Clearing first makes the wait real.
 *
 * `setThemeMode("Dark")` is the only appearance choice the guide makes: the theme's own
 * palette is what the user sees, and a fixed mode keeps every chapter's frames alike.
 */
export async function prepareGuide(): Promise<void> {
  await waitForApp();
  await browser.tauri.switchWindow("main");
  await mockReturn("confirm", true);
  await pinUiScale();
  await browser.setWindowSize(GUIDE_WINDOW.width, GUIDE_WINDOW.height).catch(() => {});
  await browser.pause(300);
  await closeWindowsMatching(TRANSIENT_WINDOWS).catch(() => {});
  await browser.tauri.switchWindow("main");
  await waitForShell();
  await setThemeMode("Dark");
  await dismissPopovers();
  await closeAllTabs();
  await newEmptyProject();
}

/** Open a saved project through File → Open and wait for its source to settle. */
export async function openProject(file: string): Promise<void> {
  await mockReturn("pick_project_open_path", file);
  await menuAction("open");
  await waitForSourceLoaded(120_000);
}

/** Open the manual's example project. */
export async function openExampleProject(): Promise<void> {
  await openProject(EXAMPLE_PROJECT);
}

/** Open the advanced-analysis tutorial's project. */
export async function openAdvancedProject(): Promise<void> {
  await openProject(ADVANCED_PROJECT);
}

export interface ChapterRun {
  /** Prepare the source/tabs this chapter starts from. */
  setup?: () => Promise<void>;
  /** Close windows or restore state the chapter opened (runs even after a failure). */
  teardown?: () => Promise<void>;
}

/**
 * Prepare the shell, apply `setup`, capture the chapter and clean up.
 *
 * Capturing writes `video/story-assets/manual/<id>/shots/` and
 * `video/story-assets/manual/chapters/<id>.json`; `merge-manual.mjs` folds the chapter
 * files into the manifest the film reads.
 */
export async function runChapter(chapter: GuideChapter, run: ChapterRun = {}): Promise<void> {
  await prepareGuide();
  try {
    await run.setup?.();
    await captureChapter(chapter);
  } finally {
    await run.teardown?.().catch(() => {});
    await closeWindowsMatching(TRANSIENT_WINDOWS).catch(() => {});
    await browser.tauri.switchWindow("main").catch(() => {});
  }
}

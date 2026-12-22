/**
 * Manual video guide — **audio capture** for every chapter.
 *
 * Each chapter has three agent-composed fundsp graphs beside its shots:
 * `music.dot` (the stereo focus bed), `click.dot` (a soft tick) and `ding.dot` (a success
 * bell). This spec discovers every chapter directory that carries a `music.dot` and turns
 * those graphs into WAVs with the app's own engine, so the film's soundtrack is the same
 * product the rest of the app uses.
 *
 * One spec, every chapter: the graphs are the per-chapter deliverable, and a data-driven
 * run keeps a new chapter a folder-drop rather than another near-duplicate spec.
 */
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { waitForApp, waitForShell } from "../../support/app.ts";
import { mockReturn } from "../../support/ipc.ts";
import { chaptersWithSoundtrack, renderChapterSoundtrack } from "../../support/manualAudio.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** `video/story-assets/manual` — graphs in, WAVs out, next to each chapter's shots. */
const GUIDE_DIR = path.resolve(HERE, "..", "..", "..", "..", "video", "story-assets", "manual");

/**
 * How long each film's ambient bed is rendered, in seconds.
 *
 * A chapter is well under a minute; the long tutorial runs past three, so its bed is
 * rendered once for the whole film rather than looped short. `HEYLISTEN_AUDIO_CHAPTER`
 * (a directory name) renders one film while iterating.
 */
const MUSIC_SECONDS: Record<string, number> = { tutorial: 210 };

describe("Manual guide audio", () => {
  it("renders every film's soundtrack", async () => {
    await waitForApp();
    await browser.tauri.switchWindow("main");
    await mockReturn("confirm", true);
    await waitForShell();

    const only = process.env.HEYLISTEN_AUDIO_CHAPTER;
    const chapters = (await chaptersWithSoundtrack(GUIDE_DIR)).filter(
      (dir) => !only || path.basename(dir) === only,
    );
    if (chapters.length === 0) {
      throw new Error(`no soundtracks under ${GUIDE_DIR}${only ? ` for "${only}"` : ""}`);
    }
    for (const chapterDir of chapters) {
      const id = path.basename(chapterDir);
      console.log(`[manual-audio] ${id}`);
      await renderChapterSoundtrack(chapterDir, MUSIC_SECONDS[id]);
    }
  });
});

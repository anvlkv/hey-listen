/**
 * Manual video guide — **audio**, chapter 001.
 *
 * Renders the agent-composed soundtrack for chapter 001 to
 * `video/story-assets/manual/001/{music,click,ding}.wav`. The graphs themselves live beside
 * the shots and are committed; this spec only turns them into audio with the app's engine.
 *
 * `music.dot` is the stereo ambient bed, `click.dot` a soft interaction tick and
 * `ding.dot` a bell-like success. The film places the accents from the capture's timetable,
 * so nothing here needs to know the chapter's edit.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { waitForApp, waitForShell } from "../../support/app.ts";
import { mockReturn } from "../../support/ipc.ts";
import { renderGraphToAudio } from "../../support/manualAudio.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** `video/story-assets/manual/001` — graphs in, WAVs out, next to the shots. */
const CHAPTER_DIR = path.resolve(HERE, "..", "..", "..", "video", "story-assets", "manual", "001");

/** Seconds of bed to render: comfortably longer than the chapter, so it never restarts. */
const MUSIC_SECONDS = 75;

async function render(name: string, seconds: number): Promise<void> {
  const dot = await readFile(path.join(CHAPTER_DIR, `${name}.dot`), "utf8");
  await renderGraphToAudio(dot, seconds, path.join(CHAPTER_DIR, `${name}.wav`));
}

describe("Manual guide audio — 001", () => {
  it("renders the chapter's soundtrack", async () => {
    await waitForApp();
    await browser.tauri.switchWindow("main");
    await mockReturn("confirm", true);
    await waitForShell();

    await render("music", MUSIC_SECONDS);
    await render("click", 0.2);
    await render("ding", 1.5);
  });
});

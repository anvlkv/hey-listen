/**
 * The Keyboard Shortcuts window, shared by the manual captures.
 *
 * It is a separate webview window (`?` opens it), so both the screenshot spec and the
 * video guide must switch to it, wait for it to mount, capture, then close it and
 * return to `main`.
 */
import { SEL } from "./selectors.ts";
import { count, waitFor } from "./dom.ts";
import { pressChord } from "./keys.ts";
import { closeCurrentWindow, windowLabels } from "./windows.ts";
import { waitForShell } from "./app.ts";

/** Press `?`, switch to the shortcuts window, and wait for its dialog to render. */
export async function openShortcutsWindow(): Promise<void> {
  await pressChord("?");
  await browser.waitUntil(async () => (await windowLabels()).includes("shortcuts"), {
    timeout: 15_000,
    timeoutMsg: "the shortcuts window never opened",
  });
  await browser.tauri.switchWindow("shortcuts");
  await waitFor(
    async () => (await count(SEL.shortcutsDialog)) === 1,
    "the shortcuts window never rendered",
  );
  await browser.pause(400);
}

/** Close the shortcuts window and return to the main project window. */
export async function closeShortcutsWindow(): Promise<void> {
  await closeCurrentWindow();
  await browser.tauri.switchWindow("main");
  await waitForShell();
}

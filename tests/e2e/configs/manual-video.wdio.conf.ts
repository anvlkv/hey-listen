/// <reference types="@wdio/tauri-service" />
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chainedPrepare } from "../support/wdioHooks.ts";
import { fromRoot } from "./root.ts";
import { config as base } from "./wdio.conf.ts";

/**
 * WebdriverIO config for the **manual video guide capture** (M35.B) — not the E2E suite.
 *
 * Reuses `wdio.conf.ts` verbatim (the embedded `@wdio/tauri-service`, the stale-app
 * guard, fixtures and reporters) and swaps `specs` for one capture spec per manual
 * chapter. Each spec writes its own shots and chapter manifest under
 * `video/story-assets/manual/`; `video/scripts/merge-manual.mjs` folds them into the file
 * the Remotion composition reads.
 *
 * Run with `npm run capture:manual-video`. Kept outside `e2e/specs/` so `npm run test:e2e`
 * and CI never capture guide frames: this is a manual, GUI-only task.
 */

/** Where the guide's chapter shots and manifests are written. */
const GUIDE_DIR = fromRoot("video", "story-assets", "manual");

export const config: typeof base = {
  ...base,
  specs: [
    fromRoot("tests", "e2e", "manual", "guide", "*.spec.ts"),
    fromRoot("tests", "e2e", "manual", "tutorial", "*.spec.ts"),
  ],
  // Eleven chapters, each opening the example project and capturing several full-window
  // stills and bursts — far past the suite's per-test ceiling.
  mochaOpts: { ...base.mochaOpts, timeout: 20 * 60_000 },
  // Keep the base behavior (kill stale apps, generate fixtures) intact, then create the
  // chapter manifest directory.
  onPrepare: chainedPrepare(base, async () => {
    await mkdir(path.join(GUIDE_DIR, "chapters"), { recursive: true });
  }),
};

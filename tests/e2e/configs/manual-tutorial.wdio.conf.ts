/// <reference types="@wdio/tauri-service" />
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chainedPrepare } from "../support/wdioHooks.ts";
import { fromRoot } from "./root.ts";
import { config as base } from "./wdio.conf.ts";

/**
 * WebdriverIO config for the **standalone tutorial capture** (M35.C) — not the E2E suite.
 *
 * Same embedded driver, fixtures and reporters as `wdio.conf.ts`; only `specs` and the
 * per-test ceiling change. It is separate from `manual-video.wdio.conf.ts` so the long
 * tutorials can be re-recorded alone without replaying the chapters.
 *
 * Writes `video/story-assets/manual/tutorial/shots/` (and `tutorial-advanced/shots/`) plus
 * `…/chapters/<id>.json`, which `npm run stage:manual` folds into the manifest the films
 * read.
 *
 * Run with `npm run capture:tutorial`.
 */

/** Where the guide's chapter shots and manifests are written. */
const GUIDE_DIR = fromRoot("video", "story-assets", "manual");

export const config: typeof base = {
  ...base,
  specs: [
    fromRoot("tests", "e2e", "manual", "tutorial", "*.spec.ts"),
    fromRoot("tests", "e2e", "manual", "advanced", "*.spec.ts"),
  ],
  // Two long films, each opening panels and running analyzers: allow a long run.
  mochaOpts: { ...base.mochaOpts, timeout: 40 * 60_000 },
  onPrepare: chainedPrepare(base, async () => {
    await mkdir(path.join(GUIDE_DIR, "chapters"), { recursive: true });
  }),
};

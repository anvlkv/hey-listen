/// <reference types="@wdio/tauri-service" />
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chainedPrepare } from "../support/wdioHooks.ts";
import { fromRoot } from "./root.ts";
import { config as base } from "./wdio.conf.ts";

/**
 * WebdriverIO config for the **manual screenshot capture** (not the E2E suite).
 *
 * Mirrors `screenshots.wdio.conf.ts`: it reuses `wdio.conf.ts` verbatim (same embedded
 * `@wdio/tauri-service`, stale-app guard, fixtures, and reporters) and only swaps
 * `specs` for the single capture spec, plus ensures `docs/manual/assets/` exists.
 *
 * Run with `npm run capture:manual`. Kept out of `e2e/specs/` so a normal run (and CI)
 * never captures documentation PNGs: this is a manual, GUI-only task.
 */

/** Where the manual's element crops live. */
const ASSETS_DIR = fromRoot("docs", "manual", "assets");

export const config: typeof base = {
  ...base,
  specs: [fromRoot("tests", "e2e", "manual", "capture.spec.ts")],
  // Capturing one locale takes a couple of minutes; the base 120 s ceiling is for an
  // analysis test, not a full screenshot pass.
  mochaOpts: { ...base.mochaOpts, timeout: 300_000 },
  // Keep the base behavior (kill stale apps, generate fixtures) intact, then create the
  // screenshot directory.
  onPrepare: chainedPrepare(base, async () => {
    await mkdir(path.join(ASSETS_DIR), { recursive: true });
  }),
};

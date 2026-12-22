/// <reference types="@wdio/tauri-service" />
import { fromRoot } from "./root.ts";
import { config as base } from "./wdio.conf.ts";

/**
 * WebdriverIO config for the **manual video guide audio** (M35.B) — not the E2E suite.
 *
 * Reuses `wdio.conf.ts` verbatim and runs the per-chapter audio specs, which render each
 * chapter's agent-composed synth graphs through the app's own `render_synth` →
 * `export_audio` commands into `video/story-assets/manual/<id>/`.
 *
 * Run with `npm run capture:manual-audio`. Kept outside `e2e/specs/` so CI never picks it
 * up: like the visual capture, it drives the desktop app.
 */
export const config: typeof base = {
  ...base,
  specs: [fromRoot("tests", "e2e", "manual", "audio", "*.spec.ts")],
  mochaOpts: { ...base.mochaOpts, timeout: 10 * 60_000 },
};

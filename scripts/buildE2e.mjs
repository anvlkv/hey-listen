#!/usr/bin/env node
/**
 * Build the **E2E** app — the only build that compiles the embedded WebDriver server
 * (cargo feature `e2e`, `tauri.e2e.conf.json`) and the matching frontend plugin.
 *
 * `HEYLISTEN_E2E=1` reaches `vite.config.ts` through the Tauri `beforeBuildCommand`, which
 * defines `__HEYLISTEN_E2E__ = true`; a plain `npm run build` leaves it `false`, so
 * `@wdio/tauri-plugin` is dead code and never lands in the shipped `dist/`. The variable is
 * set here in Node (not as a POSIX-only `VAR=… npm …` prefix) so Windows CI sets it too.
 */
import { spawnSync } from "node:child_process";
import process from "node:process";

const tauriArgs = [
  "build",
  "--no-bundle",
  "--features",
  "e2e",
  "--config",
  "src-tauri/tauri.e2e.conf.json",
];

const result = spawnSync("npm", ["run", "tauri", "--", ...tauriArgs], {
  stdio: "inherit",
  env: {
    ...process.env,
    HEYLISTEN_E2E: "1",
    // The shipped release profile pins `codegen-units = 1` for a smaller, faster binary;
    // E2E rebuilds are frequent, so parallelise the final crate's codegen instead.
    CARGO_PROFILE_RELEASE_CODEGEN_UNITS: "16",
  },
  // `npm` is `npm.cmd` on Windows, which needs a shell; the args above contain no spaces.
  shell: process.platform === "win32",
});

if (result.error) {
  console.error(`build:e2e: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);

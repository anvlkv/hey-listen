import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * The repository root, resolved from this file's location.
 *
 * Every WebdriverIO config lives in `tests/e2e/configs/`, but WDIO's working directory is
 * wherever the runner was started, and each config names paths that belong to the repo
 * (specs, fixtures, artifacts, the story assets, the release binary). Resolving them from
 * the config file instead of the shell makes `wdio run e2e/configs/<name>.ts` work from any
 * directory — and gives all seven configs one definition of "the root".
 */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/** An absolute path inside the repository: `fromRoot("tests", "e2e", "specs")`. */
export function fromRoot(...segments: string[]): string {
  return path.join(ROOT, ...segments);
}

/**
 * Shared WebdriverIO config plumbing for the **capture** configs (not the E2E suite).
 *
 * `screenshots`, `hero` and `manual-video` all reuse `wdio.conf.ts` verbatim and only add
 * their own spec list, a longer timeout and an `onPrepare` that runs the base hook (kill
 * stale apps, generate fixtures) first. WDIO types a hook as `Fn | Fn[]` (a config may
 * chain hooks), so chaining it by hand was copy-pasted into every config; this is the one
 * copy.
 */
import type { Options } from "@wdio/types";

/** Run `base.onPrepare` (normalizing `Fn | Fn[]`) and then `extra`, if any. */
export function chainedPrepare(
  base: { onPrepare?: Options.Testrunner["onPrepare"] },
  extra?: () => Promise<void> | void,
): NonNullable<Options.Testrunner["onPrepare"]> {
  return async (config, capabilities) => {
    const prepare = base.onPrepare;
    for (const hook of Array.isArray(prepare) ? prepare : prepare ? [prepare] : []) {
      await hook(config, capabilities);
    }
    await extra?.();
  };
}

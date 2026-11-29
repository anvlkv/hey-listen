/**
 * Pin every spec file to the suite's language (English).
 *
 * A locale is **global, persisted state** (M44): the core stores the preference, broadcasts
 * `app:locale` to every window, and the next app launch reads it back. So a spec that
 * reads a label — and the whole suite reads English labels — must not depend on what the
 * previous spec file, or the developer's own preference, left behind. This root hook runs
 * once per spec file, before the file's own `before`, and puts the app back in English.
 *
 * The app the suite drives persists its window geometry the same way, and `waitForApp`
 * normalises that; the language is the second piece of machine-local state.
 */
import { ensureDefaultLocale } from "./locale.ts";

export const mochaHooks = {
  async beforeAll(): Promise<void> {
    await ensureDefaultLocale();
  },
};

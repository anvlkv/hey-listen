/**
 * Locale surfaces for the E2E suite (M44).
 *
 * One module for the four things a locale test touches: the **document** the Solid app
 * paints (`html[lang]`/`dir`), the **core** (the persisted preference and the detection
 * chain behind `initial_locale`), the **catalogues** whose text the app must show
 * (`src/i18n/locales/*.json` for the frontend, `src-tauri/locales/*.ftl` for Fluent), and
 * the **bundled manual** the Help window serves.
 *
 * The expected strings are read from the shipped catalogues rather than restated here: a
 * test that hard-codes "Спектр" duplicates the translation and goes stale with it, while
 * reading the file makes the assertion "the app shows what we ship".
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defaultLocale, normaliseLocale, type AppLocale } from "../../../src/lib/locales.ts";
import { waitFor } from "./dom.ts";
import { invokeCore } from "./ipc.ts";
import { windowLabels } from "./windows.ts";

/** The repository root (this file is `e2e/support/…`). */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

/**
 * Whether `locale` ships its own manual chapters under `docs/manual/{locale}/`. A locale
 * without the tree serves the English chapters under its own `/help/{locale}/` routes.
 */
export function hasManualTree(locale: AppLocale): boolean {
  return existsSync(path.join(ROOT, "docs", "manual", locale, "001_shell.md"));
}

/** The locale the document reports (`html[lang]`), or `null` before the first paint. */
export async function documentLocale(): Promise<string | null> {
  return (await browser.execute(() => document.documentElement.lang || null)) as string | null;
}

/** The locale of the window being driven (the suite pins English; captures loop locales). */
export async function activeLocale(): Promise<AppLocale> {
  return normaliseLocale(await documentLocale().catch(() => null));
}

/** The document's text direction (`html[dir]`), or `null` before the first paint. */
export async function documentDirection(): Promise<string | null> {
  return (await browser.execute(() => document.documentElement.dir || null)) as string | null;
}

/**
 * Switch the app's language through the core's own command — the handler **View →
 * Language** runs (`i18n::set_app_locale`): persist, rebuild the menu, broadcast
 * `app:locale`, retarget the manual. Returns the normalised id, so an unsupported or
 * region-tagged request can be asserted in one line.
 *
 * A native menu item cannot be clicked from WebDriver (the menu is OS chrome, and the
 * F1/⌘ accelerators are consumed before the webview), so this is the faithful seam —
 * exactly as `menuAction` stands in for the File/Edit items.
 */
export async function setAppLocale(locale: string): Promise<AppLocale> {
  const chosen = await invokeCore<AppLocale>("set_app_locale", { locale });
  await waitFor(
    async () => (await documentLocale().catch(() => null)) === chosen,
    `the window did not switch to "${chosen}"`,
  );
  return chosen;
}

/**
 * The locale a **fresh window** would start in, given its webview candidates — the
 * detection chain (saved → OS → candidates → English). Callers use it to prove the
 * preference persisted without restarting the app.
 */
export async function resolveInitialLocale(candidates: string[]): Promise<AppLocale> {
  return invokeCore<AppLocale>("initial_locale", { candidates });
}

/**
 * Point the session at a project window: `main`, or — once `t-close-main` has closed it,
 * which it cannot recreate — whichever project window survived. Every `tauri.execute` call
 * is routed by window label, so a session left pinned to a closed label cannot invoke
 * anything.
 */
async function selectProjectWindow(): Promise<void> {
  const labels = await windowLabels();
  const target = labels.includes("main")
    ? "main"
    : (labels.find((label) => /^project-\d+$/.test(label)) ?? labels[0]);
  if (target) await browser.tauri.switchWindow(target).catch(() => {});
}

/**
 * Put the suite back in English, whatever the previous spec file (or the machine's own
 * saved preference) left behind.
 *
 * Run from the root `beforeAll` for **every** spec file: a locale is global state — it
 * persists in the core store and is broadcast to every window — so a spec that reads a
 * label would otherwise depend on the file that ran before it.
 */
export async function ensureDefaultLocale(): Promise<void> {
  await selectProjectWindow();
  // The webview boots after its window exists, and `html[lang]` is written before the
  // first paint. A read that stalls (the driver's first script in a fresh window) retries.
  let current: string | null = null;
  await browser
    .waitUntil(
      async () => {
        current = await documentLocale().catch(() => null);
        return current != null;
      },
      { timeout: 45_000, timeoutMsg: "no window reported a document language" },
    )
    .catch(() => undefined);
  if (current == null || current === defaultLocale) return;
  await setAppLocale(defaultLocale);
}

/**
 * A frontend catalogue string: `src/i18n/locales/{locale}/{namespace}.json`, dot-keyed.
 *
 * `vars` substitutes `{{name}}` placeholders the way i18next does, so an expectation can
 * spell out a message the app renders with values (`appearance.modeName`).
 */
export function uiString(
  locale: AppLocale,
  namespace: string,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const file = path.join(ROOT, "src", "i18n", "locales", locale, `${namespace}.json`);
  const catalogue = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  const value = key
    .split(".")
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      catalogue,
    );
  if (typeof value !== "string") {
    throw new Error(`the ${locale} catalogue has no string ${namespace}:${key}`);
  }
  if (!vars) return value;
  return value.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, name: string) => {
    const replacement = vars[name];
    return replacement === undefined ? match : String(replacement);
  });
}

/**
 * A Workbench tab-menu label in the active locale (`projects:menu.*`): the menu is
 * rendered in the app's language, so a capture that switches locales must look it up
 * rather than match an English literal.
 */
export async function projectMenuLabel(
  action: "compareWith" | "changeReference" | "popOut" | "closeTab",
): Promise<string> {
  return uiString(await activeLocale(), "projects", `menu.${action}`);
}

/**
 * A Rust Fluent message: `src-tauri/locales/{locale}/app.ftl`.
 *
 * Only single-line values are read — the ids the suite asserts are words and short
 * phrases; a placeable (a `{` in the value) is a programming error at the call site rather
 * than a silently wrong expectation.
 */
export function fluent(locale: AppLocale, id: string): string {
  const file = path.join(ROOT, "src-tauri", "locales", locale, "app.ftl");
  const line = readFileSync(file, "utf8")
    .split("\n")
    .find((entry) => entry.startsWith(`${id} = `));
  if (!line) throw new Error(`the ${locale} Fluent catalogue has no message ${id}`);
  const value = line.slice(id.length + 3).trim();
  if (!value || value.includes("{")) {
    throw new Error(`Fluent ${id} in ${locale} is not a plain string`);
  }
  return value;
}

/** A page of the bundled manual, as the Help window's webview would parse it. */
export interface ManualPage {
  status: number;
  lang: string;
  dir: string;
  title: string;
  h1: string;
}

/** Read a `/help/…` page from the app's own origin (what the manual window serves). */
export async function manualPage(page: string): Promise<ManualPage> {
  return (await browser.execute(async (pagePath: string) => {
    const response = await fetch(pagePath);
    const written = await response.text();
    const doc = new DOMParser().parseFromString(written, "text/html");
    return {
      status: response.status,
      lang: doc.documentElement.lang,
      dir: doc.documentElement.dir,
      title: doc.title,
      h1: doc.querySelector("h1")?.textContent?.trim() ?? "",
    };
  }, page)) as ManualPage;
}

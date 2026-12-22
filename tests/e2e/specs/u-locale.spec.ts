/**
 * U. Localisation (M44) — one surface per assertion.
 *
 * The language is **global state**: the core persists it, broadcasts `app:locale`, and the
 * next launch reads it back. So this file checks each place it has to land, and leaves the
 * app in English for the rest of the suite:
 *
 * - **Solid** — `html[lang]`/`dir` and the shell's own copy (i18next), re-rendered by a
 *   language switch.
 * - **Rust** — the Fluent catalogue behind IPC: analyzer titles and section labels
 *   (`analyzer_catalog`), engine option labels (`analyzer_detail`), and the Workbench tab
 *   titles re-pushed on `languageChanged`.
 * - **Preference** — the saved locale wins over the webview's languages, and an
 *   unsupported id normalises to English instead of reaching the UI.
 * - **Docs** — the bundled manual every locale ships, read from the app's own origin (the
 *   pages the Help window serves). Its window itself is OS chrome the driver cannot open.
 *
 * Expected strings come from the shipped catalogues (`e2e/support/locale.ts`), so an
 * assertion says "the app shows what we ship" rather than restating a translation.
 *
 * This file sorts after `t-close-main`, the one spec that closes the `main` window — so the
 * root hook (`localeHook.ts`) re-attaches the session to a surviving project window first.
 */
import { defaultLocale, locales, type AppLocale } from "../../../src/lib/locales.ts";
import { SEL, analyzerParams, tab } from "../support/selectors.ts";
import {
  click,
  closeAllTabs,
  count,
  dismissPopovers,
  openFixture,
  openTool,
  showAnalyzerSidebar,
  waitFor,
  waitForAnalyzer,
  waitForApp,
  textOf,
} from "../support/helpers.ts";
import {
  documentDirection,
  documentLocale,
  fluent,
  hasManualTree,
  manualPage,
  resolveInitialLocale,
  setAppLocale,
  uiString,
} from "../support/locale.ts";

/** The Workbench watermark's headline (a `shell` string; shown while no tab is open). */
const WATERMARK = '[data-testid="workbench.watermark"] .empty-state-title';
/** A Sidebar analyzer row's title (the Rust catalogue's `analyzer-*-title`). */
const SIDEBAR_TOOL = '[data-testid="sidebar.tool.spectrum"] .sidebar-tool-name';
/** The Sidebar's section subtitle (the Rust catalogue's `section-*`). */
const SIDEBAR_SECTION = ".sidebar-subtitle";
/** An open analyzer tab's label (re-pushed on `languageChanged`). */
const SPECTRUM_TAB = `${tab("spectrum")} .dv-default-tab-content`;

/** Wait until an element's text equals `expected` (a locale switch lands asynchronously). */
async function waitForText(selector: string, expected: string): Promise<void> {
  await waitFor(
    async () => (await textOf(selector)).trim() === expected,
    `"${selector}" did not read ${JSON.stringify(expected)}`,
  );
}

/** An element's attribute value (`""` when absent). */
async function attribute(selector: string, name: string): Promise<string> {
  return (await browser.execute(
    (sel: string, attr: string) => document.querySelector(sel)?.getAttribute(attr) ?? "",
    selector,
    name,
  )) as string;
}

/** Wait until an element's attribute equals `expected`. */
async function waitForAttribute(selector: string, name: string, expected: string): Promise<void> {
  await waitFor(
    async () => (await attribute(selector, name)) === expected,
    `"${selector}" @${name} did not become ${JSON.stringify(expected)}`,
  );
}

/** Open a tool's params popover and read the label of one engine option. */
async function engineOptionLabel(tool: string, key: string, locale: AppLocale): Promise<void> {
  const field = `[data-testid="toolparam.${tool}.${key}"] .params-label`;
  await click(analyzerParams(tool));
  await waitFor(async () => (await count(".pop-panel")) > 0, "the params popover did not open");
  await waitForText(field, fluent(locale, `option-${tool}-${key}-label`));
  await dismissPopovers();
}

describe("U. Localisation", () => {
  before(async () => {
    await waitForApp();
    await closeAllTabs();
    await openFixture("sine440");
    // The rail opens on Sources; the shell copy this file reads lives on an analyzer
    // section's Sidebar (the search box and the section subtitle).
    await showAnalyzerSidebar();
  });

  after(async () => {
    await dismissPopovers();
    await closeAllTabs();
    await setAppLocale(defaultLocale);
  });

  it("U1 — the shell boots in English and carries it on the document", async () => {
    expect(await documentLocale()).toBe("en");
    expect(await documentDirection()).toBe("ltr");
    await waitForText(WATERMARK, uiString("en", "shell", "workbench.noViewsTitle"));
    await waitForAttribute(
      SEL.sidebarSearch,
      "placeholder",
      uiString("en", "shell", "sidebar.searchPlaceholder"),
    );
  });

  it("U2 — a language switch retranslates the Solid shell", async () => {
    for (const locale of locales.filter((id) => id !== defaultLocale)) {
      expect(await setAppLocale(locale)).toBe(locale);
      expect(await documentLocale()).toBe(locale);
      // Every supported locale is LTR today; the attribute comes from `isRtl`.
      expect(await documentDirection()).toBe("ltr");
      await waitForText(WATERMARK, uiString(locale, "shell", "workbench.noViewsTitle"));
      await waitForAttribute(
        SEL.sidebarSearch,
        "placeholder",
        uiString(locale, "shell", "sidebar.searchPlaceholder"),
      );
    }
    // And back: switching is not one-way, and English is always available.
    expect(await setAppLocale(defaultLocale)).toBe(defaultLocale);
    await waitForText(WATERMARK, uiString("en", "shell", "workbench.noViewsTitle"));
  });

  it("U3 — the Rust catalogue over IPC is localised (sidebar, tab, params)", async () => {
    const englishTitle = fluent("en", "analyzer-spectrum-title");
    await openTool("spectrum");
    await waitForAnalyzer("spectrum");

    for (const locale of locales.filter((id) => id !== defaultLocale)) {
      await setAppLocale(locale);
      const title = fluent(locale, "analyzer-spectrum-title");
      // Analyzer names stay canonical English; descriptions and the rest translate.
      expect(title).toBe(englishTitle);
      await waitForText(SIDEBAR_TOOL, title);
      await waitForText(SIDEBAR_SECTION, fluent(locale, "section-spectral"));
      // The open tab re-titles itself on `languageChanged` (`retitlePanels`).
      await waitForText(SPECTRUM_TAB, title);

      // An **engine** option's label/help are the core's (`analyzer_detail`), not ours.
      await openTool("modulation");
      await waitForAnalyzer("modulation");
      await engineOptionLabel("modulation", "frameMs", locale);
    }

    await setAppLocale(defaultLocale);
    await waitForText(SIDEBAR_TOOL, englishTitle);
  });

  it("U4 — the saved preference wins over the webview, and unsupported ids normalise", async () => {
    expect(await setAppLocale("ru")).toBe("ru");
    // A window opening with English candidates still starts in the saved language.
    expect(await resolveInitialLocale(["en-US", "en"])).toBe("ru");
    // A region-tagged request is normalised on the way in.
    expect(await setAppLocale("zh-Hans-CN")).toBe("zh-CN");
    expect(await documentLocale()).toBe("zh-CN");

    expect(await setAppLocale(defaultLocale)).toBe(defaultLocale);
    // …and the stored English now wins over Russian candidates.
    expect(await resolveInitialLocale(["ru-RU", "ru"])).toBe("en");
    // An unsupported id never reaches the UI (or the store): it falls back to English.
    expect(await setAppLocale("xx-YY")).toBe(defaultLocale);
    expect(await documentLocale()).toBe(defaultLocale);
  });

  it("U5 — the bundled manual ships every locale route, translating what it has and falling back to English", async () => {
    for (const locale of locales) {
      const index = await manualPage(`/help/${locale}/docs/index.html`);
      expect(index.status).toBe(200);
      expect(index.lang).toBe(locale);
      expect(index.dir).toBe("ltr");
      expect(index.h1).toContain("Hey Listen");

      // The chapter slugs mirror across the trees, so the Help window can swap only the
      // locale segment and keep the reader on the same page.
      const chapter = await manualPage(`/help/${locale}/docs/001-shell/index.html`);
      expect(chapter.status).toBe(200);
      expect(chapter.lang).toBe(locale);
      expect(chapter.h1.length).toBeGreaterThan(0);
    }

    const english = await manualPage("/help/en/docs/001-shell/index.html");
    for (const locale of locales.filter((id) => id !== defaultLocale)) {
      const page = await manualPage(`/help/${locale}/docs/001-shell/index.html`);
      if (hasManualTree(locale)) {
        // A locale with its own manual tree serves the translated chapter.
        expect(page.title).not.toBe(english.title);
        expect(page.h1).not.toBe(english.h1);
      } else {
        // A locale with no translated tree falls back to the English content; only the
        // docs chrome follows the locale.
        expect(page.h1).toBe(english.h1);
        expect(page.title).toContain(english.h1);
      }
    }
  });
});

import i18next from "i18next";
import { expect, it } from "vitest";
import { isRtl, localeNames, locales, normaliseLocale, type AppLocale } from "../lib/locales";
import { loadCatalogues, namespaces, type LocaleCatalogues } from "../i18n/catalogues";
import ru from "../i18n/locales/ru/shell.json";

/** Every locale's catalogues, loaded once through the same lazy loader the app uses. */
const catalogues = Promise.all(
  locales.map(async (locale) => [locale, await loadCatalogues(locale)] as const),
).then((entries) => Object.fromEntries(entries) as Record<AppLocale, LocaleCatalogues>);

/**
 * M44 foundation checks: the one locale list, the detection normaliser, catalogue parity
 * across the shipped locales, Russian plurals and English fallback.
 */

/** Flatten a nested catalogue to `a.b.c` leaves. */
function flatten(value: unknown, prefix = ""): Record<string, string> {
  if (typeof value !== "object" || value === null) return { [prefix]: String(value) };
  return Object.entries(value).reduce<Record<string, string>>((all, [key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return { ...all, ...flatten(child, path) };
  }, {});
}

/** Collapse an i18next plural form (`matches_one`) onto its base key (`matches`). */
function baseKey(key: string): string {
  return key.replace(/_(zero|one|two|few|many|other)$/, "");
}

it("normalises system tags to a supported locale", () => {
  expect(normaliseLocale("en-GB")).toBe("en");
  expect(normaliseLocale("ja-JP")).toBe("ja");
  expect(normaliseLocale("de-AT")).toBe("de");
  expect(normaliseLocale("ru-RU")).toBe("ru");
  expect(normaliseLocale("zh-Hans")).toBe("zh-CN");
  expect(normaliseLocale("zh-Hans-CN")).toBe("zh-CN");
  expect(normaliseLocale("zh-TW")).toBe("zh-CN");
  expect(normaliseLocale("zh")).toBe("zh-CN");
  expect(normaliseLocale("es-MX")).toBe("es");
  expect(normaliseLocale("fr-CA")).toBe("fr");
  expect(normaliseLocale("pt-PT")).toBe("pt-BR");
  expect(normaliseLocale("pt-BR")).toBe("pt-BR");
  expect(normaliseLocale("ko-KR")).toBe("ko");
  expect(normaliseLocale("xx-YY")).toBe("en");
  expect(normaliseLocale("")).toBe("en");
  expect(normaliseLocale(null)).toBe("en");
});

it("declares a name and a direction for every locale", () => {
  for (const locale of locales) {
    expect(localeNames[locale].length).toBeGreaterThan(0);
    expect(isRtl(locale)).toBe(false);
  }
});

it.each(namespaces)(
  "keeps every %s key in every locale, with no extras and no empty strings",
  async (namespace) => {
    const loaded = await catalogues;
    const english = flatten(loaded.en[namespace]);
    const englishBases = new Set(Object.keys(english).map(baseKey));
    for (const locale of locales) {
      const flat = flatten(loaded[locale][namespace]);
      const bases = new Set(Object.keys(flat).map(baseKey));
      expect(bases, `${locale} ${namespace} keys`).toEqual(englishBases);
      for (const [key, value] of Object.entries(flat)) {
        expect(value.trim(), `${locale} ${namespace} ${key}`).not.toBe("");
      }
    }
  },
);

it("selects Russian plurals at 1, 2, 5 and 21", async () => {
  const instance = i18next.createInstance();
  await instance.init({
    resources: { ru: { shell: ru } },
    lng: "ru",
    defaultNS: "shell",
    interpolation: { escapeValue: false },
    returnEmptyString: false,
  });
  expect(instance.t("activity.matches", { count: 1 })).toBe("1 совпадение");
  expect(instance.t("activity.matches", { count: 2 })).toBe("2 совпадения");
  expect(instance.t("activity.matches", { count: 5 })).toBe("5 совпадений");
  expect(instance.t("activity.matches", { count: 21 })).toBe("21 совпадение");
});

it("falls back to English for a key only English defines", async () => {
  const instance = i18next.createInstance();
  await instance.init({
    resources: {
      en: { shell: { only: { english: "English only" } } },
      ru: { shell: {} },
    },
    lng: "ru",
    fallbackLng: "en",
    defaultNS: "shell",
    returnEmptyString: false,
  });
  expect(instance.t("only.english")).toBe("English only");
});

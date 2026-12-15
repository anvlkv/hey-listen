/**
 * The one list of supported locales (M44).
 *
 * Every consumer — i18next, the language switcher, the Rust catalogue (which asserts the
 * match from a test), the landing's copy — derives from here; never restate the array.
 * `landing/src/i18n/locales.ts` is a byte-identical copy for the Astro build.
 */

export const locales = ["en", "ja", "de", "zh-CN", "es", "fr", "pt-BR", "ko", "ru"] as const;

export type AppLocale = (typeof locales)[number];

export const defaultLocale: AppLocale = "en";

/**
 * Language names are **data**, not translations: a picker names each language in its own
 * script, so these are never passed through `t()`.
 */
export const localeNames: Record<AppLocale, string> = {
  en: "English",
  ja: "日本語",
  de: "Deutsch",
  "zh-CN": "简体中文",
  es: "Español",
  fr: "Français",
  "pt-BR": "Português (Brasil)",
  ko: "한국어",
  ru: "Русский",
};

/**
 * Map a system tag (`en-GB`, `ru-RU`, `zh-Hans-CN`, `zh-TW`, `pt-PT`) onto a supported
 * locale. Unknown tags fall back to English; every boundary (storage, OS, `navigator`,
 * URL, IPC) must pass through here so an unsupported value never reaches the UI.
 */
export function normaliseLocale(value: string | null | undefined): AppLocale {
  if (!value) return defaultLocale;
  const normalised = value.trim().toLowerCase();
  if (!normalised) return defaultLocale;
  const base = normalised.split(/[-_]/)[0];
  if (base === "zh") return "zh-CN";
  if (base === "pt") return "pt-BR";
  if (
    base === "en" ||
    base === "ja" ||
    base === "de" ||
    base === "es" ||
    base === "fr" ||
    base === "ko" ||
    base === "ru"
  ) {
    return base;
  }
  return defaultLocale;
}

/**
 * Whether a locale reads right-to-left. Every current locale is LTR; the set makes RTL
 * support a data change, not a redesign.
 */
const RTL_LOCALES: ReadonlySet<string> = new Set();

export function isRtl(locale: AppLocale): boolean {
  return RTL_LOCALES.has(locale);
}

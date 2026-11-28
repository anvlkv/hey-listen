/**
 * The frontend i18n instance (M44).
 *
 * Namespaces follow the **surface**, not the component, so a file stays small and a
 * translator works on one area. M44 ships `shell`; later milestones add `analyzers`,
 * `graphs`, `compare`, `annotations`, `projects` and `errors`.
 *
 * English is the source language and the fallback. A missing key renders the English
 * string, never a raw key, because `fallbackLng` is English and a key that exists in no
 * locale falls back to its own id only as a last resort (`returnEmptyString: false`).
 */
import i18next from "i18next";
import { defaultLocale, isRtl, normaliseLocale, type AppLocale } from "../lib/locales";
import en from "./locales/en/shell.json";
import ru from "./locales/ru/shell.json";
import zhCN from "./locales/zh-CN/shell.json";

export const resources = {
  en: { shell: en },
  ru: { shell: ru },
  "zh-CN": { shell: zhCN },
} as const;

/** Initialise i18next once, before the first render. Safe to call repeatedly. */
export function initI18n(initialLocale?: string | null): Promise<unknown> {
  if (i18next.isInitialized) {
    return Promise.resolve(i18next);
  }
  return i18next.init({
    resources,
    lng: normaliseLocale(initialLocale),
    fallbackLng: defaultLocale,
    defaultNS: "shell",
    ns: ["shell"],
    interpolation: { escapeValue: false },
    returnEmptyString: false,
  });
}

/**
 * Change the language and apply it to the document. The caller is responsible for the
 * core side (the native preference lives in Rust); this only moves the webview.
 */
export async function changeLocale(locale: AppLocale): Promise<void> {
  await i18next.changeLanguage(locale);
  applyDocumentLocale(locale);
}

/** Write `html[lang]` and `html[dir]` from the active locale. */
export function applyDocumentLocale(locale: string): void {
  const normalised = normaliseLocale(locale);
  document.documentElement.lang = normalised;
  document.documentElement.dir = isRtl(normalised) ? "rtl" : "ltr";
}

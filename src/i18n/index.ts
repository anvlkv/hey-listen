/**
 * The frontend i18n instance (M44).
 *
 * Namespaces follow the **surface**, not the component, so a file stays small and a
 * translator works on one area: `shell`, `analyzers`, `graphs`, `compare`,
 * `annotations`, `projects` and `errors` (see `catalogues.ts`).
 *
 * English is the source language and the fallback. A missing key renders the English
 * string, never a raw key, because `fallbackLng` is English and a key that exists in no
 * locale falls back to its own id only as a last resort (`returnEmptyString: false`).
 *
 * Catalogues load on demand: startup fetches English plus the initial locale, and a
 * language switch fetches the new locale before `changeLanguage` runs. Only the selected
 * language's chunks are parsed.
 */
import i18next from "i18next";
import { defaultLocale, isRtl, normaliseLocale, type AppLocale } from "../lib/locales";
import { loadCatalogues, namespaces, type LocaleCatalogues } from "./catalogues";

/** Whether i18next already holds every namespace for `locale`. */
function isLoaded(locale: string): boolean {
  return namespaces.every((namespace) => i18next.hasResourceBundle(locale, namespace));
}

/** Add a locale's catalogues to i18next unless every namespace is already present. */
async function loadLocale(locale: AppLocale): Promise<void> {
  if (isLoaded(locale)) return;
  const catalogues = await loadCatalogues(locale);
  for (const namespace of namespaces) {
    i18next.addResourceBundle(locale, namespace, catalogues[namespace], true, true);
  }
}

/** Initialise i18next once, before the first render. Safe to call repeatedly. */
export async function initI18n(initialLocale?: string | null): Promise<unknown> {
  if (i18next.isInitialized) {
    return i18next;
  }
  const locale = normaliseLocale(initialLocale);
  const [english, active] = await Promise.all([
    loadCatalogues(defaultLocale),
    locale === defaultLocale ? null : loadCatalogues(locale),
  ]);
  const resources: Record<string, LocaleCatalogues> = { [defaultLocale]: english };
  if (active) resources[locale] = active;
  return i18next.init({
    resources,
    lng: locale,
    fallbackLng: defaultLocale,
    defaultNS: "shell",
    ns: [...namespaces],
    interpolation: { escapeValue: false },
    returnEmptyString: false,
  });
}

/**
 * Change the language and apply it to the document. The caller is responsible for the
 * core side (the native preference lives in Rust); this only moves the webview.
 */
export async function changeLocale(locale: AppLocale): Promise<void> {
  await loadLocale(locale);
  await i18next.changeLanguage(locale);
  applyDocumentLocale(locale);
}

/** Write `html[lang]` and `html[dir]` from the active locale. */
export function applyDocumentLocale(locale: string): void {
  const normalised = normaliseLocale(locale);
  document.documentElement.lang = normalised;
  document.documentElement.dir = isRtl(normalised) ? "rtl" : "ltr";
}

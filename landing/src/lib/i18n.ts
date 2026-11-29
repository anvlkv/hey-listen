import { locales, normaliseLocale, type AppLocale } from "../i18n/locales";
import { BASE } from "./site";

/**
 * Locale-aware routing for the landing and the in-app manual (M44.D).
 *
 * Every page lives under `/{locale}/` (Astro `prefixDefaultLocale: true`), below the
 * deployment base (`/hey-listen` or `/help`). These helpers are the one place that knows
 * how a locale segment is added and swapped, so the header's switcher, the `hreflang`
 * alternates and the docs navigation cannot disagree.
 */

export function localeOf(value: string | null | undefined): AppLocale {
  return normaliseLocale(value);
}

/** A site path for `locale`, below the deployment base. */
export function localeHref(locale: AppLocale, path = ""): string {
  const clean = path.replace(/^\/+/, "");
  return clean ? `${BASE}/${locale}/${clean}` : `${BASE}/${locale}/`;
}

/** The pathname below the base and the locale segment, keeping its trailing slash. */
export function pathRest(pathname: string): string {
  let path = pathname;
  if (BASE && path.startsWith(BASE)) path = path.slice(BASE.length);
  const segments = path.replace(/^\/+/, "").split("/");
  if ((locales as readonly string[]).includes(segments[0])) segments.shift();
  return segments.join("/");
}

/** The same page under `locale`, with only the locale segment replaced. */
export function switchLocaleHref(pathname: string, locale: AppLocale): string {
  const rest = pathRest(pathname);
  return rest ? `${BASE}/${locale}/${rest}` : `${BASE}/${locale}/`;
}

/** One alternate per supported locale, for the `hreflang` links. */
export function alternates(pathname: string): { locale: AppLocale; href: string }[] {
  return locales.map((locale) => ({ locale, href: switchLocaleHref(pathname, locale) }));
}

import { getCollection } from "astro:content";

import { defaultLocale, type AppLocale } from "../i18n/locales";
import { localeHref } from "./i18n";

export interface DocNavItem {
  id: string;
  title: string;
  href: string;
  number: string;
  /** `manual` for the chapters, `tutorial` for a guided pass, `agent` for the skill. */
  group: "manual" | "tutorial" | "agent";
}

/**
 * The tutorials (`012_tutorial.md`, `015_advanced_analysis.md`) walk the whole window or a
 * whole advanced case in order, so the sidebar lists them under **Tutorials** instead of
 * among the chapters that each own one region.
 */
export const TUTORIAL_IDS = ["012-tutorial", "015-advanced-analysis"] as const;

/** The manual's title is its first H1 (front matter carries slug/locale/status only). */
export function titleFromBody(body?: string): string {
  const match = /^#\s+(.+)$/m.exec(body ?? "");
  return match ? match[1].trim().replace(/`/g, "") : "Untitled";
}

export function chapterNumber(id: string): string {
  return /^\d{3}/.test(id) ? id.slice(0, 3) : "";
}

/** A chapter's H1 carries its number; the sidebar prints the number in its own column. */
function navTitle(id: string, body?: string): string {
  const title = titleFromBody(body);
  return chapterNumber(id) ? title.replace(/^\d{3}\s*—\s*/, "") : title;
}

/** Which sidebar section a page belongs to. */
function groupOf(slug: string): DocNavItem["group"] {
  if (slug.startsWith("audio-analysis/")) return "agent";
  return (TUTORIAL_IDS as readonly string[]).includes(slug) ? "tutorial" : "manual";
}

/** An entry id is `<locale>/<slug>`; the slug is what the URL carries. */
export function slugOf(id: string): string {
  return id.slice(id.indexOf("/") + 1);
}

/** The readme entry id for a locale. */
export function readmeId(locale: AppLocale): string {
  return `${locale}/readme`;
}

/**
 * The manual tree that supplies content for `locale`.
 *
 * The manual is English-only for now; a locale with no translated tree falls back to
 * the English chapters while keeping its own `/docs/` routes and UI chrome.
 */
export async function manualSourceLocale(locale: AppLocale): Promise<AppLocale> {
  if (locale === defaultLocale) return locale;
  const entries = await getCollection("docs", (entry) => entry.id.startsWith(`${locale}/`));
  return entries.length > 0 ? locale : defaultLocale;
}

/** All manual entries backing `locale`, falling back to English when untranslated. */
export async function getManualEntries(locale: AppLocale) {
  const source = await manualSourceLocale(locale);
  if (source === locale && locale === defaultLocale) {
    return getCollection("docs", (entry) => entry.id.startsWith(`${locale}/`));
  }
  const english = await getCollection("docs", (entry) =>
    entry.id.startsWith(`${defaultLocale}/`),
  );
  if (source === defaultLocale) return english;
  // A chapter a locale has not translated yet falls back to its English source while the
  // rest of the tree stays translated; the English tree fixes the chapter order.
  const translated = await getCollection("docs", (entry) => entry.id.startsWith(`${locale}/`));
  const local = new Map(translated.map((entry) => [slugOf(entry.id), entry]));
  const used = new Set<string>();
  const entries = english.map((entry) => {
    const slug = slugOf(entry.id);
    used.add(slug);
    return local.get(slug) ?? entry;
  });
  for (const [slug, entry] of local) {
    if (!used.has(slug)) entries.push(entry);
  }
  return entries;
}

export async function getDocNav(locale: AppLocale): Promise<DocNavItem[]> {
  const entries = await getManualEntries(locale);
  return entries
    .map((entry) => ({ entry, slug: slugOf(entry.id) }))
    .filter(({ slug }) => slug !== "readme")
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map(({ entry, slug }) => ({
      id: slug,
      title: navTitle(slug, entry.body),
      href: localeHref(locale, `docs/${slug}/`),
      number: chapterNumber(slug),
      group: groupOf(slug),
    }));
}

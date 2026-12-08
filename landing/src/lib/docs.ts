import { getCollection } from "astro:content";

import type { AppLocale } from "../i18n/locales";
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
 * The capstone pass (`012_tutorial.md`) walks the whole window in order, so the sidebar
 * lists it under **Tutorials** instead of among the chapters that each own one region.
 */
export const TUTORIAL_ID = "012-tutorial";

/** The manual has no frontmatter; its first H1 is the chapter title. */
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
function groupOf(id: string): DocNavItem["group"] {
  if (id.startsWith("audio-analysis/")) return "agent";
  return id === TUTORIAL_ID ? "tutorial" : "manual";
}

export async function getDocNav(): Promise<DocNavItem[]> {
  const entries = await getCollection("docs");
  return entries
    .filter((entry) => entry.id !== "readme")
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((entry) => ({
      id: entry.id,
      title: navTitle(entry.id, entry.body),
      href: link(`docs/${entry.id}/`),
      number: chapterNumber(entry.id),
      group: groupOf(entry.id),
    }));
}

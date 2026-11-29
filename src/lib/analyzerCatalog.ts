/**
 * Pure fallbacks for the Rust analyzer catalog (M44.B).
 *
 * The Sidebar, palette and tabs read analyzer `title`/`description` and the `Section`
 * label from the Rust catalog (which the core localises). Until that IPC answers — or
 * if it fails — they fall back to the registry's English copy, so a first paint never
 * shows a blank name. Kept here, free of Solid and IPC, so the rule is unit-tested.
 */

/** The subset of a `analyzer_catalog()` entry the GUI reads. */
export interface CatalogEntry {
  id: string;
  title: string;
  description: string;
  section: string;
  sectionLabel: string;
}

/** A localised string when present and non-blank, else the English fallback. */
export function pickText(localized: string | null | undefined, fallback: string): string {
  const value = localized?.trim();
  return value ? value : fallback;
}

/** The catalog entry for `id`, or `undefined` while the catalog is not loaded. */
export function catalogEntry(
  entries: readonly CatalogEntry[],
  id: string,
): CatalogEntry | undefined {
  return entries.find((entry) => entry.id === id);
}

/**
 * The localised label of `section`, taken from any entry in that section (the Rust
 * catalog repeats it on every tool), else the registry's English title.
 */
export function sectionLabelFrom(
  entries: readonly CatalogEntry[],
  section: string,
  fallback: string,
): string {
  const match = entries.find((entry) => entry.section === section);
  return pickText(match?.sectionLabel, fallback);
}

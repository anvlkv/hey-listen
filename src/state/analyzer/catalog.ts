/**
 * The Rust analyzer catalog, for the GUI's own copy (M44.B).
 *
 * Analyzer `title`/`description` and the `Section` label are Rust-declared display data:
 * the core localises them against the active Fluent locale, so the GUI reads them from
 * `analyzer_catalog()` rather than restating them in i18next. The store invokes once on
 * first use and refreshes on `app:locale`, so a language switch retranslates without a
 * reload.
 *
 * While the IPC is in flight (or if it fails, e.g. the browser preview) every accessor
 * falls back to the registry's English copy via `lib/analyzerCatalog.ts`, so a name is
 * never blank.
 */
import { createSignal } from "solid-js";
import { invoke } from "../../lib/ipc";
import { watchLocale } from "../../lib/locale";
import {
  catalogEntry,
  pickText,
  sectionLabelFrom,
  type CatalogEntry,
} from "../../lib/analyzerCatalog";
import { ANALYZER_SECTIONS } from "./defs";
import { analyzerById } from "./lookup";
import type { AnalyzerId, AnalyzerSection } from "./types";

const [entries, setEntries] = createSignal<CatalogEntry[]>([]);

/**
 * The loaded catalogue (empty until `analyzer_catalog` answers) — reactive for the callers
 * that push a localised name into a non-reactive place themselves, e.g. a dockview tab
 * title, which must be re-pushed when the catalogue lands after an `app:locale` switch.
 */
export const analyzerCatalogEntries = entries;

let started = false;

async function refresh(): Promise<void> {
  try {
    setEntries((await invoke<CatalogEntry[]>("analyzer_catalog")) ?? []);
  } catch {
    // No core (the browser preview) or a failed call: keep the English fallbacks.
  }
}

/** Load the catalog once and keep it in step with the locale. Safe to call repeatedly. */
export function ensureAnalyzerCatalog(): void {
  if (started) return;
  started = true;
  void watchLocale(() => void refresh()).catch(() => undefined);
  void refresh();
}

/** The localised tool title (English registry fallback while loading). */
export function analyzerTitle(id: AnalyzerId): string {
  ensureAnalyzerCatalog();
  return pickText(catalogEntry(entries(), id)?.title, analyzerById(id).title);
}

/** The localised tool description (English registry fallback while loading). */
export function analyzerDescription(id: AnalyzerId): string {
  ensureAnalyzerCatalog();
  return pickText(catalogEntry(entries(), id)?.description, analyzerById(id).description);
}

/** The localised Sidebar section label (English registry fallback while loading). */
export function sectionLabel(section: AnalyzerSection): string {
  ensureAnalyzerCatalog();
  const fallback = ANALYZER_SECTIONS.find((entry) => entry.id === section)?.title ?? section;
  return sectionLabelFrom(entries(), section, fallback);
}

/**
 * The frontend translation catalogues, one file per **surface** (not per component).
 *
 * `index.ts` asks for a locale's catalogues when it needs them and the locale test loads
 * every locale to verify parity, so a key added to one locale but not the others fails a
 * test rather than rendering a raw key. English is the source language: its catalogue is
 * the prose the UI restates nowhere else. Rust-owned display data (menu items, `Section`,
 * analyzer `title`/`description`, option `label`/`help`, node `label`) lives in
 * `src-tauri/locales/`, never here.
 *
 * Each catalogue is imported **lazily** (`import.meta.glob` without `eager`): the build
 * emits one chunk per locale/namespace and only English plus the active locale load at
 * startup, instead of bundling every language into the main entry.
 */
import type { AppLocale } from "../lib/locales";

/** Every namespace, in the order `index.ts` registers them. */
export const namespaces = [
  "shell",
  "analyzers",
  "graphs",
  "compare",
  "annotations",
  "projects",
  "errors",
] as const;

export type Namespace = (typeof namespaces)[number];

/** One locale's catalogues, keyed by namespace. A catalogue nests plain strings. */
export type Catalogue = { readonly [key: string]: string | Catalogue };

export type LocaleCatalogues = Record<Namespace, Catalogue>;

/** One dynamic importer per catalogue file, keyed `./locales/<locale>/<namespace>.json`. */
const importers = import.meta.glob<{ default: Catalogue }>("./locales/*/*.json");

/** Load one locale's catalogues on demand (each file is a separate chunk). */
export async function loadCatalogues(locale: AppLocale): Promise<LocaleCatalogues> {
  const entries = await Promise.all(
    namespaces.map(async (namespace) => {
      const path = `./locales/${locale}/${namespace}.json`;
      const load = importers[path];
      if (!load) throw new Error(`missing translation catalogue: ${path}`);
      return [namespace, (await load()).default] as const;
    }),
  );
  return Object.fromEntries(entries) as LocaleCatalogues;
}

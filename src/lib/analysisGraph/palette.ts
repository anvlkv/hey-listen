import type { AnalysisNodeDef } from "../../bindings/AnalysisNodeDef";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import { isAnalyzerId } from "../../state/analyzer/lookup";
import { ANALYZER_SECTIONS } from "../../state/analyzer/defs";
import { ANALYSIS_NODE_KINDS } from "./catalog";
import { RHAI_SNIPPETS, RHAI_SNIPPET_CATEGORIES, rhaiSnippetParams } from "./snippets";
import { visualizerKindOf } from "./visualizerFields";

/**
 * The analysis editor's three palette tabs (M48.E/M48.H): **analyzers** (grouped by
 * Sidebar `Section`), **code** (the `rhai` kind plus its built-in snippet presets), and
 * **results** (every `viz:*` sink). The node list is derived from the generated
 * catalog, never restated here.
 */

export interface AnalysisPaletteEntry {
  /** Stable palette id (the node kind, or `rhai:<snippet>` for a snippet preset). */
  id: string;
  /** The node kind created on click or drop. */
  kind: string;
  label: string;
  hint: string;
  /** Initial params for the created node; absent uses the kind's catalog defaults. */
  params?: Record<string, JsonValue>;
}

export interface AnalysisPaletteGroup {
  category: string;
  title: string;
  kinds: AnalysisPaletteEntry[];
}

export interface AnalysisPalette {
  id: "analyzers" | "code" | "results";
  title: string;
  groups: AnalysisPaletteGroup[];
}

const RHAI_KIND = "rhai";

function entryOf(def: AnalysisNodeDef): AnalysisPaletteEntry {
  return { id: def.kind, kind: def.kind, label: def.label, hint: def.hint };
}

function snippetEntry(snippet: (typeof RHAI_SNIPPETS)[number]): AnalysisPaletteEntry {
  return {
    id: `${RHAI_KIND}:${snippet.id}`,
    kind: RHAI_KIND,
    label: snippet.label,
    hint: snippet.hint,
    params: rhaiSnippetParams(snippet),
  };
}

function codeGroups(): AnalysisPaletteGroup[] {
  const rhai = ANALYSIS_NODE_KINDS.find((def) => def.kind === RHAI_KIND);
  const basics: AnalysisPaletteEntry[] = [];
  if (rhai) basics.push(entryOf(rhai));
  for (const snippet of RHAI_SNIPPETS) {
    if (snippet.category === "Basics") basics.push(snippetEntry(snippet));
  }
  const groups: AnalysisPaletteGroup[] = [{ category: "code", title: "Basics", kinds: basics }];
  for (const category of RHAI_SNIPPET_CATEGORIES) {
    if (category === "Basics") continue;
    const kinds = RHAI_SNIPPETS.filter((snippet) => snippet.category === category).map(
      snippetEntry,
    );
    if (kinds.length > 0) groups.push({ category: `code:${category}`, title: category, kinds });
  }
  return groups;
}

/** The analyzer nodes grouped by Sidebar section, in sidebar order. */
function analyzerGroups(): AnalysisPaletteGroup[] {
  const analyzers = ANALYSIS_NODE_KINDS.filter((def) => isAnalyzerId(def.kind));
  return ANALYZER_SECTIONS.map((section) => ({
    category: section.id,
    title: section.title,
    kinds: analyzers.filter((def) => def.category === section.id).map(entryOf),
  })).filter((group) => group.kinds.length > 0);
}

/** The file-export sink (M48.J) — a Results-palette entry with a starter path. */
function exportEntry(): AnalysisPaletteEntry | null {
  const def = ANALYSIS_NODE_KINDS.find((node) => node.kind === "export");
  if (!def) return null;
  return {
    id: "export",
    kind: "export",
    label: def.label,
    hint: def.hint,
    params: { path: "export.json", format: "json" },
  };
}

/** The visualizer sink nodes (charts, flat) plus the export file sink. */
function resultGroups(): AnalysisPaletteGroup[] {
  const visualizers = ANALYSIS_NODE_KINDS.filter((def) => visualizerKindOf(def.kind) !== null).map(
    entryOf,
  );
  const groups: AnalysisPaletteGroup[] = [
    { category: "charts", title: "Charts", kinds: visualizers },
  ];
  const exporter = exportEntry();
  if (exporter) groups.push({ category: "export", title: "Export", kinds: [exporter] });
  return groups;
}

/** The three palette tabs: analyzers, code, results. */
export function analysisPalettes(): AnalysisPalette[] {
  return [
    { id: "analyzers", title: "Analyzers", groups: analyzerGroups() },
    {
      id: "code",
      title: "Code",
      groups: codeGroups(),
    },
    { id: "results", title: "Results", groups: resultGroups() },
  ];
}

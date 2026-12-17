import type { Completion } from "@codemirror/autocomplete";
import type { ChartTheme } from "./themeFile";

/**
 * Pure helpers for the Rhai code editor (M48.C.3): the theme CSS map derived from the
 * active [`ChartTheme`] and the input-port completion options.
 *
 * Kept free of Solid and the DOM so they run in `vitest` without a browser.
 */

/** A CodeMirror `EditorView.theme` spec: selector → CSS declarations. */
export type EditorThemeSpec = Record<string, Record<string, string>>;

/** The code editor's monospace stack (shared by every theme). */
export const RHAI_EDITOR_FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
/** The code editor's default size — comfortably larger than the 11px chart labels. */
export const RHAI_EDITOR_FONT_SIZE = "13px";

/**
 * Map the chart palette onto CodeMirror's editor roles. The same `ChartTheme` every
 * chart reads drives the editor, so a theme switch recolours it identically:
 *
 * - `axis` — default text and punctuation;
 * - `gridFaint` / `grid` — editor background / gutter;
 * - `series` — keywords and the cursor;
 * - `seriesMin` / `seriesMax` — strings / numbers and literals;
 * - `annotation` — type and class names;
 * - `seriesMean` — property and definition names;
 * - `select` — selection and the active autocomplete row;
 * - `surface` — active line and tooltip background.
 *
 * The editor sets its own monospace stack at [`RHAI_EDITOR_FONT_SIZE`] (the theme's `font`
 * is the chart-label font, too small for code).
 */
export function rhaiEditorTheme(theme: ChartTheme): EditorThemeSpec {
  return {
    "&": {
      height: "100%",
      color: theme.axis,
      backgroundColor: theme.gridFaint,
    },
    ".cm-scroller": {
      overflow: "auto",
      fontFamily: RHAI_EDITOR_FONT,
      fontSize: RHAI_EDITOR_FONT_SIZE,
      lineHeight: "1.5",
    },
    ".cm-content": {
      caretColor: theme.series,
      padding: "4px 0",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: theme.series,
    },
    "&.cm-focused .cm-selectionBackground, .cm-content ::selection": {
      backgroundColor: theme.select,
    },
    ".cm-gutters": {
      backgroundColor: theme.grid,
      color: theme.axis,
      borderRight: `1px solid ${theme.gridFaint}`,
    },
    ".cm-activeLine": {
      backgroundColor: theme.surface,
    },
    ".cm-activeLineGutter": {
      backgroundColor: theme.grid,
      color: theme.axis,
    },
    ".cm-tooltip": {
      backgroundColor: theme.surface,
      border: `1px solid ${theme.grid}`,
      color: theme.axis,
    },
    ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
      backgroundColor: theme.select,
      color: theme.axis,
    },
    ".tok-keyword": { color: theme.compareDelta, fontWeight: "600" },
    ".tok-string, .tok-string2": { color: theme.seriesMin },
    ".tok-number": { color: theme.seriesMax },
    ".tok-bool, .tok-atom, .tok-null": { color: theme.markerBeat },
    ".tok-typeName, .tok-className": { color: theme.annotation },
    ".tok-variableName": { color: theme.axis },
    ".tok-variableName.tok-definition, .tok-propertyName, .tok-definition, .tok-labelName": {
      color: theme.seriesMean,
    },
    ".tok-operator, .tok-punctuation": { color: theme.axis },
    ".tok-comment": { color: theme.axis, fontStyle: "italic", opacity: "0.75" },
    ".tok-meta": { color: theme.markerOnset },
    ".tok-invalid": { color: theme.markerDownbeat },
  };
}

/** Identifier completion options for the declared input ports (trimmed, deduped, non-empty). */
export function portCompletionOptions(ports: readonly string[]): Completion[] {
  const seen = new Set<string>();
  const options: Completion[] = [];
  for (const port of ports) {
    const name = port.trim();
    if (name === "" || seen.has(name)) continue;
    seen.add(name);
    options.push({ label: name, type: "variable", detail: "input port" });
  }
  return options;
}

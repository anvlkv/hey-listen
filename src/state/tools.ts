import { ANALYZERS } from "./analyzer/defs";
import { analyzerDescription, analyzerTitle } from "./analyzer/catalog";
import { translate } from "../lib/i18nT";
import type { ToolId as GeneratedToolId } from "../bindings/ToolId";

/**
 * The Workbench **tools** — the graph editors and every analyzer — as one table.
 *
 * Kept apart from `state/workbench.ts` (the dockview tab registry) so the popout and
 * view helpers can name a tool without depending on the Workbench, and so the tab
 * registry stays a focused module.
 *
 * A title and description are **getters**, so a tab, the palette or a popout reads the
 * active locale at the moment it renders rather than a string frozen at module load.
 * Analyzer copy comes from the Rust catalog (M44.B); the two graph editors' copy belongs
 * to the `graphs` i18next namespace.
 */

/** A Workbench tab id, generated from the Rust `ToolId` (M15.B / ADR-28). */
export type ToolId = GeneratedToolId;

export type ToolDef = {
  id: ToolId;
  readonly title: string;
  readonly description: string;
};

/** A graph editor's localised copy (the only non-analyzer tools). */
function graphDef(id: "filter" | "synth"): ToolDef {
  const ns = id === "filter" ? "filter" : "synth";
  return {
    id,
    get title() {
      return translate("graphs", `${ns}.title`);
    },
    get description() {
      return translate("graphs", `${ns}.description`);
    },
  };
}

export const TOOLS: ToolDef[] = [
  graphDef("filter"),
  graphDef("synth"),
  ...ANALYZERS.map((analyzer): ToolDef => {
    const id = analyzer.id;
    return {
      id,
      get title() {
        return analyzerTitle(id);
      },
      get description() {
        return analyzerDescription(id);
      },
    };
  }),
];

export function toolById(id: ToolId): ToolDef {
  const tool = TOOLS.find((item) => item.id === id);
  if (!tool) throw new Error(`unknown tool: ${id}`);
  return tool;
}

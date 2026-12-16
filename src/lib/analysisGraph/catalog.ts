import type { AnalysisNodeDef } from "../../bindings/AnalysisNodeDef";
import type { AnalysisParamDef } from "../../bindings/AnalysisParamDef";
import type { AnalysisPortDef } from "../../bindings/AnalysisPortDef";
import type { ParamKind } from "../../bindings/ParamKind";
import type { Section } from "../../bindings/Section";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import catalogJson from "../../bindings/analysisNodeCatalog.json";
import { rhaiDefaultParams } from "./snippets";

/**
 * The analysis-graph node catalog, generated from the one Rust catalog (`analysis_graph`)
 * into `src/bindings/analysisNodeCatalog.json` by `cargo test` (M48.E-d1). Do not hand-edit
 * the JSON: add a kind in Rust and regenerate.
 *
 * `AnalyzerId` / `VisualizerKind` remain the identity enums; this module only reads the
 * generated metadata (ports, params, hints) and normalizes the Rhai entry's sparse params.
 */

type RawParam = {
  key: string;
  label: string;
  kind: ParamKind;
  default?: JsonValue;
  min?: number | null;
  max?: number | null;
  step?: number | null;
  unit?: string | null;
  choices?: string[] | null;
  help?: string;
};

type RawNode = {
  kind: string;
  label: string;
  category: Section;
  inputPorts?: AnalysisPortDef[];
  outputPorts?: AnalysisPortDef[];
  params?: RawParam[];
  hint?: string;
};

function normalizeParam(raw: RawParam): AnalysisParamDef {
  return {
    key: raw.key,
    label: raw.label,
    kind: raw.kind,
    default: raw.default ?? null,
    min: raw.min ?? null,
    max: raw.max ?? null,
    step: raw.step ?? null,
    unit: raw.unit ?? null,
    choices: raw.choices ?? null,
    help: raw.help ?? "",
  };
}

function normalizeNode(raw: RawNode): AnalysisNodeDef {
  return {
    kind: raw.kind,
    label: raw.label,
    category: raw.category,
    inputPorts: raw.inputPorts ?? [],
    outputPorts: raw.outputPorts ?? [],
    params: (raw.params ?? []).map(normalizeParam),
    hint: raw.hint ?? "",
  };
}

/** Every analysis node kind in catalog order: analyzers, visualizer sinks, then `rhai`. */
export const ANALYSIS_NODE_KINDS: AnalysisNodeDef[] = (catalogJson as unknown as RawNode[]).map(
  normalizeNode,
);

const BY_KIND = new Map(ANALYSIS_NODE_KINDS.map((def) => [def.kind, def]));

export function analysisNodeKind(kind: string): AnalysisNodeDef | undefined {
  return BY_KIND.get(kind);
}

/** A node kind's default keyed params (a fresh node starts on its catalog defaults). */
export function analysisDefaultParams(def: AnalysisNodeDef): Record<string, JsonValue> {
  // The catalog's Rhai entry lists its params without defaults; a fresh node instead
  // starts on the default example snippet so it has a script and typed ports.
  if (def.kind === "rhai") return rhaiDefaultParams();
  return Object.fromEntries(def.params.map((param) => [param.key, param.default]));
}

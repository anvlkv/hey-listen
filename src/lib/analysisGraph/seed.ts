import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import { analysisDefaultParams, analysisNodeKind } from "./catalog";
import { RHAI_SEED_SNIPPET, rhaiSnippetParams } from "./snippets";

/**
 * The default analysis example (M48): a `spectrum` analyzer feeding a Rhai gain
 * transform feeding a `viz:spectrum` sink. It is what a fresh project opens with and what
 * the toolbar's Clear restores, so both the seed builder and the "is this still the
 * untouched example?" check (which hides the Results sidebar list until the user builds
 * something) read this one description.
 */

export interface SeedAnalysisNode {
  kind: string;
  params: Record<string, JsonValue>;
}

export interface SeedAnalysisEdge {
  /** Index into [`SEED_ANALYSIS_NODES`]. */
  source: number;
  /** Index into [`SEED_ANALYSIS_NODES`]. */
  target: number;
}

/** Left-to-right x positions of the example's three nodes. */
export const SEED_ANALYSIS_X: readonly number[] = [40, 360, 680];
/** Shared y position of the example's nodes. */
export const SEED_ANALYSIS_Y = 120;

function seedParams(
  kind: string,
  overrides?: Record<string, JsonValue>,
): Record<string, JsonValue> {
  const def = analysisNodeKind(kind);
  const defaults = def ? analysisDefaultParams(def) : {};
  return { ...defaults, ...(overrides ?? {}) };
}

export const SEED_ANALYSIS_NODES: SeedAnalysisNode[] = [
  { kind: "spectrum", params: seedParams("spectrum", { includeData: true, maxPoints: 256 }) },
  { kind: "rhai", params: seedParams("rhai", rhaiSnippetParams(RHAI_SEED_SNIPPET)) },
  { kind: "viz:spectrum", params: seedParams("viz:spectrum") },
];

export const SEED_ANALYSIS_EDGES: SeedAnalysisEdge[] = [
  { source: 0, target: 1 },
  { source: 1, target: 2 },
];

/** Deep JSON equality that ignores object key order (params arrive in arbitrary order). */
function sameJson(a: JsonValue | undefined, b: JsonValue | undefined): boolean {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((value, index) => sameJson(value, b[index]));
  }
  const left = a as Record<string, JsonValue>;
  const right = b as Record<string, JsonValue>;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => key in right && sameJson(left[key], right[key]));
}

/**
 * Whether the editor graph is still the untouched default example: the same kinds,
 * params and links, regardless of node ids or canvas positions.
 */
export function isDefaultAnalysisGraph(
  nodes: readonly {
    id: string;
    data: { kind: string; params: Record<string, JsonValue> };
  }[],
  edges: readonly { source: string; target: string }[],
): boolean {
  if (nodes.length !== SEED_ANALYSIS_NODES.length) return false;
  if (edges.length !== SEED_ANALYSIS_EDGES.length) return false;
  const matches = nodes.every((node, index) => {
    const seed = SEED_ANALYSIS_NODES[index];
    return node.data.kind === seed.kind && sameJson(node.data.params, seed.params);
  });
  if (!matches) return false;
  const indexOf = new Map(nodes.map((node, index) => [node.id, index]));
  return SEED_ANALYSIS_EDGES.every((seed, index) => {
    const edge = edges[index];
    return indexOf.get(edge.source) === seed.source && indexOf.get(edge.target) === seed.target;
  });
}

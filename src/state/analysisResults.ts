import type { JsonValue } from "../bindings/serde_json/JsonValue";
import { analysisNodeKind, visualizerKindOf } from "../lib/analysisGraph";
import { ANALYSIS_GRAPH } from "./analysisGraph";

/**
 * Analysis-graph result nodes (M48.I): every chart (`viz:*`) sink node is a named,
 * persistent entry in the Graphs sidebar list — like a subsystem — and opens its own
 * chart tab on click. The node's `label` param wins over the catalog label.
 */

export interface AnalysisResultRef {
  nodeId: string;
  kind: string;
  label: string;
}

function labelFromParams(kind: string, params: Record<string, JsonValue>): string {
  const custom = params.label;
  if (typeof custom === "string" && custom.trim() !== "") return custom.trim();
  return analysisNodeKind(kind)?.label ?? kind;
}

/** The chart (`viz:*`) nodes of the analysis graph, in graph order. */
export function analysisResults(): AnalysisResultRef[] {
  return ANALYSIS_GRAPH.nodes
    .filter((node) => visualizerKindOf(node.data.kind) !== null)
    .map((node) => ({
      nodeId: node.id,
      kind: node.data.kind,
      label: labelFromParams(node.data.kind, node.data.params),
    }));
}

/** The display name of one result node: its custom `label` or the catalog label. */
export function visualizerLabel(nodeId: string): string {
  const node = ANALYSIS_GRAPH.nodes.find((current) => current.id === nodeId);
  if (!node) return nodeId;
  return labelFromParams(node.data.kind, node.data.params);
}

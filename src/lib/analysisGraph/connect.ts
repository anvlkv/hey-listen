import { handlePort, reachesVia } from "../graph/spec";
import { translate } from "../i18nT";
import { analysisPorts, analysisOutputEdgeType, type AnalysisNodeShape } from "./ports";

/**
 * Pure connection validation for the analysis editor: one source per input, no
 * self-links, no cycles, in-range ports, and an exact `Family` match for typed sinks
 * (visualizer inputs; Rhai inputs are untyped in M48.C).
 */

export interface AnalysisConnectNode {
  id: string;
  data: AnalysisNodeShape;
}

export interface AnalysisConnectEdge {
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

export function analysisConnectionProblem(
  nodes: readonly AnalysisConnectNode[],
  edges: readonly AnalysisConnectEdge[],
  source: string,
  target: string,
  sourceHandle?: string | null,
  targetHandle?: string | null,
): string | null {
  if (source === target) return translate("graphs", "warnings.self");
  const sourceNode = nodes.find((node) => node.id === source);
  const targetNode = nodes.find((node) => node.id === target);
  if (!sourceNode || !targetNode) return translate("graphs", "analysis.invalidConnection");
  const outPort = handlePort(sourceHandle);
  const inPort = handlePort(targetHandle);
  const sourceOut = analysisPorts(sourceNode.data).outputs;
  const targetIn = analysisPorts(targetNode.data).inputs;
  if (outPort >= sourceOut.length || inPort >= targetIn.length) {
    return translate("graphs", "analysis.invalidConnection");
  }
  const occupied = edges.some(
    (edge) => edge.target === target && handlePort(edge.targetHandle) === inPort,
  );
  if (occupied) return translate("graphs", "warnings.inputOccupied");
  if (reachesVia(edges, target, source)) return translate("graphs", "warnings.loop");
  if (targetNode.data.kind !== "rhai" && targetNode.data.kind !== "export") {
    const expected = targetIn[inPort].edgeType.family;
    const actual = analysisOutputEdgeType(sourceNode.data, outPort)?.family;
    if (actual && actual !== expected) {
      return translate("graphs", "analysis.typeMismatch", { expected, actual });
    }
  }
  return null;
}

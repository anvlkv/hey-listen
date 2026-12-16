import type { SetStoreFunction } from "solid-js/store";
import type { Edge, Node } from "@dschz/solid-flow";
import type { JsonValue } from "../bindings/serde_json/JsonValue";

/**
 * The analysis graph's editor node and handle (M48.E): the keyed, mixed-type
 * `AnalysisNode` shape (`params: Record<string, JsonValue>`) rather than the audio
 * `GraphNode`'s positional numeric params. Kept apart from the audio handles so the
 * audio editor paths stay untouched.
 */
export type AnalysisGraphNodeData = {
  kind: string;
  params: Record<string, JsonValue>;
  graph: "analysis";
} & Record<string, unknown>;

export type AnalysisGraphNode = Node<AnalysisGraphNodeData, "analysis">;

export interface AnalysisGraphHandle {
  nodes: AnalysisGraphNode[];
  edges: Edge[];
  setNodes: SetStoreFunction<AnalysisGraphNode[]>;
  setEdges: SetStoreFunction<Edge[]>;
}

let analysisHandle: AnalysisGraphHandle | undefined;

export function registerAnalysisGraph(handle: AnalysisGraphHandle) {
  analysisHandle = handle;
}

export function analysisGraphHandle(): AnalysisGraphHandle {
  if (!analysisHandle) throw new Error("no analysis graph registered");
  return analysisHandle;
}

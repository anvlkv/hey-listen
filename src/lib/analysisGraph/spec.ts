import type { AnalysisGraphSpec } from "../../bindings/AnalysisGraphSpec";
import type { GraphEdge as SpecGraphEdge } from "../../bindings/GraphEdge";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import { handlePort } from "../graph/spec";

/**
 * The analysis graph's interchange shape is [`AnalysisGraphSpec`] (keyed mixed-type
 * `params`, named nodes, positional port indices) — a sibling of the audio `GraphSpec`,
 * which is positional `params: number[]`.
 *
 * The editor keeps the same shape with solid-flow's render fields (`position`, `type`,
 * `sourceHandle`/`targetHandle`), so these converters are the only place the two meet.
 */

/** A node as the analysis editor stores it (the spec's `AnalysisNode` + render fields). */
export interface AnalysisEditorNodeShape {
  id: string;
  data: { kind: string; params: Record<string, JsonValue> };
}

/** An editor edge shape (solid-flow `Edge`, structurally). */
export interface AnalysisEditorEdgeShape {
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

/** The persisted editor layout for `LAYOUT.graphs.analysis`: keyed params + positions. */
export interface AnalysisGraphLayout {
  nodes: {
    id: string;
    position: { x: number; y: number };
    data: { kind: string; params: Record<string, JsonValue> };
  }[];
  edges: {
    id: string;
    source: string;
    target: string;
    sourceHandle?: string | null;
    targetHandle?: string | null;
  }[];
}

/** Convert the editor stores into the IPC `AnalysisGraphSpec` (keyed params retained). */
export function toAnalysisSpec(
  nodes: readonly AnalysisEditorNodeShape[],
  edges: readonly AnalysisEditorEdgeShape[],
): AnalysisGraphSpec {
  return {
    nodes: nodes.map((node) => ({
      id: node.id,
      kind: node.data.kind,
      params: node.data.params,
    })),
    edges: edges.map((edge): SpecGraphEdge => ({
      from: edge.source,
      fromPort: handlePort(edge.sourceHandle),
      to: edge.target,
      toPort: handlePort(edge.targetHandle),
    })),
  };
}

/** A restored analysis editor node (before the store takes ownership). */
export interface RestoredAnalysisNode {
  id: string;
  type: "analysis";
  position: { x: number; y: number };
  data: { kind: string; params: Record<string, JsonValue>; graph: "analysis" };
}

/** A restored analysis editor edge. */
export interface RestoredAnalysisEdge {
  id: string;
  type: "analysis";
  source: string;
  target: string;
  sourceHandle: string;
  targetHandle: string;
}

/** Restore editor nodes/edges from an `AnalysisGraphSpec` (positions on a simple grid). */
export function fromAnalysisSpec(spec: AnalysisGraphSpec): {
  nodes: RestoredAnalysisNode[];
  edges: RestoredAnalysisEdge[];
} {
  return {
    nodes: spec.nodes.map((node, index) => ({
      id: node.id,
      type: "analysis",
      position: { x: 60 + (index % 4) * 220, y: 60 + Math.floor(index / 4) * 160 },
      data: { kind: node.kind, params: node.params, graph: "analysis" },
    })),
    edges: spec.edges.map((edge, index) => ({
      id: `edge-${edge.from}-${edge.to}-${index}`,
      type: "analysis",
      source: edge.from,
      target: edge.to,
      sourceHandle: String(edge.fromPort),
      targetHandle: String(edge.toPort),
    })),
  };
}

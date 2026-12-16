import { createStore } from "solid-js/store";
import type { AnalysisGraphSpec } from "../bindings/AnalysisGraphSpec";
import type { JsonValue } from "../bindings/serde_json/JsonValue";
import {
  analysisDefaultParams,
  analysisNodeKind,
  fromAnalysisSpec,
  toAnalysisSpec,
  type AnalysisGraphLayout,
} from "../lib/analysisGraph";
import { DROP_NODE_HEIGHT, DROP_NODE_WIDTH } from "../lib/graphDrop";
import { layoutGraph } from "../lib/graphLayout";
import {
  registerAnalysisGraph,
  type AnalysisGraphHandle,
  type AnalysisGraphNode,
} from "./analysisHandle";
import type { GraphEdge } from "./graphHandles";

/**
 * The analysis-graph editor store (M48.E): the project's one analysis graph, keyed by
 * `AnalysisNode` params (mixed-type JSON), separate from the audio filter/synth stores
 * whose params are positional numbers. Registered in [`graphHandles`](./graphHandles.ts)
 * so `graphFor("analysis")` resolves it like any other scope.
 *
 * It is seeded with the default example graph (`spectrum → viz:spectrum`), like the
 * filter/synth seeds, and survives its Workbench tab closing (module-scope store).
 */

let nextId = 1;

function idStem(kind: string): string {
  return kind.replace(/[^a-zA-Z0-9]+/g, "-");
}

function makeNode(
  kind: string,
  position: { x: number; y: number },
  overrides?: Record<string, JsonValue>,
): AnalysisGraphNode {
  const def = analysisNodeKind(kind);
  const defaults = def ? analysisDefaultParams(def) : {};
  return {
    id: `${idStem(kind)}-${nextId++}`,
    type: "analysis",
    position: { ...position },
    data: {
      kind,
      params: { ...defaults, ...(overrides ?? {}) },
      graph: "analysis",
    },
  };
}

function link(source: string, target: string, targetPort = 0): GraphEdge {
  return {
    id: `edge-${nextId++}`,
    type: "analysis",
    source,
    target,
    sourceHandle: "0",
    targetHandle: String(targetPort),
  };
}

/** The fresh analysis graph: a `spectrum` analyzer feeding a `viz:spectrum` sink. */
export function seedAnalysisGraph(): {
  nodes: AnalysisGraphNode[];
  edges: GraphEdge[];
} {
  const analyzer = makeNode("spectrum", { x: 40, y: 120 }, { includeData: true, maxPoints: 256 });
  const sink = makeNode("viz:spectrum", { x: 420, y: 120 });
  return { nodes: [analyzer, sink], edges: [link(analyzer.id, sink.id)] };
}

const initial = seedAnalysisGraph();
const [nodes, setNodes] = createStore<AnalysisGraphNode[]>(initial.nodes);
const [edges, setEdges] = createStore<GraphEdge[]>(initial.edges);
const handle: AnalysisGraphHandle = { nodes, edges, setNodes, setEdges };
registerAnalysisGraph(handle);

/** The analysis graph handle (`graphFor("analysis")` is the same store). */
export const ANALYSIS_GRAPH = handle;

/** Append a node of `kind`, staggered so nodes do not stack. */
export function addAnalysisNode(
  kind: string,
  params?: Record<string, JsonValue>,
): AnalysisGraphNode {
  const count = handle.nodes.length;
  const node = makeNode(
    kind,
    {
      x: 60 + (count % 4) * 220,
      y: 60 + Math.floor(count / 4) * 160,
    },
    params,
  );
  handle.setNodes((current) => [...current, node]);
  return node;
}

/** Append a node of `kind` at a flow position (a palette drop). */
export function addAnalysisNodeAt(
  kind: string,
  position: { x: number; y: number },
  params?: Record<string, JsonValue>,
): AnalysisGraphNode {
  const node = makeNode(kind, position, params);
  handle.setNodes((current) => [...current, node]);
  return node;
}

/** Update one keyed parameter of a node in place. */
export function updateAnalysisParam(id: string, key: string, value: JsonValue) {
  handle.setNodes((node) => node.id === id, "data", "params", key, value);
}

/**
 * Remove one keyed parameter from a node. Used where a key's presence is meaningful
 * (`rhai`'s `script` / `scriptFile` are mutually exclusive; a present key with `null`
 * still counts as supplied to the core).
 */
export function removeAnalysisParam(id: string, key: string) {
  handle.setNodes(
    (node) => node.id === id,
    "data",
    "params",
    (params) => {
      if (!(key in params)) return params;
      const next = { ...params };
      delete next[key];
      return next;
    },
  );
}

/** Reset every parameter of one node to its kind's defaults. */
export function resetAnalysisNode(id: string) {
  const node = handle.nodes.find((current) => current.id === id);
  const def = node ? analysisNodeKind(node.data.kind) : undefined;
  if (!node || !def) return;
  handle.setNodes((item) => item.id === id, "data", "params", analysisDefaultParams(def));
}

/** Persist a node's position (mirrored from the flow on drag stop). */
export function setAnalysisNodePosition(id: string, position: { x: number; y: number }) {
  handle.setNodes((node) => node.id === id, "position", position);
}

/** Apply a batch of computed positions (the autolayout action). */
export function setAnalysisPositions(positions: Record<string, { x: number; y: number }>) {
  for (const [id, position] of Object.entries(positions)) {
    handle.setNodes((node) => node.id === id, "position", position);
  }
}

export function removeAnalysisEdges(ids: ReadonlySet<string>) {
  if (!ids.size) return;
  handle.setEdges((current) => current.filter((edge) => !ids.has(edge.id)));
}

export function removeAnalysisNodes(ids: ReadonlySet<string>) {
  if (!ids.size) return;
  handle.setNodes((current) => current.filter((node) => !ids.has(node.id)));
}

/** Remove every node and link. */
export function clearAnalysisGraph() {
  handle.setEdges([]);
  handle.setNodes([]);
}

/** Reset the graph to the default example graph (the toolbar's Clear action). */
export function resetAnalysisGraph() {
  const seeded = seedAnalysisGraph();
  handle.setEdges(seeded.edges);
  handle.setNodes(seeded.nodes);
}

/** The analysis graph as the IPC `AnalysisGraphSpec` (keyed params retained). */
export function analysisGraphSpec(): AnalysisGraphSpec {
  return toAnalysisSpec(handle.nodes, handle.edges);
}

/** The editor layout persisted in `LAYOUT.graphs.analysis` (positions included). */
export function analysisGraphLayout(): AnalysisGraphLayout {
  return {
    nodes: handle.nodes.map((node) => ({
      id: node.id,
      position: { x: node.position.x, y: node.position.y },
      data: { kind: node.data.kind, params: node.data.params },
    })),
    edges: handle.edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle ?? null,
      targetHandle: edge.targetHandle ?? null,
    })),
  };
}

/** Keep generated ids from colliding with restored ones. */
function bumpIds(items: { id: string }[]) {
  for (const item of items) {
    const match = /-(\d+)$/.exec(item.id);
    if (match) nextId = Math.max(nextId, Number(match[1]) + 1);
  }
}

/** Restore the editor store from a saved project / shared UI state. */
export function loadAnalysisGraph(layout: AnalysisGraphLayout | undefined) {
  if (!layout?.nodes?.length) {
    resetAnalysisGraph();
    return;
  }
  const restoredNodes: AnalysisGraphNode[] = layout.nodes.map((node, index) => ({
    id: node.id,
    type: "analysis",
    position: node.position ?? { x: 60 + (index % 4) * 220, y: 60 + Math.floor(index / 4) * 160 },
    data: { kind: node.data.kind, params: node.data.params ?? {}, graph: "analysis" },
  }));
  const restoredEdges: GraphEdge[] = (layout.edges ?? []).map((edge) => ({
    id: edge.id,
    type: "analysis",
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle ?? "0",
    targetHandle: edge.targetHandle ?? "0",
  }));
  handle.setEdges(restoredEdges);
  handle.setNodes(restoredNodes);
  bumpIds([...restoredNodes, ...restoredEdges]);
}

/** Replace the graph from an `AnalysisGraphSpec`, laying it out once. */
export function loadAnalysisSpec(spec: AnalysisGraphSpec) {
  const restored = fromAnalysisSpec(spec);
  const positions = layoutGraph(
    restored.nodes.map((node) => ({
      id: node.id,
      width: DROP_NODE_WIDTH,
      height: DROP_NODE_HEIGHT,
    })),
    restored.edges
      .filter((edge) => edge.source !== edge.target)
      .map((edge) => ({ source: edge.source, target: edge.target })),
  );
  const restoredNodes: AnalysisGraphNode[] = restored.nodes.map((node) => ({
    ...node,
    position: positions[node.id] ?? node.position,
  }));
  handle.setEdges(restored.edges);
  handle.setNodes(restoredNodes);
  bumpIds([...restoredNodes, ...restored.edges]);
}

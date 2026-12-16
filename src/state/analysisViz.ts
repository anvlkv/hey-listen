import { createSignal } from "solid-js";
import type { AnalysisGraphSpec } from "../bindings/AnalysisGraphSpec";
import type { EdgeType } from "../bindings/EdgeType";
import type { ResultSummary } from "../bindings/ResultSummary";
import type { JsonValue } from "../bindings/serde_json/JsonValue";
import type { VisualizerKind } from "../bindings/VisualizerKind";
import { analysisNodeKind } from "../lib/analysisGraph";
import { errorMessage, invoke } from "../lib/ipc";
import { ANALYSIS_GRAPH, analysisGraphSpec } from "./analysisGraph";
import { openVisualizerTab } from "./workbench";

/**
 * Analysis-graph runs and their visualizer results (M48.E-d2b).
 *
 * `run_analysis_graph` returns one envelope for the whole graph:
 * `{ graph, window, params, nodes, rhai, visualizers }`. `nodes` and `rhai` are keyed
 * by node id (analyzer envelopes / Rhai ports); `visualizers` maps each `viz:*` sink
 * **node id** to `{ kind, edgeType, value }`. The frontend keeps the visualizer map in
 * this store under the same node id, and each sink renders in a Workbench tab addressed
 * `visualizer:<nodeId>` (see `lib/analysisGraph/visualizerTab.ts`).
 */

export interface VisualizerResult {
  kind: VisualizerKind;
  edgeType: EdgeType;
  /** The shaped upstream value the core handed the sink. */
  value: JsonValue;
}

export interface AnalyzerNodeResult {
  kind: string;
  edgeType: EdgeType;
  summary: ResultSummary;
  result?: JsonValue;
}

export interface RhaiPortResult {
  name: string;
  edgeType: EdgeType;
  value: JsonValue;
}

/** The full response envelope shared by the app command and the headless MCP path. */
export interface AnalysisGraphEnvelope {
  graph: "analysis";
  window: { start: number; end: number };
  params: JsonValue;
  nodes: Record<string, AnalyzerNodeResult>;
  rhai: Record<string, { ports: RhaiPortResult[] }>;
  visualizers: Record<string, VisualizerResult>;
}

/** Optional global response shaping for a graph run (mirrors `run_analysis`). */
export interface AnalysisGraphRunOptions {
  shape?: "summary" | "compact" | "full";
  maxPoints?: number;
  compactAxis?: boolean;
}

/**
 * Invoke the core's analysis-graph command over the window's current state.
 *
 * Without `options` the command returns each node's own shaping (the app's visualizer
 * tabs need the raw arrays). The MCP bridge passes `options` to bound the response.
 */
export function invokeAnalysisGraph(
  spec: AnalysisGraphSpec,
  options?: AnalysisGraphRunOptions,
): Promise<AnalysisGraphEnvelope> {
  return invoke<AnalysisGraphEnvelope>("run_analysis_graph", {
    request: { graph: spec, ...options },
  });
}

const [visualizerResults, setVisualizerResults] = createSignal<Record<string, VisualizerResult>>(
  {},
);
const [visualizerLoading, setVisualizerLoading] = createSignal(false);
const [visualizerError, setVisualizerError] = createSignal<string | null>(null);

export { visualizerLoading, visualizerError };

/** The latest computed result for one visualizer sink node, or `null`. */
export function visualizerFor(nodeId: string): VisualizerResult | null {
  return visualizerResults()[nodeId] ?? null;
}

/** A sink tab's display title: the catalog label for its visualizer kind. */
function visualizerTitle(nodeId: string): string {
  const node = ANALYSIS_GRAPH.nodes.find((current) => current.id === nodeId);
  const kind = node ? analysisNodeKind(node.data.kind) : undefined;
  return `${kind?.label ?? "Visualizer"} · ${nodeId}`;
}

/**
 * Store the visualizer values from a run envelope and open/focus one Workbench tab per
 * visualizer sink. Shared by the UI Run button and the MCP bridge so a graph run from an
 * agent is visible in the window too (the envelope's `visualizers` map is keyed by the
 * sink node id, the same key the tab and store use).
 */
export function showVisualizerResults(envelope: AnalysisGraphEnvelope) {
  const results = envelope.visualizers ?? {};
  setVisualizerResults({ ...results });
  for (const nodeId of Object.keys(results)) {
    openVisualizerTab(nodeId, visualizerTitle(nodeId));
  }
}

/**
 * Run the current analysis graph, store every visualizer value and open/focus one
 * Workbench tab per visualizer sink. A graph with no visualizer still runs and returns
 * its envelope (compute-only).
 */
export async function runAnalysisGraphAndShow(): Promise<AnalysisGraphEnvelope> {
  setVisualizerLoading(true);
  setVisualizerError(null);
  try {
    const envelope = await invokeAnalysisGraph(analysisGraphSpec());
    showVisualizerResults(envelope);
    return envelope;
  } catch (err) {
    setVisualizerError(errorMessage(err));
    throw err;
  } finally {
    setVisualizerLoading(false);
  }
}

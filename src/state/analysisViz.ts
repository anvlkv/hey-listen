import { createSignal } from "solid-js";
import type { AnalysisGraphSpec } from "../bindings/AnalysisGraphSpec";
import type { EdgeType } from "../bindings/EdgeType";
import type { PointSelection } from "../bindings/PointSelection";
import type { ResultSummary } from "../bindings/ResultSummary";
import type { JsonValue } from "../bindings/serde_json/JsonValue";
import type { VisualizerKind } from "../bindings/VisualizerKind";
import { errorMessage, invoke } from "../lib/ipc";
import { analysisGraphSpec } from "./analysisGraph";
import { visualizerLabel } from "./analysisResults";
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

export interface RhaiNodeResult {
  ports: RhaiPortResult[];
  /** `print` / `debug` lines emitted by the script on the last run. */
  console?: string[];
}

/** The full response envelope shared by the app command and the headless MCP path. */
export interface AnalysisGraphEnvelope {
  graph: "analysis";
  window: { start: number; end: number };
  params: JsonValue;
  nodes: Record<string, AnalyzerNodeResult>;
  rhai: Record<string, RhaiNodeResult>;
  visualizers: Record<string, VisualizerResult>;
  exports?: Record<string, { path: string; format: string; bytes: number }>;
}

/** Optional global response shaping for a graph run (mirrors `run_analysis`). */
export interface AnalysisGraphRunOptions {
  shape?: "summary" | "compact" | "full";
  maxPoints?: number;
  maxPointsMode?: PointSelection;
  compactAxis?: boolean;
  /** Cancellation token for the core run (`cancel_analysis`), used by the agent stop button. */
  requestId?: number;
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
const [rhaiResults, setRhaiResults] = createSignal<Record<string, RhaiNodeResult>>({});
const [visualizerLoading, setVisualizerLoading] = createSignal(false);
const [visualizerError, setVisualizerError] = createSignal<string | null>(null);

export { visualizerLoading, visualizerError };

/** The `print` / `debug` lines a Rhai node emitted on the last run. */
export function rhaiConsoleFor(nodeId: string): string[] {
  return rhaiResults()[nodeId]?.console ?? [];
}

/** The latest computed result for one visualizer sink node, or `null`. */
export function visualizerFor(nodeId: string): VisualizerResult | null {
  return visualizerResults()[nodeId] ?? null;
}

/**
 * Store the visualizer values from a run envelope, and — only when `open` is set —
 * open/focus one Workbench tab per visualizer sink. The UI Run button does not open
 * charts (M48.I): a result opens from the Results sidebar entry or the node's button.
 * The MCP bridge passes `open: true` so an agent-driven run is visible in the window.
 */
export function showVisualizerResults(
  envelope: AnalysisGraphEnvelope,
  options?: { open?: boolean },
) {
  const results = envelope.visualizers ?? {};
  setVisualizerResults({ ...results });
  setRhaiResults({ ...(envelope.rhai ?? {}) });
  if (!options?.open) return;
  for (const nodeId of Object.keys(results)) {
    openVisualizerTab(nodeId, visualizerLabel(nodeId));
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

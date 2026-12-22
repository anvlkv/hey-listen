import { deepClone } from "../../lib/clone";
import { invoke } from "../../lib/ipc";
import { NODE_KINDS, toSpec } from "../../lib/graph";
import {
  ANALYSIS_NODE_KINDS,
  analysisDefaultParams,
  analysisNodeKind,
  emitAnalysisGraphDot,
} from "../../lib/analysisGraph";
import type { AnalysisGraphSpec } from "../../bindings/AnalysisGraphSpec";
import type { AnalysisNodeDef } from "../../bindings/AnalysisNodeDef";
import type { Backend } from "../../bindings/Backend";
import {
  ANALYSIS_GRAPH,
  analysisGraphLayout,
  analysisGraphSpec,
  clearAnalysisGraph,
  loadAnalysisSpec,
} from "../analysisGraph";
import {
  invokeAnalysisGraph,
  showVisualizerResults,
  type AnalysisGraphRunOptions,
} from "../analysisViz";
import {
  filterEnabled,
  filterError,
  flushFilterGraph,
  graphLayout,
  loadGraph,
  loadSpec,
  setFilterEnabled,
  type GraphLayout,
} from "../graph";
import { resetSystems } from "../workbench";
import {
  asArgs,
  bool,
  graphKind,
  optionalBool,
  optionalNum,
  pointSelection,
  str,
  type Args,
} from "./args";
import { analysisSpecArg, graphSpecArg } from "./graphArgs";
import { beginAnalysisRequest } from "./cancel";
import { followsView } from "./context";

/**
 * The live-app MCP handlers for the graph tools: the audio filter/synth editors plus the
 * analysis graph (M48.E). Kept in their own module beside `analyze`/`compare`/`export` so
 * `dispatch.ts` stays a thin routing table.
 *
 * The analysis graph answers from the editor stores: the catalog and layout/spec come
 * straight from the analysis stores, DOT is emitted/parsed by the frontend codec (the
 * core exposes `run_analysis_graph` but no analysis-DOT command), and `run_analysis_graph`
 * invokes the app command against the current window state.
 */

export function listNodes(args: Args) {
  return args.graph === "analysis" ? ANALYSIS_NODE_KINDS : NODE_KINDS;
}

export function getNode(args: Args) {
  if (args.graph === "analysis") {
    const kind = str(args, "kind");
    const def = analysisNodeKind(kind);
    if (!def) throw new Error(`unknown analysis node kind: ${kind}`);
    return { node: def, dot: analysisDotSkeleton(def) };
  }
  return invoke<Record<string, unknown>>("graph_node_detail", { kind: str(args, "kind") });
}

/** A ready-to-paste DOT skeleton for one analysis kind, with every param at its default.
 * A Rhai node's ports are declared per instance, so it has no static skeleton. */
function analysisDotSkeleton(def: AnalysisNodeDef): string | null {
  if (def.kind === "rhai") return null;
  return emitAnalysisGraphDot({
    nodes: [{ id: "node", kind: def.kind, params: analysisDefaultParams(def) }],
    edges: [],
  });
}

export async function getGraph(args: Args) {
  const graph = graphKind(args);
  if (graph === "analysis") {
    const spec = analysisGraphSpec();
    return {
      graph,
      layout: deepClone(analysisGraphLayout()),
      spec,
      dot: emitAnalysisGraphDot(spec),
      warnings: [],
    };
  }
  const layout = deepClone(graphLayout(graph));
  const dot = await invoke<string>("graph_dot", { spec: toSpec(layout.nodes, layout.edges) });
  return { graph, layout, dot };
}

export async function setFilterGraph(args: Args) {
  const spec = await graphSpecArg(args);
  resetSystems("filter");
  if (spec?.nodes.length) loadSpec("filter", spec);
  else if ("graph" in args) loadGraph("filter", undefined);
  if ("enabled" in args) setFilterEnabled(bool(args, "enabled"));
  await flushFilterGraph();
  return { enabled: filterEnabled(), error: filterError() };
}

export function setSynthGraph(args: Args) {
  resetSystems("synth");
  loadGraph("synth", asArgs(args.graph) as Partial<GraphLayout>);
  return { layout: deepClone(graphLayout("synth")) };
}

export async function setAnalysisGraph(args: Args) {
  if (!("graph" in args) && !("graphFile" in args)) {
    throw new Error("`graph` or `graphFile` is required (pass `graph: null` to clear)");
  }
  const spec = await analysisSpecArg(args);
  clearAnalysisGraph();
  if (spec && spec.nodes.length) loadAnalysisSpec(spec);
  return { graph: "analysis", installed: ANALYSIS_GRAPH.nodes.length > 0 };
}

/** Invoke the graph command with its own cancel token, aborting the core compute on stop. */
async function runGraph(
  spec: AnalysisGraphSpec,
  options: AnalysisGraphRunOptions | undefined,
  signal?: AbortSignal,
) {
  if (signal?.aborted) throw new Error("cancelled");
  const { requestId, release } = beginAnalysisRequest(signal);
  try {
    return await invokeAnalysisGraph(spec, { ...options, requestId });
  } finally {
    release();
  }
}

export async function runAnalysisGraph(args: Args, backend: Backend, signal?: AbortSignal) {
  const supplied = await analysisSpecArg(args);
  const oneShot = !!supplied && supplied.nodes.length > 0;
  const spec = oneShot ? supplied! : analysisGraphSpec();
  if (!spec.nodes.length) {
    throw new Error(
      "`run_analysis_graph` needs a `graph` or `graphFile` — no analysis graph is installed",
    );
  }
  const summaryOnly = optionalBool(args, "summaryOnly") ?? false;
  const includeData = optionalBool(args, "includeData") ?? false;
  if (summaryOnly && includeData) {
    throw new Error("`summaryOnly` and `includeData` are mutually exclusive");
  }
  const shape: "summary" | "compact" | "full" = summaryOnly
    ? "summary"
    : includeData
      ? "full"
      : "compact";
  const maxPoints = optionalNum(args, "maxPoints");
  const maxPointsMode = pointSelection(args, maxPoints);
  const compactAxis = args.axis === "compact";
  const options = {
    shape,
    ...(maxPoints != null ? { maxPoints } : {}),
    ...(maxPointsMode ? { maxPointsMode } : {}),
    ...(compactAxis ? { compactAxis } : {}),
  };

  // A one-shot graph is not in the editor, so there are no sink tabs to populate; return
  // the bounded envelope directly.
  if (oneShot) return runGraph(spec, options, signal);

  // Installed graph: populate the window with the full node-shaped values (the charts
  // need the arrays) and open the visualizer tabs, then return the bounded envelope the
  // agent asked for. `includeData` already carries the visualizer values, so one run
  // covers both.
  // Visualizer tabs follow the UI only in a visible backend (M49.B).
  const open = followsView(backend);
  if (includeData) {
    const envelope = await runGraph(spec, options, signal);
    showVisualizerResults(envelope, { open });
    return envelope;
  }
  showVisualizerResults(await runGraph(spec, undefined, signal), { open });
  return runGraph(spec, options, signal);
}

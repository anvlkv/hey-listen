import type { AnalysisGraphSpec } from "../../bindings/AnalysisGraphSpec";
import { parseAnalysisGraphText } from "../../lib/analysisGraph";
import { invoke } from "../../lib/ipc";
import type { GraphSpec } from "../../lib/graph";
import { optionalStr } from "./args";

/**
 * The graph an agent sent: a `graphFile` path, inline DOT text, or a legacy JSON
 * `GraphSpec`. `undefined` means the call did not supply a graph at all.
 */
export async function graphSpecArg(args: Record<string, unknown>): Promise<GraphSpec | undefined> {
  const path = optionalStr(args, "graphFile");
  if (path) return invoke<GraphSpec>("graph_read_file", { path });
  if (!("graph" in args)) return undefined;
  const graph = args.graph;
  if (graph === null) return { nodes: [], edges: [] };
  if (typeof graph === "string") return invoke<GraphSpec>("graph_from_dot", { dot: graph });
  return graph as GraphSpec;
}

/**
 * Read a text file through the core. The app exposes no generic text-read command;
 * `import_theme_file` returns the raw content of any existing file (the frontend
 * validates theme files), so the analysis-graph `graphFile` path reuses it.
 */
async function readTextFile(path: string): Promise<string> {
  return invoke<string>("import_theme_file", { path });
}

function asAnalysisSpec(value: unknown): AnalysisGraphSpec {
  if (value == null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("`graph` must be DOT text, an AnalysisGraphSpec object, or null");
  }
  const spec = value as { nodes?: unknown; edges?: unknown };
  if (!Array.isArray(spec.nodes) || !Array.isArray(spec.edges)) {
    throw new Error("invalid analysis graph: expected `nodes` and `edges` arrays");
  }
  return spec as unknown as AnalysisGraphSpec;
}

/**
 * The analysis graph an agent sent: a `graphFile` path (`.dot`/`.gv`/`.json`), inline
 * DOT or JSON text, or an `AnalysisGraphSpec` object (`null` clears). `undefined` when
 * neither key is present.
 */
export async function analysisSpecArg(
  args: Record<string, unknown>,
): Promise<AnalysisGraphSpec | undefined> {
  const path = optionalStr(args, "graphFile");
  if (path) return parseAnalysisGraphText(await readTextFile(path));
  if (!("graph" in args)) return undefined;
  const graph = args.graph;
  if (graph === null) return { nodes: [], edges: [] };
  if (typeof graph === "string") return parseAnalysisGraphText(graph);
  return asAnalysisSpec(graph);
}

import { handlePort, reachesVia, type GraphScope } from "../../lib/graph";
import { translate } from "../../lib/i18nT";
import { clearGraphWarning, graphFor } from "../../state/graph";

/** Whether `to` is reachable from `from` following existing edges. */
export function reaches(graph: GraphScope, from: string, to: string): boolean {
  return reachesVia(graphFor(graph).edges, from, to);
}

/**
 * Why a proposed connection is invalid, or `null` if it is fine.
 *
 * Mirrors the core's rules (`audio/graph/`): one source per input, no self-links,
 * no cycles.
 */
export function connectionProblem(
  graph: GraphScope,
  source: string,
  target: string,
  targetHandle?: string | null,
): string | null {
  if (source === target) return translate("graphs", "warnings.self");
  const port = handlePort(targetHandle);
  const occupied = graphFor(graph).edges.some(
    (edge) => edge.target === target && handlePort(edge.targetHandle) === port,
  );
  if (occupied) return translate("graphs", "warnings.inputOccupied");
  if (reaches(graph, target, source)) return translate("graphs", "warnings.loop");
  return null;
}

/** Add a new edge to our store unless the library already mirrored it (idempotent). */
export function onConnected(
  graph: GraphScope,
  id: string,
  source: string,
  target: string,
  sourceHandle: string | null | undefined,
  targetHandle: string | null | undefined,
) {
  clearGraphWarning();
  const handle = graphFor(graph);
  const exists = handle.edges.some(
    (edge) =>
      edge.id === id ||
      (edge.source === source &&
        edge.target === target &&
        handlePort(edge.sourceHandle) === handlePort(sourceHandle) &&
        handlePort(edge.targetHandle) === handlePort(targetHandle)),
  );
  if (!exists) {
    handle.setEdges((edges) => [
      ...edges,
      {
        id,
        source,
        target,
        sourceHandle: sourceHandle ?? undefined,
        targetHandle: targetHandle ?? undefined,
      },
    ]);
  }
}

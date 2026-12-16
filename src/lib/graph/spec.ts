import { nodeKind } from "./palette";
import { rowsOf } from "./table";
import type {
  GraphSpec,
  SpecInputEdge,
  SpecInputNode,
  SpecOutputEdge,
  SpecOutputNode,
} from "./types";

/** A handle id as a port index (`"0"`/`"1"` → 0/1; missing → 0). */
export function handlePort(handle: string | null | undefined): number {
  const port = Number(handle);
  return Number.isInteger(port) && port >= 0 ? port : 0;
}

/** Whether `to` is reachable from `from` following `edges` (the cycle check). */
export function reachesVia(
  edges: readonly { source: string; target: string }[],
  from: string,
  to: string,
): boolean {
  const stack = [from];
  const seen = new Set<string>();
  while (stack.length) {
    const node = stack.pop() as string;
    if (node === to) return true;
    if (seen.has(node)) continue;
    seen.add(node);
    for (const edge of edges) {
      if (edge.source === node) stack.push(edge.target);
    }
  }
  return false;
}

/** Convert editor nodes/edges into the IPC graph spec (positional params). */
export function toSpec(
  nodes: readonly SpecInputNode[],
  edges: readonly SpecInputEdge[],
): GraphSpec {
  return {
    nodes: nodes.map((node) => {
      const def = nodeKind(node.data.kind);
      const params = def
        ? def.params.map((param) => node.data.params[param.key] ?? param.default)
        : [];
      // A kind with a variadic table appends its rows after the named params — the flat
      // `Vec<f32>` the core reads and DOT packs into one attribute.
      if (def?.table) params.push(...rowsOf(def.kind, node.data.table));
      // A subsystem node carries its nested graph; every other kind writes `null`.
      return {
        id: node.id,
        kind: node.data.kind,
        params,
        subgraph: node.data.subgraph ?? null,
      };
    }),
    edges: edges.map((edge) => ({
      from: edge.source,
      fromPort: handlePort(edge.sourceHandle),
      to: edge.target,
      toPort: handlePort(edge.targetHandle),
    })),
  };
}

/**
 * Restore editor nodes/edges from a spec — the reverse of [`toSpec`], used when a
 * DOT file or an MCP `GraphSpec` replaces a graph. Node **positions** are not part
 * of the interchange, so this puts them on a simple grid; the caller
 * ([`loadSpec`](../state/graphHandles.ts)) lays the graph out before it shows.
 */
export function fromSpec(spec: GraphSpec): {
  nodes: SpecOutputNode[];
  edges: SpecOutputEdge[];
} {
  const nodes = spec.nodes.map((node, index) => {
    const def = nodeKind(node.kind);
    const params = def
      ? Object.fromEntries(
          def.params.map((param, i) => [param.key, node.params[i] ?? param.default]),
        )
      : {};
    return {
      id: node.id,
      position: { x: 40 + (index % 4) * 220, y: 60 + Math.floor(index / 4) * 160 },
      data: {
        kind: node.kind,
        params,
        ...(node.subgraph ? { subgraph: node.subgraph } : {}),
        ...(def?.table ? { table: node.params.slice(def.params.length) } : {}),
      },
    };
  });
  const edges = spec.edges.map((edge, index) => ({
    id: `edge-${index}`,
    source: edge.from,
    target: edge.to,
    sourceHandle: String(edge.fromPort),
    targetHandle: String(edge.toPort),
  }));
  return { nodes, edges };
}

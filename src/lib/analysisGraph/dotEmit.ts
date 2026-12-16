import type { AnalysisGraphSpec } from "../../bindings/AnalysisGraphSpec";
import type { AnalysisNode } from "../../bindings/AnalysisNode";
import { analysisNodeKind } from "./catalog";
import { encodeEmbeddedJson, encodeScalar } from "./dotCodec";
import { dotId, portToken } from "./dotTokens";
import { analysisPorts } from "./ports";

/**
 * Emit an analysis graph as the canonical DOT form (M48.E-d2b): a sibling of the core
 * emitter (`audio/analysis_graph/dot/emit.rs`), used by the live MCP `get_graph`
 * handler because the app exposes no analysis-DOT Tauri command. Node params keep their
 * keyed JSON spelling; a multi-port node carries the same record label contract.
 */

function recordLabel(node: AnalysisNode): string | null {
  const ports = analysisPorts({ kind: node.kind, params: node.params });
  if (ports.inputs.length <= 1 && ports.outputs.length <= 1) return null;
  return [...ports.inputs, ...ports.outputs]
    .map((port) => `<${port.name}> ${port.name}`)
    .join(" | ");
}

function nodeAttrs(node: AnalysisNode): string[] {
  const attrs = [`kind=${encodeScalar(node.kind)}`];
  if (node.kind === "rhai") {
    for (const key of Object.keys(node.params)) {
      if (!["script", "scriptFile", "inputs", "outputs"].includes(key)) {
        throw new Error(`unknown rhai param: ${key} (node '${node.id}')`);
      }
    }
    for (const key of ["script", "scriptFile", "inputs", "outputs"] as const) {
      if (!(key in node.params)) continue;
      const value = node.params[key];
      if (key === "script" || key === "scriptFile") {
        if (typeof value !== "string")
          throw new Error(`node '${node.id}': \`${key}\` must be a string`);
        attrs.push(`${key}=${encodeScalar(value)}`);
      } else {
        if (key === "inputs" && !Array.isArray(value)) {
          throw new Error(`node '${node.id}': \`inputs\` must be an array of strings`);
        }
        if (
          key === "outputs" &&
          (value == null || typeof value !== "object" || Array.isArray(value))
        ) {
          throw new Error(`node '${node.id}': \`outputs\` must be an object of port types`);
        }
        attrs.push(`${key}=${encodeEmbeddedJson(value)}`);
      }
    }
    return attrs;
  }
  const def = analysisNodeKind(node.kind);
  if (!def) throw new Error(`unknown analysis node kind: ${node.kind}`);
  for (const [key, value] of Object.entries(node.params)) {
    if (!def.params.some((param) => param.key === key)) {
      throw new Error(`unknown param \`${key}\` (node '${node.id}', kind '${node.kind}')`);
    }
    attrs.push(`${key}=${encodeScalar(value)}`);
  }
  return attrs;
}

function nodeStatement(node: AnalysisNode): string {
  const attrs = nodeAttrs(node);
  const label = recordLabel(node);
  if (label) attrs.push(`label=${encodeScalar(label)}`);
  return `${dotId(node.id)} [${attrs.join(", ")}];`;
}

function endpoint(node: AnalysisNode, side: "inputs" | "outputs", port: number): string {
  const ports = analysisPorts({ kind: node.kind, params: node.params })[side];
  if (port < 0 || port >= ports.length) {
    throw new Error(`${node.id}:${port} has no port (the node has ${ports.length})`);
  }
  if (ports.length <= 1) return dotId(node.id);
  return `${dotId(node.id)}:${portToken(ports[port].name)}`;
}

/** Emit an analysis graph spec as DOT text. */
export function emitAnalysisGraphDot(spec: AnalysisGraphSpec): string {
  const nodes = new Map<string, AnalysisNode>(
    spec.nodes.map((node): [string, AnalysisNode] => [node.id, node]),
  );
  let out = "digraph {\n    node [shape=record];\n";
  for (const node of spec.nodes) out += `    ${nodeStatement(node)}\n`;
  for (const edge of spec.edges) {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (!from) throw new Error(`unknown node: ${edge.from}`);
    if (!to) throw new Error(`unknown node: ${edge.to}`);
    out += `    ${endpoint(from, "outputs", edge.fromPort)} -> ${endpoint(to, "inputs", edge.toPort)};\n`;
  }
  out += "}\n";
  return out;
}

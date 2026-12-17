import type { AnalysisGraphSpec } from "../../bindings/AnalysisGraphSpec";
import type { AnalysisNode } from "../../bindings/AnalysisNode";
import type { GraphEdge } from "../../bindings/GraphEdge";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import { analysisNodeKind } from "./catalog";
import { decodeEmbeddedJson, decodeParamValue, parseJson } from "./dotCodec";
import { tokenizeDot, type DotToken } from "./dotTokens";
import { analysisPorts } from "./ports";

/**
 * Parse the analysis-graph DOT form into an `AnalysisGraphSpec` (M48.E-d2b).
 *
 * The app bridge has no analysis-DOT Tauri command, so this mirrors the core parser's
 * subset: node statements with keyed params, record labels for multi-port nodes, and
 * `id[:port] -> id[:port]` edges (chains included). It validates kinds, param keys and
 * ports; full graph compile/typecheck stays in `run_analysis_graph`.
 */

interface RawEndpoint {
  id: string;
  port?: string;
}

interface RawNode {
  id: string;
  attrs: [string, DotToken][];
}

interface RawEdge {
  from: RawEndpoint;
  to: RawEndpoint;
}

interface NodePorts {
  inputs: string[];
  outputs: string[];
}

class Parser {
  private pos = 0;
  constructor(private readonly tokens: DotToken[]) {}

  peek(): DotToken | undefined {
    return this.tokens[this.pos];
  }

  next(): DotToken | undefined {
    return this.tokens[this.pos++];
  }

  atEnd(): boolean {
    return this.pos >= this.tokens.length;
  }

  isPunct(value: string): boolean {
    const token = this.peek();
    return token?.kind === "punct" && token.value === value;
  }

  consumePunct(value: string): boolean {
    if (!this.isPunct(value)) return false;
    this.pos++;
    return true;
  }

  expectPunct(value: string): void {
    if (!this.consumePunct(value)) throw new Error(`expected \`${value}\` in DOT`);
  }

  tokenValue(): string {
    const token = this.next();
    if (!token || token.kind === "punct") throw new Error("expected a DOT identifier or value");
    return token.value;
  }
}

function parseAttrList(parser: Parser): [string, DotToken][] {
  parser.expectPunct("[");
  const attrs: [string, DotToken][] = [];
  while (!parser.atEnd() && !parser.isPunct("]")) {
    if (parser.consumePunct(",") || parser.consumePunct(";")) continue;
    const key = parser.tokenValue();
    if (parser.consumePunct("=")) {
      const value = parser.next();
      if (!value || value.kind === "punct") throw new Error(`expected a value for \`${key}\``);
      attrs.push([key, value]);
    } else {
      attrs.push([key, { kind: "word", value: "true" }]);
    }
  }
  parser.expectPunct("]");
  return attrs;
}

function parseEndpoint(parser: Parser): RawEndpoint {
  const id = parser.tokenValue();
  if (!parser.consumePunct(":")) return { id };
  return { id, port: parser.tokenValue() };
}

function parseStatements(parser: Parser): { nodes: RawNode[]; edges: RawEdge[] } {
  const nodes: RawNode[] = [];
  const edges: RawEdge[] = [];
  while (!parser.atEnd() && !parser.isPunct("}")) {
    if (parser.consumePunct(";") || parser.consumePunct(",")) continue;
    const token = parser.peek();
    if (token?.kind === "word" && ["node", "edge", "graph"].includes(token.value)) {
      parser.next();
      if (parser.isPunct("[")) parseAttrList(parser);
      if (parser.consumePunct(";")) continue;
      continue;
    }
    const first = parseEndpoint(parser);
    if (parser.consumePunct("->")) {
      const chain = [first, parseEndpoint(parser)];
      while (parser.consumePunct("->")) chain.push(parseEndpoint(parser));
      if (parser.isPunct("[")) parseAttrList(parser);
      for (let i = 0; i + 1 < chain.length; i++) edges.push({ from: chain[i], to: chain[i + 1] });
      if (parser.consumePunct(";") || parser.consumePunct(",")) continue;
      continue;
    }
    const attrs = parser.isPunct("[") ? parseAttrList(parser) : [];
    nodes.push({ id: first.id, attrs });
    if (parser.consumePunct(";") || parser.consumePunct(",")) continue;
  }
  return { nodes, edges };
}

function parseRhaiParams(id: string, attrs: [string, DotToken][]): Record<string, JsonValue> {
  const params: Record<string, JsonValue> = {};
  for (const [key, token] of attrs) {
    if (key === "kind" || key === "label") continue;
    if (key === "script" || key === "scriptFile") {
      params[key] = token.value;
    } else if (key === "inputs") {
      const value = decodeEmbeddedJson(key, token);
      if (!Array.isArray(value))
        throw new Error(`node '${id}': \`inputs\` must be an array of strings`);
      params[key] = value;
    } else if (key === "outputs") {
      const value = decodeEmbeddedJson(key, token);
      if (value == null || typeof value !== "object" || Array.isArray(value)) {
        throw new Error(`node '${id}': \`outputs\` must be an object of port types`);
      }
      params[key] = value;
    } else {
      throw new Error(`unknown param \`${key}\` (node '${id}', kind 'rhai')`);
    }
  }
  return params;
}

function parseNode(raw: RawNode): AnalysisNode {
  const id = raw.id;
  const kindAttr = raw.attrs.find(([key]) => key === "kind");
  if (!kindAttr) throw new Error(`node '${id}' is missing \`kind\``);
  const kind = kindAttr[1].value;
  let params: Record<string, JsonValue>;
  if (kind === "rhai") {
    params = parseRhaiParams(id, raw.attrs);
  } else {
    const def = analysisNodeKind(kind);
    if (!def) throw new Error(`unknown analysis node kind: ${kind}`);
    params = {};
    for (const [key, token] of raw.attrs) {
      if (key === "kind") continue;
      const param = def.params.find((candidate) => candidate.key === key);
      if (param) {
        params[key] = decodeParamValue(param, token);
        continue;
      }
      // A multi-port node's `label` is its DOT record label, not a param.
      if (key === "label") continue;
      throw new Error(`unknown param \`${key}\` (node '${id}', kind '${kind}')`);
    }
  }
  const label = raw.attrs.find(([key]) => key === "label")?.[1].value;
  const ports = analysisPorts({ kind, params });
  const expected =
    ports.inputs.length <= 1 && ports.outputs.length <= 1
      ? null
      : [...ports.inputs, ...ports.outputs]
          .map((port) => `<${port.name}> ${port.name}`)
          .join(" | ");
  if (expected != null) {
    if (label == null) {
      throw new Error(`${id}: a record node needs a label naming its ports (\`${expected}\`)`);
    }
    if (label !== expected) {
      throw new Error(`${id}: expected label \`${expected}\`, got \`${label}\``);
    }
  }
  return { id, kind, params };
}

function resolveEndpoint(
  endpoint: RawEndpoint,
  side: "inputs" | "outputs",
  ports: Map<string, NodePorts>,
): { id: string; port: number } {
  const nodePorts = ports.get(endpoint.id);
  if (!nodePorts) throw new Error(`unknown node: ${endpoint.id}`);
  const names = nodePorts[side];
  let index = 0;
  if (endpoint.port != null) {
    index = names.indexOf(endpoint.port);
    if (index < 0) throw new Error(`unknown port: ${endpoint.id}:${endpoint.port}`);
  } else if (names.length > 1) {
    throw new Error(`${endpoint.id}: name the port on each edge`);
  }
  if (index >= names.length) throw new Error(`unknown port: ${endpoint.id}`);
  return { id: endpoint.id, port: index };
}

function parseDot(source: string): AnalysisGraphSpec {
  const parser = new Parser(tokenizeDot(source));
  const first = parser.peek();
  if (first?.kind === "word" && first.value === "strict") parser.next();
  const head = parser.peek();
  if (head?.kind === "word" && (head.value === "digraph" || head.value === "graph")) parser.next();
  // Optional graph name before the brace.
  const name = parser.peek();
  if (name && !(name.kind === "punct" && name.value === "{")) parser.next();
  parser.expectPunct("{");
  const raw = parseStatements(parser);
  parser.expectPunct("}");

  const nodes: AnalysisNode[] = [];
  const ports = new Map<string, NodePorts>();
  const seen = new Set<string>();
  for (const rawNode of raw.nodes) {
    const node = parseNode(rawNode);
    if (seen.has(node.id)) throw new Error(`duplicate node: ${node.id}`);
    seen.add(node.id);
    const resolved = analysisPorts({ kind: node.kind, params: node.params });
    ports.set(node.id, {
      inputs: resolved.inputs.map((port) => port.name),
      outputs: resolved.outputs.map((port) => port.name),
    });
    nodes.push(node);
  }
  const edges: GraphEdge[] = raw.edges.map((edge) => {
    const from = resolveEndpoint(edge.from, "outputs", ports);
    const to = resolveEndpoint(edge.to, "inputs", ports);
    return { from: from.id, fromPort: from.port, to: to.id, toPort: to.port };
  });
  return { nodes, edges };
}

/** Parse text that is either a legacy JSON `AnalysisGraphSpec` or analysis DOT. */
export function parseAnalysisGraphText(text: string): AnalysisGraphSpec {
  const trimmed = text.trimStart();
  if (!trimmed.startsWith("{")) return parseDot(text);
  const parsed = parseJson(text);
  if (!parsed.ok) {
    throw new Error(`invalid analysis graph JSON: ${String(parsed.error)}`);
  }
  const value = parsed.value;
  if (value == null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("invalid analysis graph JSON: expected an object");
  }
  const spec = value as { nodes?: unknown; edges?: unknown };
  if (!Array.isArray(spec.nodes) || !Array.isArray(spec.edges)) {
    throw new Error("invalid analysis graph JSON: expected `nodes` and `edges` arrays");
  }
  return spec as unknown as AnalysisGraphSpec;
}

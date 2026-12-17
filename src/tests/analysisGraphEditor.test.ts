import { expect, it } from "vitest";
import {
  ANALYSIS_NODE_KINDS,
  analysisDefaultParams,
  analysisNodeKind,
} from "../lib/analysisGraph/catalog";
import { analysisPalettes } from "../lib/analysisGraph/palette";
import { analysisPortLabel, analysisPorts } from "../lib/analysisGraph/ports";
import {
  RHAI_DEFAULT_SNIPPET,
  RHAI_SEED_SNIPPET,
  RHAI_SNIPPETS,
  rhaiSnippetParams,
} from "../lib/analysisGraph/snippets";
import {
  SEED_ANALYSIS_EDGES,
  SEED_ANALYSIS_NODES,
  isDefaultAnalysisGraph,
} from "../lib/analysisGraph/seed";
import {
  analysisParamChoices,
  visualizerFieldChoices,
  visualizerKindOf,
} from "../lib/analysisGraph/visualizerFields";

/**
 * Unit checks for the analysis editor's catalog consumption and palette (M48.E-d2a): the
 * generated JSON drives every kind, the palette groups into analyzers / visualizers / code,
 * Rhai nodes start from a snippet with typed ports, and visualizer axis fields get pickers.
 */

it("reads every node kind from the generated catalog JSON", () => {
  expect(analysisNodeKind("spectrum")?.outputPorts[0].edgeType).toEqual({
    family: "spectrum",
    axis: "frequency",
  });
  expect(analysisNodeKind("viz:spectrum")?.inputPorts[0].edgeType.family).toBe("spectrum");
  expect(analysisNodeKind("rhai")?.label).toBe("Rhai code");
  expect(ANALYSIS_NODE_KINDS.length).toBeGreaterThan(2);
  // The frontend projection is gone: every analyzer id is a catalog kind.
  expect(ANALYSIS_NODE_KINDS.every((def) => def.params.every((p) => p.key.length > 0))).toBe(true);
});

it("splits the editor into three palette tabs: analyzers, code, results", () => {
  const palettes = analysisPalettes();
  expect(palettes.map((palette) => palette.id)).toEqual(["analyzers", "code", "results"]);

  // Analyzers are grouped by Sidebar section; every kind is an analyzer (no `rhai`/`viz:`).
  const analyzers = palettes[0].groups.flatMap((group) => group.kinds);
  expect(analyzers.length).toBeGreaterThan(0);
  expect(analyzers.every((entry) => entry.kind !== "rhai" && !entry.kind.startsWith("viz:"))).toBe(
    true,
  );

  // Code: the `rhai` kind plus its built-in snippets.
  const code = palettes[1].groups.flatMap((group) => group.kinds);
  expect(code[0].kind).toBe("rhai");
  const snippets = code.filter((entry) => entry.params != null);
  expect(snippets).toHaveLength(RHAI_SNIPPETS.length);
  expect(snippets.every((entry) => entry.kind === "rhai")).toBe(true);

  // Results: every `viz:*` chart sink plus the `export` file sink.
  const results = palettes[2].groups.flatMap((group) => group.kinds);
  expect(results.every((entry) => entry.kind.startsWith("viz:") || entry.kind === "export")).toBe(
    true,
  );
  expect(results.some((entry) => entry.kind === "export")).toBe(true);
});

it("starts a Rhai node with the default example script and typed ports", () => {
  const def = analysisNodeKind("rhai")!;
  const params = analysisDefaultParams(def);
  expect(params.script).toBe(RHAI_DEFAULT_SNIPPET.script);
  // `scriptFile` must not be present alongside `script`: the core rejects both.
  expect("scriptFile" in params).toBe(false);
  const ports = analysisPorts({ kind: "rhai", params });
  expect(ports.inputs.map((port) => port.name)).toEqual(RHAI_DEFAULT_SNIPPET.inputs);
  expect(ports.outputs.map((port) => port.name)).toEqual(Object.keys(RHAI_DEFAULT_SNIPPET.outputs));
  expect(ports.outputs[0].edgeType.family).toBe("scalar");
});

it("labels ports with their expected family", () => {
  const output = { name: "out", edgeType: { family: "series", axis: "time" } } as const;
  const input = { name: "in", edgeType: { family: "series", axis: "time" } } as const;
  expect(analysisPortLabel(output, "out")).toBe("out (series)");
  expect(analysisPortLabel(input, "in")).toBe("(series) in");
  // Untyped inputs (Rhai, export) say any instead of a fixed family.
  expect(analysisPortLabel(input, "in", true)).toBe("(any) in");
  expect(analysisPortLabel(output, "out", true)).toBe("out (any)");
});

it("offers dimension pickers for visualizer axis-mapping params", () => {
  expect(visualizerKindOf("viz:spectrum")).toBe("spectrum");
  expect(visualizerKindOf("spectrum")).toBeNull();
  const def = analysisNodeKind("viz:spectrum")!;
  const xField = def.params.find((param) => param.key === "xField")!;
  const yField = def.params.find((param) => param.key === "yField")!;
  expect(analysisParamChoices(def.kind, xField)).toContain("frequency");
  expect(visualizerFieldChoices("viz:matrix", "yField")).toContain("band");
  expect(analysisParamChoices("spectrum", yField)).toBeNull();
});

it("copies a snippet's params fresh for every node", () => {
  const snippet = RHAI_SNIPPETS[0];
  const first = rhaiSnippetParams(snippet);
  const second = rhaiSnippetParams(snippet);
  expect(first).toEqual(second);
  expect(first).not.toBe(second);
});

it("seeds the default example with a Rhai transform and hides results only while untouched", () => {
  expect(SEED_ANALYSIS_NODES.map((node) => node.kind)).toEqual([
    "spectrum",
    "rhai",
    "viz:spectrum",
  ]);
  expect(SEED_ANALYSIS_NODES[1].params.script).toBe(RHAI_SEED_SNIPPET.script);
  expect(RHAI_SNIPPETS).toContainEqual(RHAI_SEED_SNIPPET);

  const nodes = SEED_ANALYSIS_NODES.map((seed, index) => ({
    id: `n${index}`,
    data: { kind: seed.kind, params: seed.params },
  }));
  const edges = SEED_ANALYSIS_EDGES.map((edge) => ({
    source: `n${edge.source}`,
    target: `n${edge.target}`,
  }));
  expect(isDefaultAnalysisGraph(nodes, edges)).toBe(true);

  const edited = nodes.map((node, index) =>
    index === 0
      ? { ...node, data: { ...node.data, params: { ...node.data.params, maxPoints: 64 } } }
      : node,
  );
  expect(isDefaultAnalysisGraph(edited, edges)).toBe(false);
  expect(isDefaultAnalysisGraph([...nodes, nodes[0]], edges)).toBe(false);
  expect(isDefaultAnalysisGraph(nodes, edges.slice(0, 1))).toBe(false);
});

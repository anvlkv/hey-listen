import { expect, it } from "vitest";
import type { JsonValue } from "../bindings/serde_json/JsonValue";
import { ANALYSIS_GRAPH, removeAnalysisParam, replaceAnalysisParam } from "../state/analysisGraph";

/**
 * Analysis-graph store mutations (M48): Solid's store merges an object/array assignment,
 * so replacing a keyed param must replace it outright — removed port outputs, removed
 * inputs and cleared file references must actually disappear.
 */

function rhaiParams() {
  const node = ANALYSIS_GRAPH.nodes.find((item) => item.data.kind === "rhai");
  if (!node) throw new Error("no rhai node in the seeded graph");
  return node.data.params;
}

function outputs(value: JsonValue) {
  return { ...(value as Record<string, JsonValue>) };
}

it("replaces arrays and objects instead of merging deleted entries", () => {
  const node = ANALYSIS_GRAPH.nodes.find((item) => item.data.kind === "rhai")!;
  replaceAnalysisParam(node.id, "outputs", {
    a: { family: "scalar", axis: "scalar" },
    b: { family: "series", axis: "time" },
  });
  replaceAnalysisParam(node.id, "outputs", { a: { family: "scalar", axis: "scalar" } });
  expect(Object.keys(outputs(rhaiParams().outputs))).toEqual(["a"]);

  replaceAnalysisParam(node.id, "inputs", ["one", "two"]);
  replaceAnalysisParam(node.id, "inputs", ["one"]);
  expect(rhaiParams().inputs).toEqual(["one"]);
});

it("deletes a keyed param outright", () => {
  const node = ANALYSIS_GRAPH.nodes.find((item) => item.data.kind === "rhai")!;
  replaceAnalysisParam(node.id, "scriptFile", "script.rhai");
  expect(rhaiParams().scriptFile).toBe("script.rhai");
  removeAnalysisParam(node.id, "scriptFile");
  expect("scriptFile" in rhaiParams()).toBe(false);
});

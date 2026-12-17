import { describe, expect, it } from "vitest";

import type { AnalysisGraphSpec } from "../bindings/AnalysisGraphSpec";
import { emitAnalysisGraphDot } from "../lib/analysisGraph/dotEmit";
import { parseAnalysisGraphText } from "../lib/analysisGraph/dotParse";

/**
 * The live MCP `get_graph { graph: "analysis" }` DOT must be accepted back unchanged by
 * `set_analysis_graph` — including quoted node ids and a Rhai script with `#{ … }` maps.
 */
describe("analysis graph DOT interchange", () => {
  const seed: AnalysisGraphSpec = {
    nodes: [
      {
        id: "spectrum-1",
        kind: "spectrum",
        params: {
          axis: "array",
          channel: null,
          end: null,
          fftSize: 2048,
          freqMaxHz: 0,
          freqMinHz: 0,
          hop: 0.25,
          includeData: true,
          maxPoints: 256,
          randomizedOverlap: false,
          resampleTo: null,
          start: null,
          summaryOnly: false,
          windowFn: "hann",
        },
      },
      {
        id: "rhai-2",
        kind: "rhai",
        params: {
          inputs: ["spec"],
          outputs: { out: { axis: "frequency", family: "spectrum" } },
          script:
            "fn main(spec) {\n  let mag = [];\n  for value in spec.magDb {\n    mag.push(value + 3.0);\n  }\n  #{ freqs: spec.freqs, magDb: mag }\n}",
        },
      },
      {
        id: "viz-spectrum-3",
        kind: "viz:spectrum",
        params: { colorField: null, label: null, xField: null, yField: null },
      },
    ],
    edges: [
      { from: "spectrum-1", fromPort: 0, to: "rhai-2", toPort: 0 },
      { from: "rhai-2", fromPort: 0, to: "viz-spectrum-3", toPort: 0 },
    ],
  };

  it("round-trips the seed graph through emit and parse", () => {
    const text = emitAnalysisGraphDot(seed);
    const parsed = parseAnalysisGraphText(text);
    expect(parsed).toEqual(seed);
    expect(emitAnalysisGraphDot(parsed)).toBe(text);
  });

  it("keeps a sink's label param and a Rhai scriptFile", () => {
    const spec: AnalysisGraphSpec = {
      nodes: [
        { id: "levels", kind: "levels", params: {} },
        {
          id: "stats",
          kind: "rhai",
          params: {
            scriptFile: "scripts/stats.rhai",
            inputs: ["levels"],
            outputs: { out: { family: "scalar", axis: "scalar" } },
          },
        },
        {
          id: "readout",
          kind: "viz:scalar",
          params: { xField: null, yField: null, colorField: null, label: "Call summary" },
        },
      ],
      edges: [
        { from: "levels", fromPort: 0, to: "stats", toPort: 0 },
        { from: "stats", fromPort: 0, to: "readout", toPort: 0 },
      ],
    };
    const text = emitAnalysisGraphDot(spec);
    const parsed = parseAnalysisGraphText(text);
    expect(parsed).toEqual(spec);
    expect(parsed.nodes[2].params.label).toBe("Call summary");
    expect(parsed.nodes[1].params.scriptFile).toBe("scripts/stats.rhai");
    expect(emitAnalysisGraphDot(parsed)).toBe(text);
  });
});

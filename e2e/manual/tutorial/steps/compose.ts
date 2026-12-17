/**
 * The tutorial's final act: compose the pass into one analysis graph — the default
 * `spectrum → Rhai → spectrum chart` example, the one tabbed palette, the Rhai code tab
 * with its Run button and console, and a chart opened from the Results sidebar.
 *
 * Split out of `tutorial.spec.ts`; the step order here is the film's order.
 */
import { analysisPaletteTab, analysisNodeKind, SEL } from "../../../support/selectors.ts";
import { canvasHasInk, click, count, openTool, textOf, waitFor } from "../../../support/helpers.ts";
import { clickAnalysisPaletteButton, clickLast } from "../../../support/analysisGraph.ts";
import { settleGraphLayout } from "../../../support/manualGraph.ts";
import { guideRects, hoverGuide, hoverTour, markGuide } from "../../../support/guideCapture.ts";
import type { GuideStep } from "../../../support/guideCapture.ts";

/** The analysis-graph rects the film pushes into and tours. */
const analysisRects = (extra: Record<string, string> = {}) =>
  guideRects({
    "analysis.canvas": SEL.analysisCanvas,
    "analysis.palette": ".graph-palette",
    ...extra,
  });

/** Open the Analysis graph tab and reset it to the seeded three-node example. */
async function openAnalysisGraph(): Promise<void> {
  await openTool("analysis");
  await waitFor(async () => (await count(SEL.analysisNode)) > 0, "the analysis graph did not open");
  await click(SEL.analysisClear);
  await waitFor(
    async () => (await count(SEL.analysisNode)) === 3,
    "the default analysis example did not load",
  );
  // A cleared graph keeps the previous viewport, so lay out and fit the example again.
  await settleGraphLayout(SEL.analysisLayout);
}

export const composeSteps: GuideStep[] = [
  {
    id: "27-analysis-graph",
    caption:
      "Some questions need several readings at once. The Analysis graph composes analyzer nodes, Rhai code and chart sinks into one typed graph — a spectrum, a gain transform, a chart.",
    focus: "analysis.canvas",
    extraRects: analysisRects(),
    seconds: 6.2,
    frames: 8,
    before: openAnalysisGraph,
    act: async (index) => {
      await hoverTour([
        analysisNodeKind("spectrum"),
        analysisNodeKind("rhai"),
        analysisNodeKind("viz:spectrum"),
        SEL.analysisCanvas,
      ])(index);
      if (index === 1) markGuide("interaction", "analyzer, code, chart");
      if (index === 3) markGuide("success", "one typed graph, saved with the project");
    },
  },
  {
    id: "28-analysis-palette",
    caption:
      "One tabbed palette holds every node kind: Analyzers grouped by section, Code with its Rhai snippets, and Results with the chart sinks and the export file sink.",
    focus: "analysis.palette",
    extraRects: analysisRects(),
    seconds: 6,
    frames: 9,
    before: async () => {
      await click(analysisPaletteTab("analyzers"));
      await browser.pause(200);
    },
    act: async (index) => {
      if (index === 1) {
        await click(analysisPaletteTab("code"));
        await browser.pause(200);
        markGuide("interaction", "Code: Rhai and its snippets");
        return;
      }
      if (index === 4) {
        await click(analysisPaletteTab("results"));
        await browser.pause(200);
        markGuide("interaction", "Results: charts and export");
        return;
      }
      const tab = index === 0 ? "analyzers" : index < 4 ? "code" : "results";
      await hoverGuide(analysisPaletteTab(tab));
      if (index === 7) markGuide("success", "one palette, three tabs");
    },
  },
  {
    id: "29-rhai-code",
    caption:
      "A Rhai node is the glue tier. Open its code tab to edit the script, run the graph from its own Run button, and read captured print output below in the console.",
    focus: "workbench",
    extraRects: analysisRects({
      "rhai.editor": SEL.rhaiEditor,
      "rhai.console": SEL.rhaiConsole,
    }),
    seconds: 6,
    frames: 8,
    before: async () => {
      await click(analysisPaletteTab("code"));
      await clickAnalysisPaletteButton("Print a value");
      await waitFor(
        async () => (await count(SEL.analysisRhaiEdit)) === 2,
        "the print snippet did not add a Rhai node",
      );
      await clickLast(SEL.analysisRhaiEdit);
      await waitFor(async () => (await count(SEL.rhaiTitle)) > 0, "the Rhai code tab did not open");
    },
    act: async (index) => {
      if (index === 1) {
        await click(SEL.rhaiRun);
        await waitFor(
          async () => (await textOf(SEL.rhaiConsole)).includes("hello from Rhai"),
          "the script's print output never reached the console",
        );
        markGuide("interaction", "Run runs the whole graph");
        await hoverGuide(SEL.rhaiConsole);
        return;
      }
      if (index === 0) {
        await hoverGuide(SEL.rhaiEditor);
        return;
      }
      await hoverTour([SEL.rhaiConsole, SEL.rhaiTitle, SEL.rhaiConsole])(index - 2);
      if (index === 3) markGuide("success", "print output lands in the console");
    },
  },
  {
    id: "30-analysis-result",
    caption:
      "Running the graph does not throw charts at you. Every chart sink is a named result in the Sidebar — open one when you want it.",
    focus: "analysis.result",
    extraRects: analysisRects({
      "analysis.result": `${SEL.analysisResultPanel} canvas`,
      "sidebar.result": SEL.sidebarAnalysisResult,
    }),
    seconds: 5.8,
    frames: 8,
    before: async () => {
      await waitFor(
        async () => (await count(SEL.sidebarAnalysisResult)) > 0,
        "the result entry did not appear in the sidebar",
      );
      await click(SEL.sidebarAnalysisResult);
      await waitFor(
        async () => (await count(`${SEL.analysisResultPanel} canvas`)) > 0,
        "opening the result entry did not render its chart",
      );
      await browser.waitUntil(async () => canvasHasInk(`${SEL.analysisResultPanel} canvas`), {
        timeout: 20_000,
        timeoutMsg: "the result chart never drew anything",
      });
    },
    act: async (index) => {
      await hoverTour([SEL.sidebarAnalysisResult, `${SEL.analysisResultPanel} canvas`])(index);
      if (index === 1) markGuide("interaction", "open a result from the Sidebar");
      if (index === 3) markGuide("success", "charts open when you ask");
    },
  },
];

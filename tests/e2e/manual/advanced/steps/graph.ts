/**
 * Advanced-analysis tutorial, second act: the call-band analysis graph — its channel-pinned
 * analyzers, the Rhai peak-frequency node, Run, and the three named results.
 */
import { analysisNodeKind, SEL } from "../../../support/selectors.ts";
import {
  activateTab,
  canvasHasInk,
  click,
  count,
  openTool,
  waitFor,
} from "../../../support/helpers.ts";
import { settleGraphLayout } from "../../../support/manualGraph.ts";
import { collapseGraphPalette } from "../../../support/graph.ts";
import { hoverGuide, hoverTour, markGuide } from "../../../support/guideCapture.ts";
import type { GuideStep } from "../../../support/guideCapture.ts";
import { analysisRects, CALL_BAND, openResult, pickOutput } from "../shared.ts";

/** A chart sink's canvas that has drawn something. */
async function waitForChart(message: string): Promise<void> {
  await browser.waitUntil(async () => canvasHasInk(`${SEL.analysisResultPanel} canvas`), {
    timeout: 30_000,
    timeoutMsg: message,
  });
}

export const graphSteps: GuideStep[] = [
  {
    id: "07-analysis-graph",
    caption:
      "An analysis graph composes the pass as one dataflow: a spectrum and a pitch tracker pinned to the call band, a Rhai node that extracts the peak, and chart sinks that name what they draw.",
    focus: "analysis.canvas",
    extraRects: analysisRects(),
    seconds: 6.6,
    frames: 9,
    before: async () => {
      await openTool("filter");
      await pickOutput(CALL_BAND);
      await openTool("analysis");
      await waitFor(
        async () => (await count(SEL.analysisNode)) === 6,
        "the saved analysis graph did not load its six nodes",
      );
      await settleGraphLayout(SEL.analysisLayout);
      await collapseGraphPalette();
    },
    act: async (index) => {
      await hoverTour([
        analysisNodeKind("spectrum"),
        analysisNodeKind("rhai"),
        analysisNodeKind("viz:scalar"),
        analysisNodeKind("pitchYin"),
        analysisNodeKind("viz:series"),
        analysisNodeKind("viz:spectrum"),
        SEL.analysisCanvas,
      ])(index);
      if (index === 1) markGuide("interaction", "Rhai: peak frequency");
      if (index === 4) markGuide("success", "one graph, three named readings");
    },
  },
  {
    id: "08-rhai",
    caption:
      "The Rhai node reads the call-band spectrum's magDb and freqs, then returns the strongest bin's frequency as a typed scalar. Its code tab has its own Run button, the docs link and the console.",
    focus: "workbench",
    extraRects: analysisRects({
      "rhai.editor": SEL.rhaiEditor,
      "rhai.console": SEL.rhaiConsole,
      "rhai.run": SEL.rhaiRun,
      "rhai.docs": SEL.rhaiDocs,
    }),
    seconds: 6.4,
    frames: 8,
    before: async () => {
      await click(SEL.analysisRhaiEdit);
      await waitFor(async () => (await count(SEL.rhaiTitle)) > 0, "the Rhai code tab did not open");
    },
    act: async (index) => {
      if (index === 1) {
        await click(SEL.rhaiRun);
        await waitFor(
          async () => (await count(SEL.sidebarAnalysisResult)) >= 3,
          "running the graph from the code tab did not fill the results",
        );
        markGuide("interaction", "run the whole graph");
        return;
      }
      if (index === 0) {
        await hoverGuide(SEL.rhaiEditor);
        return;
      }
      await hoverTour([SEL.rhaiRun, SEL.rhaiConsole, SEL.rhaiDocs])(index - 2);
      if (index === 4) markGuide("success", "magDb in, peakHz out");
    },
  },
  {
    id: "09-run",
    caption:
      "Run computes the whole graph together: the spectrum, the peak frequency and the pitch track. Every chart sink is a named result in the Sidebar.",
    focus: "analysis.run",
    extraRects: analysisRects({
      "analysis.run": SEL.analysisRun,
      "analysis.clear": SEL.analysisClear,
    }),
    seconds: 5.6,
    frames: 8,
    before: async () => {
      await activateTab("analysis");
      await waitFor(async () => (await count(SEL.analysisRun)) > 0, "the graph tab did not return");
      await collapseGraphPalette();
      await click(SEL.analysisRun);
      await waitFor(
        async () => (await count(SEL.sidebarAnalysisResult)) === 3,
        "running the graph did not list its three results",
      );
    },
    act: async (index) => {
      await hoverTour([SEL.analysisRun, SEL.sidebarAnalysisResult, SEL.analysisLayout])(index);
      if (index === 1) markGuide("interaction", "run the graph");
      if (index === 2) markGuide("success", "one run, every reading");
    },
  },
  {
    id: "10-peak",
    caption:
      "The Call peak readout is the Rhai node's typed scalar: the strongest bin of the call band, near 5.4 kHz.",
    focus: "analysis.result",
    extraRects: analysisRects({
      "analysis.result": SEL.analysisResultPanel,
      "sidebar.result": SEL.sidebarAnalysisResult,
    }),
    seconds: 5.4,
    frames: 8,
    before: async () => {
      await openResult("Call peak");
      await waitFor(
        async () => (await count(".readout-card")) > 0,
        "the call peak readout did not render",
      );
    },
    act: async (index) => {
      await hoverTour([SEL.sidebarAnalysisResult, SEL.analysisResultPanel, ".readout-card"])(index);
      if (index === 0) markGuide("interaction", "open a named result");
      if (index === 2) markGuide("success", "a typed scalar readout");
    },
  },
  {
    id: "11-spectrum-result",
    caption:
      "Each chart sink opens in its own tab with the full analyzer value — the call band's spectrum, untouched by the shaping the Rhai node sees.",
    focus: "analysis.result",
    extraRects: analysisRects({
      "analysis.result": `${SEL.analysisResultPanel} canvas`,
      "sidebar.result": SEL.sidebarAnalysisResult,
    }),
    seconds: 5.4,
    frames: 8,
    before: async () => {
      await openResult("Call band spectrum");
      await waitForChart("the call-band spectrum did not draw");
    },
    act: async (index) => {
      await hoverTour([SEL.sidebarAnalysisResult, `${SEL.analysisResultPanel} canvas`])(index);
      if (index === 1) markGuide("interaction", "open the spectrum sink");
      if (index === 3) markGuide("success", "the full analyzer value");
    },
  },
  {
    id: "12-pitch-result",
    caption:
      "The call band's pitch track: YIN reports a fundamental only on voiced calls — the gaps are as truthful as the readings.",
    focus: "analysis.result",
    extraRects: analysisRects({
      "analysis.result": `${SEL.analysisResultPanel} canvas`,
      "sidebar.result": SEL.sidebarAnalysisResult,
    }),
    seconds: 5.4,
    frames: 8,
    before: async () => {
      await openResult("Call band pitch");
      await waitForChart("the call-band pitch chart did not draw");
    },
    act: async (index) => {
      await hoverTour([SEL.sidebarAnalysisResult, `${SEL.analysisResultPanel} canvas`])(index);
      if (index === 1) markGuide("interaction", "open the pitch sink");
      if (index === 3) markGuide("success", "three readings, one graph");
    },
  },
];

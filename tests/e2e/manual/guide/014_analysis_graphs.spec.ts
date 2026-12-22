/**
 * Manual video guide — 014, *Compose analyzers, code, and charts*.
 *
 * The chapter's film walks the analysis graph in the chapter's own order: the default
 * `spectrum → Rhai → spectrum chart` example, the one tabbed palette, typed ports and
 * the Family/Axis legend, a node's Parameters, Run and Clear, the Rhai code tab with
 * its Run button, docs link and console, the inline-vs-file script switch, a sink's
 * inline rename, and a result opened from the Sidebar.
 */
import { analysisPaletteTab, analysisNodeKind, SEL } from "../../support/selectors.ts";
import {
  activateTab,
  canvasHasInk,
  click,
  count,
  mockReturn,
  openTool,
  textOf,
  waitFor,
} from "../../support/helpers.ts";
import { clickAnalysisPaletteButton, clickLast } from "../../support/analysisGraph.ts";
import { collapseGraphPalette, expandGraphPalette } from "../../support/graph.ts";
import { settleGraphLayout } from "../../support/manualGraph.ts";
import { guideRects, hoverGuide, hoverTour, markGuide } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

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
  await collapseGraphPalette();
}

/** Expand the seeded analyzer's `<details>` parameter list. */
async function toggleSpectrumParams(open: boolean): Promise<void> {
  await browser.execute(
    (sel: string, want: boolean) => {
      const details = document.querySelector(sel) as HTMLDetailsElement | null;
      if (!details) throw new Error("no analyzer parameters on the seeded node");
      details.open = want;
    },
    `${analysisNodeKind("spectrum")} ${SEL.analysisParams}`,
    open,
  );
  await browser.pause(150);
}

/** Double-click a chart sink's title and commit `name` through the inline field. */
async function renameSink(kind: string, name: string): Promise<void> {
  await browser.execute((sel: string) => {
    const title = document.querySelector(`${sel} .graph-node-title`) as HTMLElement | null;
    if (!title) throw new Error("no chart node title");
    title.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  }, analysisNodeKind(kind));
  await waitFor(
    async () => (await count(SEL.analysisNodeName)) === 1,
    "the rename field did not appear",
  );
  await browser.execute(
    (sel: string, value: string) => {
      const input = document.querySelector(sel) as HTMLInputElement | null;
      if (!input) throw new Error("no rename input");
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    },
    SEL.analysisNodeName,
    name,
  );
  await waitFor(
    async () => (await textOf(analysisNodeKind(kind))).includes(name),
    "the chart node title did not rename",
  );
}

const CHAPTER: GuideChapter = {
  id: "014",
  title: "Compose analyzers, code, and charts",
  summary:
    "An analysis graph composes analyzer nodes, Rhai code and chart sinks into one typed dataflow — run it together, save it with the project, and drive the same graph as DOT.",
  steps: [
    {
      id: "01-analysis-graph",
      caption:
        "An analysis graph composes the tools into one typed dataflow: analyzer nodes read the source and window, a Rhai node transforms their results, and a chart sink draws a value. A fresh project opens on the three-node example.",
      focus: "analysis.canvas",
      extraRects: analysisRects(),
      seconds: 6.4,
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
      id: "02-palette",
      caption:
        "One tabbed palette holds every node kind: Analyzers grouped by the Sidebar's sections, Code with the Rhai kind and its snippets, and Results with every chart sink and Export to file. Click an entry, or drag it onto the canvas.",
      focus: "analysis.palette",
      extraRects: analysisRects(),
      seconds: 6.6,
      frames: 10,
      before: async () => {
        await expandGraphPalette();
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
        if (index === 8) markGuide("success", "one palette, three tabs");
      },
      after: async () => {
        await click(analysisPaletteTab("analyzers"));
        await browser.pause(150);
        await collapseGraphPalette();
      },
    },
    {
      id: "03-ports",
      caption:
        "Wire nodes from an output port to an input port. Each port carries a Family — the edge colour — and an Axis sets its dash; a chart sink refuses an incompatible Family while Rhai and export accept any.",
      focus: "analysis.legend",
      extraRects: analysisRects({
        "analysis.legend": SEL.analysisLegend,
        "analysis.rhai": analysisNodeKind("rhai"),
      }),
      seconds: 6,
      frames: 8,
      act: async (index) => {
        await hoverTour([
          SEL.analysisLegend,
          analysisNodeKind("rhai"),
          analysisNodeKind("spectrum"),
          analysisNodeKind("viz:spectrum"),
          SEL.analysisLegend,
        ])(index);
        if (index === 1) markGuide("interaction", "ports carry a Family and an Axis");
        if (index === 4) markGuide("success", "family-checked connections");
      },
    },
    {
      id: "04-params",
      caption:
        "Every node carries its own Parameters: an optional Start and End window, the shared analysis parameters, the tool's options, and result shaping. A node's values override the project defaults for that node only.",
      focus: "analysis.params",
      extraRects: analysisRects({
        "analysis.params": `${analysisNodeKind("spectrum")} ${SEL.analysisParamsBody}`,
      }),
      seconds: 6.4,
      frames: 8,
      before: async () => {
        await toggleSpectrumParams(true);
        await waitFor(
          async () =>
            (await count(`${analysisNodeKind("spectrum")} ${SEL.analysisParamsBody}`)) > 0,
          "the analyzer parameters did not expand",
        );
      },
      act: async (index) => {
        await hoverTour([
          `${analysisNodeKind("spectrum")} ${SEL.analysisParamsBody}`,
          `${analysisNodeKind("spectrum")} ${SEL.analysisParamsBody} .analysis-param`,
          analysisNodeKind("spectrum"),
        ])(index);
        if (index === 1) markGuide("interaction", "per-node window, params, options");
        if (index === 4) markGuide("success", "a node overrides only itself");
      },
      after: async () => {
        await toggleSpectrumParams(false);
      },
    },
    {
      id: "05-run",
      caption:
        "Press Run and the graph computes over the current source and analysis window — every node together. Run does not open charts; the trash button, Clear, resets the graph to the default example.",
      focus: "analysis.run",
      extraRects: analysisRects({
        "analysis.run": SEL.analysisRun,
        "analysis.clear": SEL.analysisClear,
      }),
      seconds: 6,
      frames: 8,
      act: async (index) => {
        if (index === 1) {
          await click(SEL.analysisRun);
          await waitFor(
            async () => (await count(SEL.sidebarAnalysisResult)) > 0,
            "running the example did not add its result entry",
          );
          markGuide("interaction", "run the whole graph");
          return;
        }
        await hoverTour([SEL.analysisRun, SEL.analysisClear, SEL.sidebarAnalysisResult])(index);
        if (index === 6) markGuide("success", "one graph, computed together");
      },
    },
    {
      id: "06-rhai-code",
      caption:
        "Edit opens a Rhai node's code tab: a full-height editor that offers its input ports as completions, its own Run button, a Rhai docs link, and the Console below.",
      focus: "workbench",
      extraRects: analysisRects({
        "rhai.editor": SEL.rhaiEditor,
        "rhai.console": SEL.rhaiConsole,
        "rhai.run": SEL.rhaiRun,
        "rhai.docs": SEL.rhaiDocs,
      }),
      seconds: 6.2,
      frames: 8,
      before: async () => {
        await expandGraphPalette();
        await click(analysisPaletteTab("code"));
        await clickAnalysisPaletteButton("Print a value");
        await waitFor(
          async () => (await count(SEL.analysisRhaiEdit)) === 2,
          "the print snippet did not add a Rhai node",
        );
        await clickLast(SEL.analysisRhaiEdit);
        await waitFor(
          async () => (await count(SEL.rhaiTitle)) > 0,
          "the Rhai code tab did not open",
        );
        await collapseGraphPalette();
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
        await hoverTour([SEL.rhaiConsole, SEL.rhaiDocs, SEL.rhaiTitle])(index - 2);
        if (index === 4) markGuide("success", "print output lands in the console");
      },
    },
    {
      id: "07-script-file",
      caption:
        "A node runs an inline script by default. The folder button picks a .rhai file instead: only a file-backed node shows the file field, with Browse and a return to inline.",
      focus: "rhai.card",
      extraRects: analysisRects({
        "rhai.card": analysisNodeKind("rhai"),
        "rhai.file": SEL.analysisRhaiScriptFile,
      }),
      seconds: 6,
      frames: 8,
      before: async () => {
        await activateTab("analysis");
        await waitFor(
          async () => (await count(SEL.analysisNode)) > 0,
          "the graph tab did not return",
        );
        await collapseGraphPalette();
        await mockReturn("pick_rhai_script_file", "script.rhai");
        await clickLast(SEL.analysisRhaiPickFile);
        await waitFor(
          async () => (await count(SEL.analysisRhaiScriptFile)) === 1,
          "picking a script file did not show the file field",
        );
      },
      act: async (index) => {
        if (index < 3) {
          await hoverTour([
            SEL.analysisRhaiScriptFile,
            `${analysisNodeKind("rhai")} [data-testid="analysis.rhai.browse"]`,
            `${analysisNodeKind("rhai")} [data-testid="analysis.rhai.clearFile"]`,
          ])(index);
          if (index === 1) markGuide("interaction", "pick a script file");
          return;
        }
        if (index === 3) {
          await click(SEL.analysisRhaiClearFile);
          await waitFor(
            async () => (await count(SEL.analysisRhaiScriptFile)) === 0,
            "returning to an inline script did not hide the file field",
          );
          markGuide("success", "inline or a file, never both");
        }
      },
    },
    {
      id: "08-sink-name",
      caption:
        "A chart sink's title is its result name: double-click it to rename — the name is the Results entry and the chart title.",
      focus: "analysis.sink",
      extraRects: analysisRects({ "analysis.sink": analysisNodeKind("viz:spectrum") }),
      seconds: 5.6,
      frames: 8,
      before: async () => {
        await renameSink("viz:spectrum", "Peak view");
      },
      act: async (index) => {
        await hoverTour([
          analysisNodeKind("viz:spectrum"),
          SEL.sidebarAnalysisResult,
          analysisNodeKind("viz:spectrum"),
        ])(index);
        if (index === 1) markGuide("interaction", "name the sink");
        if (index === 4) markGuide("success", "the name is the result's name");
      },
    },
    {
      id: "09-result",
      caption:
        "Charts open when you ask: open a result from the Sidebar — or the sink's Open chart button — and it draws in its own tab with the full analyzer value.",
      focus: "analysis.result",
      extraRects: analysisRects({
        "analysis.result": `${SEL.analysisResultPanel} canvas`,
        "sidebar.result": SEL.sidebarAnalysisResult,
      }),
      seconds: 5.8,
      frames: 8,
      before: async () => {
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
        await hoverTour([
          SEL.sidebarAnalysisResult,
          `${SEL.analysisResultPanel} canvas`,
          SEL.analysisResultPanel,
        ])(index);
        if (index === 1) markGuide("interaction", "open a result from the Sidebar");
        if (index === 3) markGuide("success", "charts open when you ask");
      },
    },
  ],
};

describe("Manual guide — 014 analysis graphs", () => {
  it("captures chapter 014", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

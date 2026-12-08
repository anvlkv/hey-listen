/**
 * Manual video guide — 005, *Measure what the window contains*.
 *
 * Pick a tool by the question, read its line and its About popover, then the shared
 * parameters every open tool reads. Ends on a perceptual chart's hover drill-down.
 */
import { analyzerAbout, analyzerPanel, SEL } from "../../support/selectors.ts";
import {
  click,
  count,
  dismissPopovers,
  openTool,
  waitFor,
  waitForAnalyzer,
} from "../../support/helpers.ts";
import { analyzerRects, heroHover } from "../../support/hero.ts";
import { guideRects, hoverTour, markGuide } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

const CHAPTER: GuideChapter = {
  id: "005",
  title: "Measure what the window contains",
  summary:
    "Analyzers turn the analysis window into numbers you can read, compare and argue with — all with the same shared parameters.",
  steps: [
    {
      id: "01-spectrum",
      caption:
        "Start from the question, not the list. Here the spectrum answers which frequencies are present; hover for the value under the pointer.",
      focus: "analyzer.spectrum",
      extraRects: guideRects(analyzerRects("spectrum")),
      seconds: 5,
      frames: 10,
      intervalMs: 25,
      before: async () => {
        await openTool("spectrum");
        await waitForAnalyzer("spectrum");
      },
      act: async (index, total) => {
        const t = total <= 1 ? 0 : index / (total - 1);
        await heroHover(`${analyzerPanel("spectrum")} canvas`, 0.3 + 0.4 * t, 0.5, 20);
        if (index === 2) markGuide("interaction", "hover the spectrum");
        if (index === 6) markGuide("success", "the value under the pointer");
      },
    },
    {
      id: "02-about",
      caption:
        "Every tool has an About popover: what it measures, how to read it, and where its limits are. Read it before trusting a number.",
      focus: "popover.about",
      extraRects: guideRects(analyzerRects("spectrum")),
      seconds: 4.8,
      frames: 7,
      before: async () => {
        await click(analyzerAbout("spectrum"));
        await waitFor(
          async () => (await count(".pop-panel-about")) > 0,
          "the About popover did not open",
        );
      },
      act: async (index) => {
        await hoverTour([analyzerAbout("spectrum"), ".pop-panel-about"])(index);
        if (index === 1) markGuide("success", "read the About before trusting a number");
      },
      after: dismissPopovers,
    },
    {
      id: "03-params",
      caption:
        "Shared parameters — FFT size, hop, window, frequency range — describe the signal itself. Change one and every open tool re-runs.",
      focus: "popover.panel",
      extraRects: guideRects(),
      seconds: 4.8,
      frames: 7,
      before: async () => {
        await click(SEL.toolbarParams);
        await waitFor(
          async () => (await count(".pop-panel")) > 0,
          "the shared-params popover did not open",
        );
      },
      act: async (index) => {
        await hoverTour([SEL.toolbarParams, ".pop-panel"])(index);
        if (index === 1) markGuide("success", "every open tool reads the same parameters");
      },
      after: dismissPopovers,
    },
    {
      id: "04-drilldown",
      caption:
        "Some charts add a drill-down card for the point under the pointer — here the band profile and its strongest bands.",
      focus: "drilldown.card",
      extraRects: guideRects({
        "drilldown.card": '[data-testid="drilldown.card"]',
        ...analyzerRects("roughness"),
      }),
      seconds: 4.6,
      frames: 10,
      intervalMs: 25,
      before: async () => {
        await openTool("roughness");
        await waitForAnalyzer("roughness");
      },
      act: async (index, total) => {
        const t = total <= 1 ? 0 : index / (total - 1);
        await heroHover(`${analyzerPanel("roughness")} canvas`, 0.5 + 0.06 * t, 0.5, 30);
        if (index === 4) markGuide("interaction", "hover a point");
        if (index === 7) markGuide("success", "the drill-down names the strongest bands");
      },
    },
  ],
};

describe("Manual guide — 005 analyzers", () => {
  it("captures chapter 005", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

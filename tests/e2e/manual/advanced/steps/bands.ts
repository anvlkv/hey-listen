/**
 * Advanced-analysis tutorial, first act: the recording, the window, the multi-output
 * filter and reading one band at a time.
 */
import { analyzerPanel, graphNode, SEL } from "../../../support/selectors.ts";
import { BIRD_BANDS_FIXTURE } from "../../../support/fixtures.ts";
import {
  canvasHasInk,
  count,
  openTool,
  showSources,
  waitFor,
  waitForAnalyzer,
} from "../../../support/helpers.ts";
import {
  collapseGraphPalette,
  filterSwitchOn,
  importGraph,
  toggleFilter,
} from "../../../support/graph.ts";
import { settleGraphLayout } from "../../../support/manualGraph.ts";
import { windowFieldsBurst } from "../../../support/guideBursts.ts";
import { guideRects, hoverTour, markGuide } from "../../../support/guideCapture.ts";
import { analyzerRects } from "../../../support/hero.ts";
import type { GuideStep } from "../../../support/guideCapture.ts";
import { CALL_BAND, pickOutput } from "../shared.ts";

export const bandSteps: GuideStep[] = [
  {
    id: "01-source",
    caption:
      "One recording, one question: a bird call sits somewhere in this 25-second, mono, 22.05 kHz capture. The Sources rail names the source; frame the calls at 10.0 to 16.0 seconds.",
    focus: "source",
    seconds: 6.4,
    frames: 8,
    before: showSources,
    act: async (index) => {
      await hoverTour([SEL.source, SEL.sourceStorageBadge, SEL.timeline, SEL.timelineWindowEdit])(
        index,
      );
      if (index === 1) markGuide("interaction", "name the source");
      if (index === 3) markGuide("success", "a 25.2 s recording, framed to 10–16 s");
    },
  },
  {
    id: "02-window",
    caption:
      "Type the bounds: Start 10 and End 16 commit together, and every analyzer, the filter and the graph measure only that span.",
    focus: "popover.panel",
    extraRects: guideRects(),
    seconds: 5,
    frames: 7,
    ...windowFieldsBurst({ interaction: "type the window", success: "one window, every tool" }),
  },
  {
    id: "03-bands",
    caption:
      "One input, three band outputs: rumble below 800 Hz on output 0, the call band 2.5–8 kHz on output 1, air above 9 kHz on output 2. Import the graph as DOT, or wire the ports by hand.",
    focus: "graph.canvas",
    extraRects: guideRects({
      "graph.canvas": SEL.graphCanvas,
      "graph.channel": SEL.graphChannel,
    }),
    seconds: 6.6,
    frames: 8,
    before: async () => {
      await openTool("filter");
      await waitFor(
        async () => (await count(SEL.graphCanvas)) > 0,
        "the filter graph did not render",
      );
      await importGraph(BIRD_BANDS_FIXTURE);
      await waitFor(
        async () => (await count(graphNode("output"))) === 3,
        "the three-band filter did not import",
      );
      await settleGraphLayout();
      await collapseGraphPalette();
      await browser.pause(300);
    },
    act: async (index) => {
      await hoverTour([
        SEL.graphCanvas,
        graphNode("input"),
        graphNode("lowpass"),
        graphNode("output"),
        SEL.graphHint,
      ])(index);
      if (index === 1) markGuide("interaction", "one input");
      if (index === 3) markGuide("success", "three bands, three outputs");
    },
  },
  {
    id: "04-channel",
    caption:
      "Switch Filter on and every analyzer reads the graph's output. Its Output selector picks which band the shared analysis channel listens to: Output 2 is the call band.",
    focus: "graph.channel",
    extraRects: guideRects({
      "graph.channel": SEL.graphChannel,
      "toolbar.filter": SEL.toolbarFilter,
    }),
    seconds: 6,
    frames: 8,
    before: async () => {
      if (!(await filterSwitchOn())) await toggleFilter();
      await waitFor(
        async () => (await count(SEL.graphChannel)) > 0,
        "the filter tab offered no Output selector",
      );
      await pickOutput(CALL_BAND);
    },
    act: async (index) => {
      await hoverTour([SEL.graphChannel, SEL.toolbarFilter, SEL.graphCanvas])(index);
      if (index === 0) markGuide("interaction", "pick the call band");
      if (index === 3) markGuide("success", "every analyzer reads the chosen band");
    },
  },
  {
    id: "05-spectrum",
    caption:
      "The call-band spectrum peaks near 5.4 kHz — that is the bird call. Same window, same grid; the filter decided which band this tab sees.",
    focus: "analyzer.spectrum",
    extraRects: guideRects(analyzerRects("spectrum")),
    seconds: 5.6,
    frames: 8,
    before: async () => {
      await openTool("spectrum");
      await waitForAnalyzer("spectrum");
      await browser.waitUntil(async () => canvasHasInk(`${analyzerPanel("spectrum")} canvas`), {
        timeout: 30_000,
        timeoutMsg: "the spectrum chart never drew anything",
      });
    },
    act: async (index) => {
      await hoverTour([`${analyzerPanel("spectrum")} canvas`, SEL.timeline])(index);
      if (index === 1) markGuide("interaction", "read the call band");
      if (index === 3) markGuide("success", "the call peaks near 5.4 kHz");
    },
  },
  {
    id: "06-rumble",
    caption:
      "Pick Output 1 — the rumble — and the same Spectrum tab reads the low band instead. One filter graph, three views of one recording.",
    focus: "analyzer.spectrum",
    extraRects: guideRects(analyzerRects("spectrum")),
    seconds: 5.6,
    frames: 8,
    before: async () => {
      await openTool("filter");
      await collapseGraphPalette();
      await pickOutput("Output 1");
      await openTool("spectrum");
      await waitForAnalyzer("spectrum");
      await browser.pause(800);
      await browser.waitUntil(async () => canvasHasInk(`${analyzerPanel("spectrum")} canvas`), {
        timeout: 30_000,
        timeoutMsg: "the rumble spectrum never drew anything",
      });
    },
    act: async (index) => {
      await hoverTour([`${analyzerPanel("spectrum")} canvas`, SEL.timeline])(index);
      if (index === 1) markGuide("interaction", "switch band");
      if (index === 3) markGuide("success", "same tab, another band");
    },
  },
];

/**
 * Manual video guide — 004, *Shape the sound*.
 *
 * Filter and Synth are the same kind of graph: a chain of nodes you wire, adjust, nest
 * and exchange as text. This chapter shows the chain, the palette, a subsystem and the
 * switch that puts the filter in front of every measurement.
 */
import { SEL } from "../../support/selectors.ts";
import { GRAPH_FIXTURES, SUBSYSTEM_FIXTURES } from "../../support/fixtures.ts";
import { count, openTool, waitFor } from "../../support/helpers.ts";
import { filterSwitchOn, importGraph, toggleFilter } from "../../support/graph.ts";
import { settleGraphLayout } from "../../support/manualGraph.ts";
import { guideRects } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

const CHAPTER: GuideChapter = {
  id: "004",
  title: "Shape the sound",
  summary:
    "Two graph editors change the audio: Filter processes the source before any analyzer sees it, Synth generates a source of its own.",
  steps: [
    {
      id: "01-chain",
      caption:
        "A filter chain reads left to right: input, tone shaping, space, limiter. Drag from one labelled port to another; incompatible ports are refused.",
      focus: "graph.canvas",
      seconds: 4.8,
      before: async () => {
        await openTool("filter");
        await waitFor(
          async () => (await count(SEL.graphCanvas)) > 0,
          "the filter graph did not render",
        );
        await importGraph(GRAPH_FIXTURES.filter);
        await settleGraphLayout();
      },
    },
    {
      id: "02-palette",
      caption:
        "The palette holds every node kind. Search it, then click to add, or drag onto a wire to splice the node in place.",
      focus: "graph.palette",
      extraRects: guideRects(),
      seconds: 4.4,
    },
    {
      id: "03-subsystem",
      caption:
        "A graph can nest another graph. Open the thumbnail to edit the subsystem in its own tab; the parent updates as you do.",
      focus: "graph.canvas",
      seconds: 4.6,
      before: async () => {
        await importGraph(SUBSYSTEM_FIXTURES.filter);
        await settleGraphLayout();
      },
    },
    {
      id: "04-switch",
      caption:
        "Switch Filter on to hear and measure the processed signal. Every analyzer, the preview and the waveform then read the graph's output.",
      focus: "toolbar.filter",
      extraRects: guideRects({ "toolbar.filter": SEL.toolbarFilter }),
      seconds: 4.4,
      cursor: { selector: SEL.toolbarFilter },
      before: async () => {
        if (!(await filterSwitchOn())) await toggleFilter();
        await browser.pause(400);
      },
    },
  ],
};

describe("Manual guide — 004 graphs", () => {
  it("captures chapter 004", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

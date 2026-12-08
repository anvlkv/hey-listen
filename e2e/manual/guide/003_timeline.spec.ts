/**
 * Manual video guide — 003, *Frame the question on the Timeline*.
 *
 * The analysis window is what every analyzer measures. This chapter shows the two ways
 * to set it — drag or type — the right-click menu, and zoom as a view-only move.
 */
import { SEL } from "../../support/selectors.ts";
import { click, count, waitFor, wheelOver } from "../../support/helpers.ts";
import {
  closeWindowPopover,
  closeTimelineMenu,
  openTimelineMenu,
} from "../../support/timelinePrecision.ts";
import { heroHover } from "../../support/hero.ts";
import { guideRects, hoverTour, markGuide } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

const CHAPTER: GuideChapter = {
  id: "003",
  title: "Frame the question on the Timeline",
  summary:
    "The whole recording lives here. The analysis window is the part every tool measures, so this is where a vague question becomes a specific one.",
  steps: [
    {
      id: "01-window",
      caption:
        "The waveform, the selected analysis window, and the channel rail. The readout states both the window and the source duration.",
      focus: "timeline",
      seconds: 4.8,
      frames: 7,
      act: async (index) => {
        await hoverTour([
          SEL.timeline,
          SEL.timelineWindowEdit,
          SEL.timelineCanvas,
          SEL.channelMix,
          SEL.channelRight,
        ])(index);
        if (index === 1) markGuide("success", "the readout frames the question");
      },
    },
    {
      id: "02-fields",
      caption:
        "Know the numbers? Type them. Start, End and Duration commit together, and the arrows step through recent windows.",
      focus: "popover.panel",
      extraRects: guideRects(),
      seconds: 4.8,
      frames: 7,
      before: async () => {
        await click(SEL.timelineWindowEdit);
        await waitFor(
          async () => (await count(".pop-panel")) > 0,
          "the numeric window fields did not open",
        );
        await browser.pause(250);
      },
      act: async (index) => {
        await hoverTour([
          SEL.timelineWindowEdit,
          ".pop-panel",
          SEL.timelineWindowBack,
          SEL.timelineWindowForward,
        ])(index);
        if (index === 1) markGuide("interaction", "type the window");
      },
      after: closeWindowPopover,
    },
    {
      id: "03-menu",
      caption:
        "Right-click the waveform for the quick actions: set the window start or end here, add an annotation, snap to the grid.",
      focus: "timeline.menu",
      extraRects: guideRects({ "timeline.menu": SEL.timelineMenu }),
      seconds: 5,
      frames: 6,
      before: async () => {
        await openTimelineMenu(0.55);
      },
      act: async (index) => {
        await hoverTour([
          SEL.timelineMenu,
          SEL.timelineMenuStart,
          SEL.timelineMenuEnd,
          SEL.timelineMenuAnnotation,
        ])(index);
        if (index === 1) markGuide("success", "the quick actions are one right-click away");
      },
      after: closeTimelineMenu,
    },
    {
      id: "04-zoom",
      caption:
        "Scroll to zoom the view. Zoom changes only what you see — it never re-runs a tool. Z frames the window, 0 fits the source.",
      focus: "timeline",
      shortcut: ["Z", "0", "=", "-"],
      seconds: 4.8,
      frames: 10,
      intervalMs: 30,
      act: async (index) => {
        if (index === 0) {
          await heroHover(SEL.timelineCanvas, 0.5, 0.5, 40);
          return;
        }
        await wheelOver(SEL.timelineCanvas, -50);
        if (index === 2) markGuide("interaction", "scroll to zoom");
        if (index === 6) markGuide("success", "zoom changes the view, not the analysis");
      },
    },
  ],
};

describe("Manual guide — 003 timeline", () => {
  it("captures chapter 003", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

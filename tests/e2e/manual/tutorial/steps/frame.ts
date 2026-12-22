/**
 * The tutorial's second act: make the question exact, step through candidates, read the
 * menu, write the evidence down, then prove the loop seam on level, brightness and pitch.
 *
 * Split out of `tutorial.spec.ts`; the step order here is the film's order.
 */
import { analyzerPanel, SEL } from "../../../support/selectors.ts";
import {
  click,
  count,
  openTool,
  waitFor,
  waitForAnalyzer,
  wheelOver,
} from "../../../support/helpers.ts";
import { analyzerRects, heroHover } from "../../../support/hero.ts";
import { selectAnnotationBurst, writeNoteBurst } from "../../../support/guideBursts.ts";
import { guideRects, hoverTour, markGuide } from "../../../support/guideCapture.ts";
import type { GuideStep } from "../../../support/guideCapture.ts";
import {
  closeTimelineMenu,
  closeWindowPopover,
  openTimelineMenu,
  pressOnTimeline,
  setInputValue,
} from "../../../support/timelinePrecision.ts";

export const frameSteps: GuideStep[] = [
  {
    id: "10-frame",
    caption:
      "Now make the question specific. Type the exact start and end, and every open tool re-runs on that span alone.",
    focus: "popover.panel",
    extraRects: guideRects(),
    seconds: 5.6,
    frames: 7,
    before: async () => {
      await click(SEL.timelineWindowEdit);
      await waitFor(
        async () => (await count(SEL.windowStart)) > 0,
        "the window fields did not open",
      );
      await setInputValue(SEL.windowStart, "1:00.00");
      await browser.pause(250);
      await setInputValue(SEL.windowEnd, "1:31.20");
      await browser.pause(350);
    },
    act: async (index) => {
      await hoverTour([SEL.timelineWindowEdit, SEL.windowStart, SEL.windowEnd, SEL.windowDuration])(
        index,
      );
      if (index === 2) markGuide("interaction", "type the exact bounds");
      if (index === 3) markGuide("success", "the window is now a specific question");
    },
    after: closeWindowPopover,
  },
  {
    id: "11-history",
    caption:
      "A framing is a guess you revise. The history arrows step back and forward through committed windows, so candidates are cheap to compare.",
    focus: "timeline",
    extraRects: guideRects(),
    seconds: 5.2,
    frames: 7,
    before: async () => {
      await click(SEL.timelineWindowBack);
      await browser.pause(350);
    },
    act: async (index) => {
      if (index === 3) {
        await click(SEL.timelineWindowForward);
        markGuide("interaction", "step forward again");
        await browser.pause(300);
        return;
      }
      await hoverTour([SEL.timelineWindowBack, SEL.timelineWindowForward, SEL.timeline])(index);
      if (index === 1) markGuide("success", "compare candidates without losing your place");
    },
  },
  {
    id: "12-zoom",
    caption:
      "Scroll to zoom; press zero to fit the whole source. Zoom only changes what you see — it never re-runs a tool.",
    focus: "timeline",
    shortcut: ["0", "Z", "=", "-"],
    seconds: 5.4,
    frames: 10,
    intervalMs: 25,
    act: async (index) => {
      if (index === 0) {
        await heroHover(SEL.timelineCanvas, 0.5, 0.5, 0);
        return;
      }
      if (index >= 7) {
        await pressOnTimeline("0");
        return;
      }
      await wheelOver(SEL.timelineCanvas, -60);
      if (index === 2) markGuide("interaction", "scroll to zoom");
      if (index === 7) markGuide("success", "0 fits the source, analysis unchanged");
    },
  },
  {
    id: "13-menu",
    caption:
      "Right-click the waveform for the quick actions: set the window start or end here, add an annotation, or frame the whole source.",
    focus: "timeline.menu",
    extraRects: guideRects({ "timeline.menu": SEL.timelineMenu }),
    seconds: 5.2,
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
        SEL.timelineMenuWhole,
      ])(index);
      if (index === 1) markGuide("success", "the quick actions are one right-click away");
    },
    after: closeTimelineMenu,
  },
  {
    id: "14-annotations",
    caption:
      "When a chart shows something worth keeping, pin it. A selected annotation is drawn on the Timeline and every time-based chart.",
    focus: "app",
    seconds: 5.4,
    frames: 7,
    ...selectAnnotationBurst("one note, drawn everywhere"),
  },
  {
    id: "15-annotate",
    caption:
      "Press N to write a note at the playhead. It freezes the moment and its values, so later analysis cannot rewrite them.",
    focus: "app",
    shortcut: ["N", "E", "Cmd/Ctrl+Enter"],
    seconds: 5.4,
    frames: 7,
    ...writeNoteBurst("N adds a note at the playhead", "the evidence is frozen with the note"),
  },
  {
    id: "16-seam-level",
    caption:
      "A loop is only a loop if both edges match. Read the envelope's first and last level; a short window gives sample-level detail.",
    focus: "analyzer.frameRms",
    extraRects: guideRects(analyzerRects("frameRms")),
    seconds: 5.6,
    frames: 10,
    intervalMs: 25,
    before: async () => {
      await openTool("frameRms");
      await waitForAnalyzer("frameRms");
    },
    act: async (index) => {
      if (index < 5) {
        await heroHover(`${analyzerPanel("frameRms")} canvas`, 0.03, 0.5, 20);
        if (index === 2) markGuide("interaction", "read the first frame");
        if (index === 4) markGuide("interaction", "and the last frame");
        return;
      }
      await heroHover(`${analyzerPanel("frameRms")} canvas`, 0.97, 0.5, 20);
      if (index === 7) markGuide("success", "the edges are level-matched");
    },
  },
  {
    id: "17-seam-brightness",
    caption:
      "Level is not enough: a seam can click in brightness. Track the centroid across the window and compare its first and last values.",
    focus: "analyzer.spectralCentroid",
    extraRects: guideRects(analyzerRects("spectralCentroid")),
    seconds: 5.4,
    frames: 10,
    intervalMs: 25,
    before: async () => {
      await openTool("spectralCentroid");
      await waitForAnalyzer("spectralCentroid");
    },
    act: async (index) => {
      if (index < 5) {
        await heroHover(`${analyzerPanel("spectralCentroid")} canvas`, 0.04, 0.5, 20);
        if (index === 2) markGuide("interaction", "centroid at the start");
        return;
      }
      await heroHover(`${analyzerPanel("spectralCentroid")} canvas`, 0.96, 0.5, 20);
      if (index === 7) markGuide("success", "the seam is bright-matched");
    },
  },
  {
    id: "18-seam-pitch",
    caption:
      "And pitch: a note that changes across the seam bends the loop. Check the edges — and notice when no pitch is reported.",
    focus: "analyzer.pitchPyin",
    extraRects: guideRects(analyzerRects("pitchPyin")),
    seconds: 5.4,
    frames: 10,
    intervalMs: 25,
    before: async () => {
      // The tab from step 07 exists; focusing it re-mounts its panel (an inactive
      // dockview tab has no DOM to hover).
      await openTool("pitchPyin");
      await waitForAnalyzer("pitchPyin");
    },
    act: async (index) => {
      if (index < 5) {
        await heroHover(`${analyzerPanel("pitchPyin")} canvas`, 0.03, 0.5, 20);
        if (index === 2) markGuide("interaction", "pitch at the start");
        return;
      }
      await heroHover(`${analyzerPanel("pitchPyin")} canvas`, 0.97, 0.5, 20);
      if (index === 7) markGuide("success", "the seam holds its pitch");
    },
  },
];

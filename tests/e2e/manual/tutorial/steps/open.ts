/**
 * The tutorial's first act: what the window is, how to say what the sound is, how to frame
 * it, and the five tools that characterise it.
 *
 * Split out of `tutorial.spec.ts` so the chapter spec stays inside the file-length budget;
 * the step order here is the film's order and must not be rearranged.
 */
import { analyzerPanel, SEL } from "../../../support/selectors.ts";
import {
  click,
  count,
  openTool,
  showSources,
  waitFor,
  waitForAnalyzer,
} from "../../../support/helpers.ts";
import { analyzerRects, heroHover } from "../../../support/hero.ts";
import { guideRects, hoverTour, markGuide } from "../../../support/guideCapture.ts";
import type { GuideStep } from "../../../support/guideCapture.ts";

export const openSteps: GuideStep[] = [
  {
    id: "01-window",
    caption:
      "Analysis needs a recording and a question. One window holds the source, the region you measure, and the charts that answer for it.",
    focus: "app",
    seconds: 6.5,
    frames: 9,
    act: async (index) => {
      const tour = [
        SEL.toolbar,
        SEL.activitybar,
        SEL.sidebar,
        SEL.workbench,
        SEL.annotationsRegion,
        SEL.timeline,
      ];
      await hoverTour(tour)(index);
      if (index === 2) markGuide("success", "one window, one recording, one question");
    },
  },
  {
    id: "02-source",
    caption:
      "First say what the sound is. The Sources rail names the file, its sample rate and channels, and how a save will keep it.",
    focus: "source",
    seconds: 5.4,
    frames: 7,
    before: showSources,
    act: async (index) => {
      await hoverTour([SEL.source, SEL.sourceStorageBadge, SEL.timeline])(index);
      if (index === 1) markGuide("success", "you know what you are measuring");
    },
  },
  {
    id: "03-timeline",
    caption:
      "The Timeline holds the whole recording. The shaded band is the analysis window — the only part any tool is allowed to measure.",
    focus: "timeline",
    seconds: 5.6,
    frames: 7,
    act: async (index) => {
      await hoverTour([
        SEL.timeline,
        SEL.timelineWindowEdit,
        SEL.timelineCanvas,
        SEL.channelMix,
        SEL.channelRight,
      ])(index);
      if (index === 1) markGuide("success", "the window is the question");
    },
  },
  {
    id: "04-spectrum",
    caption:
      "Characterise brightness first. The spectrum squeezes the window into one picture of which frequencies carry energy: rumble, body, air.",
    focus: "analyzer.spectrum",
    extraRects: guideRects(analyzerRects("spectrum")),
    seconds: 5.6,
    frames: 10,
    intervalMs: 25,
    before: async () => {
      await openTool("spectrum");
      await waitForAnalyzer("spectrum");
    },
    act: async (index, total) => {
      const t = total <= 1 ? 0 : index / (total - 1);
      await heroHover(`${analyzerPanel("spectrum")} canvas`, 0.25 + 0.5 * t, 0.5, 20);
      if (index === 2) markGuide("interaction", "hover the spectrum");
      if (index === 6) markGuide("success", "the brightest band is visible");
    },
  },
  {
    id: "05-spectrogram",
    caption:
      "The spectrum collapses time. The spectrogram keeps it, so you see where energy moves and where it holds steady.",
    focus: "analyzer.spectrogram",
    extraRects: guideRects(analyzerRects("spectrogram")),
    seconds: 5.6,
    frames: 9,
    before: async () => {
      await openTool("spectrogram");
      await waitForAnalyzer("spectrogram");
    },
    act: async (index, total) => {
      const t = total <= 1 ? 0 : index / (total - 1);
      await heroHover(`${analyzerPanel("spectrogram")} canvas`, 0.15 + 0.7 * t, 0.5, 20);
      if (index === 3) markGuide("interaction", "read the energy over time");
      if (index === 6) markGuide("success", "where the sound stays steady");
    },
  },
  {
    id: "06-loudness",
    caption:
      "Dynamics next: momentary loudness tracks push and pull over time, and needs no calibration to be meaningful.",
    focus: "analyzer.loudnessMomentary",
    extraRects: guideRects(analyzerRects("loudnessMomentary")),
    seconds: 5.4,
    frames: 9,
    before: async () => {
      await openTool("loudnessMomentary");
      await waitForAnalyzer("loudnessMomentary");
    },
    act: async (index, total) => {
      const t = total <= 1 ? 0 : index / (total - 1);
      await heroHover(`${analyzerPanel("loudnessMomentary")} canvas`, 0.1 + 0.8 * t, 0.5, 20);
      if (index === 3) markGuide("interaction", "read the dynamics");
      if (index === 6) markGuide("success", "quiet and loud are now numbers");
    },
  },
  {
    id: "07-pitch",
    caption:
      "Pitch asks the melodic question. On a single voice the tracker draws a line; on dense chords it mostly reports no pitch.",
    focus: "analyzer.pitchPyin",
    extraRects: guideRects(analyzerRects("pitchPyin")),
    seconds: 5.4,
    frames: 9,
    before: async () => {
      await openTool("pitchPyin");
      await waitForAnalyzer("pitchPyin");
    },
    act: async (index, total) => {
      const t = total <= 1 ? 0 : index / (total - 1);
      await heroHover(`${analyzerPanel("pitchPyin")} canvas`, 0.1 + 0.8 * t, 0.5, 20);
      if (index === 3) markGuide("interaction", "follow the fundamental");
      if (index === 7) markGuide("success", "the melody is a line, not a guess");
    },
  },
  {
    id: "08-tempo",
    caption:
      "Rhythm last. Onsets suggest attacks; tempo estimates a pulse — read its confidence before you trust the number.",
    focus: "analyzer.tempo",
    extraRects: guideRects(analyzerRects("tempo")),
    seconds: 5.4,
    frames: 9,
    before: async () => {
      await openTool("tempo");
      await waitForAnalyzer("tempo");
    },
    act: async (index, total) => {
      const t = total <= 1 ? 0 : index / (total - 1);
      await heroHover(`${analyzerPanel("tempo")} canvas`, 0.1 + 0.8 * t, 0.5, 20);
      if (index === 3) markGuide("interaction", "count the attacks");
      if (index === 7) markGuide("success", "the pulse is in the picture");
    },
  },
  {
    id: "09-params",
    caption:
      "Shared parameters — FFT size, hop, window and frequency range — put every chart on one grid. Per-tool options can still differ.",
    focus: "popover.panel",
    extraRects: guideRects(),
    seconds: 5.4,
    frames: 7,
    before: async () => {
      await click(SEL.toolbarParams);
      await waitFor(async () => (await count(".pop-panel")) > 0, "the params popover did not open");
    },
    act: async (index) => {
      await hoverTour([SEL.toolbarParams, ".pop-panel", SEL.toolbarParams])(index);
      if (index === 1) markGuide("success", "one grid behind every chart");
    },
    // Toggle the trigger shut: a synthetic Escape can be swallowed while the WebView is
    // busy, and a synthetic click on the toolbar is not an "outside press" to Kobalte.
    after: async () => {
      if ((await count(".pop-panel")) > 0) await click(SEL.toolbarParams);
      await waitFor(
        async () => (await count(".pop-panel")) === 0,
        "the params popover stayed open",
      );
    },
  },
];

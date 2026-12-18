/**
 * Advanced-analysis tutorial — *Split the bands and chart the call*.
 *
 * A second standalone tutorial film on a different recording: `bird.wav`, a 25-second
 * mono 22.05 kHz capture. The case is a multi-output filter (rumble / call band / air on
 * three output channels) feeding an analysis graph pinned to the call band, a Rhai node
 * that extracts the call's peak frequency, and named chart sinks.
 *
 * The project opens from `video/story-assets/advanced-example.heyl` (the same source,
 * window and analysis graph); the filter graph is imported on screen from
 * `e2e/fixtures/bird-bands.dot`, the graph the project already carries.
 *
 * The steps live in `steps/`, one module per act, so this file stays the chapter's shape.
 *
 * Run with `npm run capture:tutorial` (needs the desktop app + WebDriver, like the suite).
 */
import { openAdvancedProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";
import { bandSteps } from "./steps/bands.ts";
import { graphSteps } from "./steps/graph.ts";

const CHAPTER: GuideChapter = {
  id: "tutorial-advanced",
  kind: "tutorial",
  title: "Split the bands and chart the call",
  summary:
    "A second case on a real recording: a multi-output filter splits a noisy bird capture into rumble, call band and air, then an analysis graph turns the call band into a spectrum, a peak frequency and a pitch track.",
  steps: [...bandSteps, ...graphSteps],
};

describe("Manual guide — advanced analysis tutorial", () => {
  it("captures the advanced tutorial", async () => {
    await runChapter(CHAPTER, { setup: openAdvancedProject });
  });
});

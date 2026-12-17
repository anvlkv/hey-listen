/**
 * Manual video guide — the **long tutorial**, *How to do audio analysis, end to end*.
 *
 * The eleven chapters each teach one region. This film replays a whole analysis the way
 * a person actually does it: characterise the sound, frame the part that matters, look
 * for a loop, prove the seam from several tools, keep the evidence as annotations, listen
 * to the result, then take the data out. It is captured with the same primitives as a
 * chapter — one directory, one manifest, one timetable — and rendered by the
 * `AudioAnalysisTutorial` composition.
 *
 * The steps live in `steps/`, one module per act, so this file stays the chapter's shape
 * and the acts stay readable on their own. Their order is the film's order.
 *
 * Run with `npm run capture:tutorial` (needs the desktop app + WebDriver, like the suite).
 */
import { closeAllTabs } from "../../support/helpers.ts";
import { closeWindowsMatching } from "../../support/windows.ts";
import { expectLogErrors } from "../../support/logs.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";
import { composeSteps } from "./steps/compose.ts";
import { frameSteps } from "./steps/frame.ts";
import { keepSteps } from "./steps/keep.ts";
import { openSteps } from "./steps/open.ts";

// Closing the live reference at the end of the compare sequence logs this once.
expectLogErrors(/compare_peer_setup failed: the reference project '.*' is closed/);

const CHAPTER: GuideChapter = {
  id: "tutorial",
  kind: "tutorial",
  title: "How to do audio analysis, end to end",
  summary:
    "One recording, one question, one pass: characterise the sound, frame the part that matters, find a loop, prove the seam, keep the evidence, and compose it into one graph.",
  steps: [...openSteps, ...frameSteps, ...keepSteps, ...composeSteps],
};

describe("Manual guide — the analysis tutorial", () => {
  it("captures the tutorial", async () => {
    await runChapter(CHAPTER, {
      setup: openExampleProject,
      teardown: async () => {
        await closeAllTabs();
        await closeWindowsMatching(/^(compare|project)-\d+$/);
      },
    });
  });
});

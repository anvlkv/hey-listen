/**
 * Manual video guide — 011, *When something goes wrong*.
 *
 * A failure is reported where it happened, and the rest of the window stays usable.
 * The chapter opens a file the app cannot decode and reads the message.
 */
import { SEL } from "../../support/selectors.ts";
import { FIXTURES } from "../../support/fixtures.ts";
import { count, openFileFixture, waitFor } from "../../support/helpers.ts";
import { expectLogErrors } from "../../support/logs.ts";
import { guideRects, hoverTour, markGuide } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

// The chapter deliberately opens a file the app cannot decode; that log line is its point.
expectLogErrors(/probe_file failed: unsupported or unrecognized audio format/);

const CHAPTER: GuideChapter = {
  id: "011",
  title: "When something goes wrong",
  summary:
    "A failure is reported where it happened, with the rest of the window still usable. Nothing is half-loaded.",
  steps: [
    {
      id: "01-context",
      caption:
        "Before the failure: one source, its analysis window, and the tools that read it. The rule is one message per surface.",
      focus: "app",
      seconds: 4.4,
      frames: 7,
      act: async (index) => {
        await hoverTour([SEL.timeline, SEL.workbench, SEL.toolbar])(index);
        if (index === 1) markGuide("success", "one source, one window, one rule");
      },
    },
    {
      id: "02-error",
      caption:
        "A file that will not decode leaves an empty Timeline and a message in the Toolbar. Fix the cause and retry; undo if an edit went wrong.",
      focus: "toolbar.error",
      extraRects: guideRects({ "toolbar.error": SEL.toolbarError }),
      seconds: 5.2,
      frames: 8,
      before: async () => {
        await openFileFixture(FIXTURES.corrupt);
        // The decode failure is reported asynchronously, after the picker closes.
        await waitFor(
          async () => (await count(SEL.toolbarError)) > 0,
          "the toolbar never reported the corrupt file",
        );
      },
      act: async (index) => {
        await hoverTour([SEL.toolbarError, SEL.timelineEmpty])(index);
        if (index === 1) markGuide("success", "the message appears where the failure happened");
      },
    },
  ],
};

describe("Manual guide — 011 errors", () => {
  it("captures chapter 011", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

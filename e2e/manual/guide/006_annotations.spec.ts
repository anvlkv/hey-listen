/**
 * Manual video guide — 006, *Keep what you find*.
 *
 * An annotation is the user's note, frozen to a time and to the chart's values. The
 * chapter selects one, edits one, and adds one at the playhead.
 */
import { click, count, pressChord, waitFor } from "../../support/helpers.ts";
import { SEL } from "../../support/selectors.ts";
import { ensureAnnotationsRail } from "../../support/hero.ts";
import { hoverTour, markGuide } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

/** Any annotation card in the rail (the example project already has several). */
const HEADING = '[data-testid^="annotation.heading."]';
const BODY = '[data-testid^="annotation.bodyInput."]';
const CANCEL = '[data-testid^="annotation.cancel."]';

const CHAPTER: GuideChapter = {
  id: "006",
  title: "Keep what you find",
  summary:
    "An annotation is your note, attached to a moment or a span. It keeps the numbers and settings, so later analysis cannot rewrite your evidence.",
  steps: [
    {
      id: "01-selected",
      caption:
        "The rail holds this project's annotations. Select one and it is drawn on the Timeline and on every time-based chart.",
      focus: "app",
      seconds: 5,
      frames: 7,
      before: async () => {
        await ensureAnnotationsRail();
        await click(HEADING);
        await browser.pause(400);
      },
      act: async (index) => {
        await hoverTour([HEADING, SEL.timeline, SEL.annotationsRows])(index);
        if (index === 1) markGuide("success", "the annotation is drawn everywhere");
      },
    },
    {
      id: "02-edit",
      caption:
        "The first line becomes the title. The card keeps the tool, the time or span, and a frozen snapshot of the values that produced it.",
      focus: "app",
      seconds: 5,
      frames: 7,
      before: async () => {
        await click('[data-testid^="annotation.edit."]');
        await waitFor(async () => (await count(BODY)) > 0, "the annotation editor did not open");
      },
      act: async (index) => {
        await hoverTour([BODY, CANCEL])(index);
        if (index === 1) markGuide("interaction", "edit the note");
        if (index === 3) markGuide("success", "the values stay frozen with the note");
      },
      after: async () => {
        await click(CANCEL);
      },
    },
    {
      id: "03-add",
      caption:
        "Press N to add a note at the playhead. Writing never moves the window or the playhead — you are recording what you see.",
      focus: "app",
      shortcut: ["N", "E", "Cmd/Ctrl+Enter", "Cmd/Ctrl+Backspace"],
      seconds: 5,
      frames: 7,
      before: async () => {
        await pressChord("n");
        await waitFor(async () => (await count(BODY)) > 0, "the annotation editor did not open");
      },
      act: async (index) => {
        await hoverTour([BODY, CANCEL])(index);
        if (index === 1) markGuide("interaction", "N adds a note at the playhead");
        if (index === 3) markGuide("success", "writing moves neither the window nor the playhead");
      },
      after: async () => {
        await click(CANCEL);
      },
    },
  ],
};

describe("Manual guide — 006 annotations", () => {
  it("captures chapter 006", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

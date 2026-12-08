/**
 * Manual video guide — 006, *Keep what you find*.
 *
 * An annotation is the user's note, frozen to a time and to the chart's values. The
 * chapter selects one, edits one, and adds one at the playhead.
 */
import { editNoteBurst, selectAnnotationBurst, writeNoteBurst } from "../../support/guideBursts.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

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
      ...selectAnnotationBurst("the annotation is drawn everywhere"),
    },
    {
      id: "02-edit",
      caption:
        "The first line becomes the title. The card keeps the tool, the time or span, and a frozen snapshot of the values that produced it.",
      focus: "app",
      seconds: 5,
      frames: 7,
      ...editNoteBurst("the values stay frozen with the note"),
    },
    {
      id: "03-add",
      caption:
        "Press N to add a note at the playhead. Writing never moves the window or the playhead — you are recording what you see.",
      focus: "app",
      shortcut: ["N", "E", "Cmd/Ctrl+Enter", "Cmd/Ctrl+Backspace"],
      seconds: 5,
      frames: 7,
      ...writeNoteBurst(
        "N adds a note at the playhead",
        "writing moves neither the window nor the playhead",
      ),
    },
  ],
};

describe("Manual guide — 006 annotations", () => {
  it("captures chapter 006", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

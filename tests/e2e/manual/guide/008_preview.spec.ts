/**
 * Manual video guide — 008, *Listen, and drive by keyboard*.
 *
 * The transport plays the analysis window; the shortcuts window lists and rebinds every
 * command. This chapter shows the transport keys and the bindings surface.
 */
import { SEL } from "../../support/selectors.ts";
import { closeShortcutsWindow, openShortcutsWindow } from "../../support/shortcuts.ts";
import { guideRects, hoverTour, markGuide } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

const CHAPTER: GuideChapter = {
  id: "008",
  title: "Listen, and drive by keyboard",
  summary:
    "Listening is how you check an interpretation. The transport plays the window, the charts follow one playhead, and the keyboard frames a window.",
  steps: [
    {
      id: "01-transport",
      caption:
        "Space plays the analysis window and loops it. Stop keeps the playhead; the start button returns it. The speed changes what you hear, never what is measured.",
      focus: "timeline",
      shortcut: ["Space", "Shift+Space", "L", "F"],
      extraRects: guideRects({
        "timeline.loop": SEL.timelineLoop,
        "timeline.follow": SEL.timelineFollow,
      }),
      seconds: 5.2,
      frames: 8,
      act: async (index) => {
        await hoverTour([
          SEL.timelinePreview,
          SEL.timelineStop,
          SEL.timelineLoop,
          SEL.timelineFollow,
          SEL.timelineStart,
        ])(index);
        if (index === 3) markGuide("success", "the transport plays and loops the window");
      },
    },
    {
      id: "02-bindings",
      caption:
        "The Keyboard Shortcuts window lists every command by category with its current chord. Search, then record a new binding — it takes effect immediately.",
      shortcut: ["?"],
      chrome: "mac",
      chromeTitle: "Keyboard Shortcuts",
      seconds: 5.2,
      frames: 8,
      before: openShortcutsWindow,
      act: async (index) => {
        await hoverTour([SEL.shortcutsDialog, '[data-testid^="shortcuts.row."]'])(index);
        if (index === 1) markGuide("success", "every command lists its current chord");
      },
      after: closeShortcutsWindow,
    },
  ],
};

describe("Manual guide — 008 preview and keys", () => {
  it("captures chapter 008", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

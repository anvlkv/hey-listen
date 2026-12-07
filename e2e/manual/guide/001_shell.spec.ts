/**
 * Manual video guide — 001, *Find your way around the window*.
 *
 * The chapter that teaches the fixed regions: toolbar, activity bar, sidebar,
 * Workbench, annotations rail, Timeline — then the keyboard paths between them.
 */
import { SEL } from "../../support/selectors.ts";
import {
  click,
  count,
  openTool,
  pressChord,
  waitFor,
  waitForAnalyzer,
} from "../../support/helpers.ts";
import { ensureAnnotationsRail } from "../../support/hero.ts";
import { guideRects } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

const CHAPTER: GuideChapter = {
  id: "001",
  title: "Find your way around the window",
  summary:
    "One recording, one screen. The regions stay put, so you learn them once and go straight to the part you need.",
  steps: [
    {
      id: "01-window",
      caption:
        "Everything you measure lives in one window. The regions never move — only the Workbench is tabbed.",
      focus: "app",
      seconds: 4,
    },
    {
      id: "02-activity",
      caption:
        "The activity bar groups tools by the question you are asking: time, spectrum, pitch, rhythm, loudness, perception — then graphs.",
      focus: "activitybar",
      seconds: 4.4,
    },
    {
      id: "03-workbench",
      caption:
        "Open a tool and it becomes a Workbench tab. Open it again and the existing tab is focused instead of duplicated.",
      focus: "workbench",
      seconds: 4.2,
      before: async () => {
        await openTool("spectrogram");
        await waitForAnalyzer("spectrogram");
      },
    },
    {
      id: "04-annotations",
      caption:
        "Your notes live in the rail on the right. Select one and it is highlighted here, on the Timeline, and on every chart.",
      focus: "annotations",
      seconds: 4.2,
      before: async () => {
        await ensureAnnotationsRail();
        await click('[data-testid^="annotation.heading."]');
        await browser.pause(400);
      },
    },
    {
      id: "05-timeline",
      caption:
        "The Timeline holds the whole recording. Its analysis window decides what every open tool measures.",
      focus: "timeline",
      seconds: 4.2,
    },
    {
      id: "06-keyboard",
      caption:
        "Work without the mouse: F6 cycles regions, Ctrl+Tab cycles tabs, and the command palette runs anything.",
      focus: "palette.dialog",
      shortcut: ["F6", "Ctrl+Tab", "Cmd/Ctrl+K", "?"],
      cursor: { selector: SEL.paletteInput },
      extraRects: guideRects({ "palette.dialog": SEL.paletteDialog }),
      seconds: 4.6,
      before: async () => {
        await pressChord("Mod+K");
        await waitFor(
          async () => (await count(SEL.paletteDialog)) > 0,
          "the command palette did not open",
        );
        await browser.pause(250);
      },
      after: async () => {
        await pressChord("Escape");
        await browser.pause(200);
      },
    },
  ],
};

describe("Manual guide — 001 the shell", () => {
  it("captures chapter 001", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

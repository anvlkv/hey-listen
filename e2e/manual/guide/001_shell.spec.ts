/**
 * Manual video guide — 001, *Find your way around the window*.
 *
 * The chapter that teaches the fixed regions: toolbar, activity bar, sidebar,
 * Workbench, annotations rail, Timeline — then the keyboard paths between them.
 *
 * Every step is a short **burst** of real interaction (like the hero film) rather than a
 * still, so the pointer moves, panels respond and tabs open across the shot. Each
 * meaningful click is logged with `markGuide` (a click sound, a ripple) and each state the
 * step achieves is logged as a **success** (a ding), which the film's timetable turns into
 * the chapter's soundtrack.
 */
import { activityTab, SEL, sidebarTool } from "../../support/selectors.ts";
import {
  click,
  closeAllTabs,
  count,
  pressChord,
  waitFor,
  waitForAnalyzer,
} from "../../support/helpers.ts";
import { ensureAnnotationsRail } from "../../support/hero.ts";
import { guideRects, hoverAndRecord, markGuide } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

/** Hover a selector on the current burst frame, recording the pointer for the film. */
async function hover(selector: string): Promise<void> {
  await hoverAndRecord(selector, 0.5, 0.5, 0);
}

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
      seconds: 5.2,
      frames: 10,
      intervalMs: 40,
      act: async (index) => {
        const tour = [
          SEL.toolbar,
          SEL.activitybar,
          SEL.sidebar,
          SEL.workbench,
          SEL.annotationsRegion,
          SEL.timeline,
        ];
        await hover(tour[Math.min(index, tour.length - 1)]);
        if (index === 0) markGuide("success", "the window is ready");
      },
    },
    {
      id: "02-toolbar",
      caption:
        "The Toolbar carries the project's name, the shared analysis parameters, the preview output, and the two switches you reach most: Annotations and Appearance.",
      focus: "toolbar",
      seconds: 5,
      frames: 6,
      act: async (index) => {
        const controls = [
          SEL.projectName,
          SEL.toolbarParams,
          SEL.toolbarView,
          SEL.toolbarAnnotations,
        ];
        await hover(controls[Math.min(index, controls.length - 1)]);
        if (index === 1) markGuide("success", "the Toolbar is the control strip");
      },
    },
    {
      id: "03-activity",
      caption:
        "The activity bar groups tools by the question you are asking: time, spectrum, pitch, rhythm, loudness, perception — then the graph editors.",
      focus: "activitybar",
      seconds: 5.4,
      frames: 7,
      // Start from a section the next click will not re-select (which would collapse).
      before: async () => {
        await click(activityTab("perception"));
        await browser.pause(140);
      },
      act: async (index) => {
        const sections = ["time", "spectral", "pitch", "rhythm"];
        const step = index - 1;
        // Frames 1…4 each switch to a different section; the rest rest on the last one.
        if (step < 0 || step >= sections.length) {
          await hover(activityTab("rhythm"));
          return;
        }
        const section = sections[step];
        await hover(activityTab(section));
        await click(activityTab(section));
        markGuide("interaction", `activity bar → ${section}`);
        await browser.pause(160);
        if (step === 1) markGuide("success", "the Sidebar follows the section");
      },
    },
    {
      id: "04-workbench",
      caption:
        "Open a tool and it becomes a Workbench tab. Open it again and the existing tab is focused instead of duplicated.",
      focus: "workbench",
      seconds: 5.6,
      frames: 9,
      before: async () => {
        await closeAllTabs();
        await click(activityTab("spectral"));
        await waitFor(
          async () => (await count(sidebarTool("spectrogram"))) > 0,
          "the Spectral tool list did not open",
        );
      },
      act: async (index) => {
        if (index === 1) {
          await hover(sidebarTool("spectrogram"));
          await click(sidebarTool("spectrogram"));
          markGuide("interaction", "open the spectrogram");
        } else if (index === 3) {
          await waitForAnalyzer("spectrogram");
          markGuide("success", "the spectrogram becomes a tab");
        } else if (index === 5) {
          await hover(sidebarTool("spectrogram"));
          await click(sidebarTool("spectrogram"));
          markGuide("interaction", "open it again");
        } else if (index === 7) {
          markGuide("success", "the same tab is focused, not duplicated");
        }
      },
    },
    {
      id: "05-annotations",
      caption:
        "Your notes live in the rail on the right. Select one and it is highlighted here, on the Timeline, and on every chart.",
      focus: "annotations",
      seconds: 5.4,
      frames: 6,
      before: async () => {
        await ensureAnnotationsRail();
      },
      act: async (index) => {
        const heading = '[data-testid^="annotation.heading."]';
        await hover(heading);
        if (index === 1) {
          await click(heading);
          markGuide("interaction", "select an annotation");
          await browser.pause(280);
          markGuide("success", "the annotation is drawn everywhere");
        }
      },
    },
    {
      id: "06-timeline",
      caption:
        "The Timeline holds the whole recording. Its analysis window decides what every open tool measures.",
      focus: "timeline",
      seconds: 5,
      frames: 6,
      act: async (index) => {
        const target = index < 3 ? SEL.timelineWindowEdit : SEL.timeline;
        await hover(target);
        if (index === 3) markGuide("success", "the analysis window frames the question");
      },
    },
    {
      id: "07-keyboard",
      caption:
        "Work without the mouse: F6 cycles regions, Ctrl+Tab cycles tabs, and the command palette runs anything.",
      focus: "palette.dialog",
      shortcut: ["F6", "Ctrl+Tab", "Cmd/Ctrl+K", "?"],
      extraRects: guideRects({ "palette.dialog": SEL.paletteDialog }),
      seconds: 5.4,
      frames: 6,
      before: async () => {
        await pressChord("Mod+K");
        await waitFor(
          async () => (await count(SEL.paletteDialog)) > 0,
          "the command palette did not open",
        );
        await browser.pause(220);
      },
      act: async (index) => {
        await hover(SEL.paletteInput);
        if (index === 1) markGuide("interaction", "Cmd/Ctrl+K opens the palette");
        if (index === 2) markGuide("success", "every command is one search away");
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
    await runChapter(CHAPTER, {
      setup: async () => {
        await openExampleProject();
        await ensureAnnotationsRail();
      },
    });
  });
});

/**
 * The tutorial's third act: listen, drive by keyboard, compare, export and keep the project.
 *
 * Split out of `tutorial.spec.ts`; the step order here is the film's order.
 */
import { SEL } from "../../../support/selectors.ts";
import { click, closeAllTabs, count, pressChord, waitFor } from "../../../support/helpers.ts";
import { analyzerRects, ensureAnnotationsRail } from "../../../support/hero.ts";
import { compareToolFromMain, compareView, waitForCompareChart } from "../../../support/compare.ts";
import { openProjectWindow } from "../../../support/windows.ts";
import { closeShortcutsWindow, openShortcutsWindow } from "../../../support/shortcuts.ts";
import { waitForShell } from "../../../support/app.ts";
import { exportPopoverBurst, exportRailBurst } from "../../../support/guideBursts.ts";
import { guideRects, hoverTour, markGuide } from "../../../support/guideCapture.ts";
import type { GuideStep } from "../../../support/guideCapture.ts";
import { REFERENCE_PROJECT, openProject } from "../../../support/guideSession.ts";

/** The second window the compare step opens; kept between that step's `before` and `act`. */
let reference = "";

export const keepSteps: GuideStep[] = [
  {
    id: "19-listen",
    caption:
      "Then listen: the numbers narrow candidates, the ear decides. Space plays the analysis window on a loop, with every chart following.",
    focus: "timeline",
    shortcut: ["Space", "L", "F"],
    extraRects: guideRects({
      "timeline.loop": SEL.timelineLoop,
      "timeline.follow": SEL.timelineFollow,
    }),
    seconds: 6,
    frames: 8,
    act: async (index) => {
      if (index === 1) {
        await click(SEL.timelinePreview);
        markGuide("interaction", "Space plays the window");
        return;
      }
      await hoverTour([
        SEL.timelinePreview,
        SEL.timelineLoop,
        SEL.timelineFollow,
        SEL.timelinePosition,
      ])(index);
      if (index === 4) markGuide("success", "the loop is auditioned, not assumed");
    },
  },
  {
    id: "20-transport",
    caption:
      "The rest of the habit: stop holds the playhead, start returns to zero, and speed changes what you hear, never what is measured.",
    focus: "timeline",
    shortcut: ["Shift+Space", "L", "F"],
    extraRects: guideRects(),
    seconds: 5.4,
    frames: 8,
    before: async () => {
      await click(SEL.timelineStop);
      await browser.pause(250);
    },
    act: async (index) => {
      await hoverTour([SEL.timelineStop, SEL.timelineStart, SEL.timelineLoop, SEL.timelineFollow])(
        index,
      );
      if (index === 2) markGuide("success", "playback never changes the analysis");
    },
  },
  {
    id: "21-shortcuts",
    caption:
      "The whole window has a keyboard. The Keyboard Shortcuts window lists every command with its chord, and rebinding takes effect at once.",
    shortcut: ["?"],
    chrome: "mac",
    chromeTitle: "Keyboard Shortcuts",
    seconds: 5.4,
    frames: 8,
    before: openShortcutsWindow,
    act: async (index) => {
      await hoverTour([SEL.shortcutsDialog, '[data-testid^="shortcuts.row."]'])(index);
      if (index === 1) markGuide("success", "every command lists its current chord");
    },
    after: closeShortcutsWindow,
  },
  {
    id: "22-palette",
    caption:
      "Or skip the menus: the command palette runs any command by name, including tools you have not opened yet.",
    focus: "palette.dialog",
    shortcut: ["Cmd/Ctrl+K"],
    extraRects: guideRects({ "palette.dialog": SEL.paletteDialog }),
    seconds: 5.2,
    frames: 7,
    before: async () => {
      await pressChord("Mod+K");
      await waitFor(
        async () => (await count(SEL.paletteDialog)) > 0,
        "the command palette did not open",
      );
      await browser.pause(220);
    },
    act: async (index) => {
      await hoverTour([SEL.paletteInput, '[data-testid^="palette.item."]'])(index);
      if (index === 1) markGuide("interaction", "Cmd/Ctrl+K opens the palette");
      if (index === 3) markGuide("success", "every command is one search away");
    },
    after: async () => {
      await pressChord("Escape");
      await browser.pause(200);
    },
  },
  {
    id: "23-compare",
    caption:
      "Compare one analyzer across two projects. Read the alignment badge before you trust the delta.",
    focus: "compare.spectrum",
    extraRects: {
      "compare.spectrum": compareView("spectrum"),
      "compare.canvas": `${compareView("spectrum")} canvas`,
    },
    seconds: 6,
    frames: 8,
    before: async () => {
      reference = await openProjectWindow();
      await browser.tauri.switchWindow(reference);
      await waitForShell();
      await openProject(REFERENCE_PROJECT);
      await browser.tauri.switchWindow("main");
      await waitForShell();
      await closeAllTabs();
      await compareToolFromMain("spectrum", reference);
      await waitForCompareChart("spectrum");
      await browser.pause(600);
    },
    act: async (index) => {
      await hoverTour([
        `${compareView("spectrum")} canvas`,
        '[data-testid="compare.badge"]',
        '[data-testid="compare.badge"]',
      ])(index);
      if (index === 1) markGuide("success", "the delta says how much to trust it");
    },
  },
  {
    id: "24-export",
    caption:
      "Every analyzer exports its own evidence: JSON with the settings, CSV with a sidecar, or the chart as a PNG — provenance travels with the data.",
    focus: "popover.export",
    extraRects: guideRects(analyzerRects("spectrum")),
    seconds: 5.4,
    frames: 7,
    ...exportPopoverBurst("the export carries its settings", closeAllTabs),
  },
  {
    id: "25-audio-export",
    caption:
      "The audio comes out too. The Export rail writes just the analysis window — the loop you chose — as a file you can use elsewhere.",
    focus: "export",
    seconds: 5,
    frames: 7,
    ...exportRailBurst("the chosen window becomes a file"),
  },
  {
    id: "26-keep",
    caption:
      "Then keep everything: source, window, charts and notes are one .heyl file. Open it later and the work is where you left it.",
    focus: "app",
    shortcut: ["Cmd/Ctrl+S"],
    seconds: 5.6,
    frames: 7,
    act: async (index) => {
      await ensureAnnotationsRail();
      await hoverTour([SEL.projectName, SEL.annotationsRegion, SEL.timeline, SEL.workbench])(index);
      if (index === 1)
        markGuide("success", "one file holds the source, the setup and the evidence");
    },
  },
];

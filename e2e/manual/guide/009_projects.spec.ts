/**
 * Manual video guide — 009, *Keep, undo, and take the data out*.
 *
 * The project name and its unsaved dot, the per-tab data export, and the audio export
 * of the analysis window.
 */
import { activityTab, SEL } from "../../support/selectors.ts";
import {
  click,
  count,
  dismissPopovers,
  openTool,
  waitFor,
  waitForAnalyzer,
} from "../../support/helpers.ts";
import { guideRects } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

const CHAPTER: GuideChapter = {
  id: "009",
  title: "Keep, undo, and take the data out",
  summary:
    "One window, one source, one workspace — and a .heyl file keeps all of it. Exports take the evidence out with its provenance.",
  steps: [
    {
      id: "01-project",
      caption:
        "The Toolbar carries the project's name and a dot while there is unsaved work. Save, Save As, Open and New all live in the File menu.",
      focus: "app",
      menu: {
        menu: "File",
        items: ["New Project", "Open Project…", "Open Recent", "Save", "Save As…", "New Window"],
        selected: "Save",
      },
      shortcut: ["Cmd/Ctrl+S", "Shift+Cmd/Ctrl+S", "Cmd/Ctrl+Z"],
      seconds: 4.6,
    },
    {
      id: "02-data",
      caption:
        "Any analyzer exports its own evidence: JSON with the settings, CSV with a sidecar, the chart as PNG, or all open analyses at once.",
      focus: "popover.export",
      extraRects: guideRects(),
      seconds: 4.8,
      before: async () => {
        await openTool("spectrum");
        await waitForAnalyzer("spectrum");
        await click('[data-testid="analyzer.export.spectrum"]');
        await waitFor(
          async () => (await count(".pop-panel-export")) > 0,
          "the analysis export menu did not open",
        );
      },
      after: dismissPopovers,
    },
    {
      id: "03-audio",
      caption:
        "The Export rail writes the analysis window as audio: format, depth, channels, and whether the filter graph is applied.",
      focus: "export",
      seconds: 4.6,
      cursor: { selector: SEL.exportRun },
      before: async () => {
        await click(activityTab("export"));
        await waitFor(
          async () => (await count(SEL.exportRegion)) > 0,
          "the Export rail did not open",
        );
      },
    },
  ],
};

describe("Manual guide — 009 projects and export", () => {
  it("captures chapter 009", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

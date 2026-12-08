/**
 * Manual video guide — 010, *Change the look, update, read the log*.
 *
 * Appearance is an app setting, not project content; the log window is where a slow
 * run and a failure both become visible.
 */
import { SEL } from "../../support/selectors.ts";
import {
  click,
  count,
  dismissPopovers,
  invokeCore,
  openTool,
  waitFor,
  waitForAnalyzer,
} from "../../support/helpers.ts";
import { setInputValue } from "../../support/timelinePrecision.ts";
import { closeCurrentWindow } from "../../support/windows.ts";
import { waitForShell } from "../../support/app.ts";
import { guideRects, hoverTour, markGuide } from "../../support/guideCapture.ts";
import { openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

const CHAPTER: GuideChapter = {
  id: "010",
  title: "Change the look, update, read the log",
  summary:
    "Appearance styles the shell, the charts and the graph editors. The same corner of the menus opens the manual, the updater and the app log.",
  steps: [
    {
      id: "01-appearance",
      caption:
        "Choose the mode — Auto, Dark or Light — and a separate theme for each. A theme is chrome only: it never changes a measurement.",
      focus: "appearance.mode",
      extraRects: guideRects({ "appearance.mode": '[aria-label="Dark mode"]' }),
      seconds: 5.2,
      frames: 8,
      before: async () => {
        await click(SEL.toolbarView);
        await waitFor(
          async () => (await count(".pop-panel")) > 0,
          "the Appearance popover did not open",
        );
        // The popover prints the absolute themes-folder path, which would leak the
        // recorder's home directory into the published film.
        await browser.execute(() => {
          document
            .querySelectorAll(".params-path")
            .forEach((node) => ((node as HTMLElement).style.display = "none"));
        });
      },
      act: async (index) => {
        await hoverTour([".pop-panel", '[aria-label="Dark mode"]', ".params-heading"])(index);
        if (index === 2) markGuide("success", "a theme is chrome, not a measurement");
      },
      after: dismissPopovers,
    },
    {
      id: "02-help",
      caption:
        "The Help menu opens the bundled manual, checks for updates, installs the command-line tool, and shows the log.",
      focus: "app",
      shortcut: ["F1"],
      menu: {
        menu: "Help",
        items: [
          "Hey Listen Manual",
          "Check for Updates…",
          "Install Command Line Tool…",
          "Show Log…",
          "Open Log Folder",
        ],
        selected: "Show Log…",
      },
      seconds: 5.4,
      frames: 6,
      act: async (index) => {
        await hoverTour([SEL.app, SEL.toolbarView])(index);
        if (index === 1) markGuide("success", "the bundled manual and the log live in Help");
      },
    },
    {
      id: "03-log",
      caption:
        "Every analysis and comparison is written when it starts and finishes. Filter the log to see one run, and follow it while it is still working.",
      chrome: "mac",
      chromeTitle: "Log",
      seconds: 5.2,
      frames: 8,
      before: async () => {
        // Run one analysis so the filtered log has a start/finish pair to show.
        await openTool("spectrum");
        await waitForAnalyzer("spectrum");
        const label = await invokeCore<string>("open_log_window");
        await browser.tauri.switchWindow(label);
        await waitFor(
          async () => (await count(SEL.logWindow)) > 0,
          "the log window never rendered",
        );
        await browser.pause(500);
        // The header prints the absolute log directory; keep the recorder's paths out.
        await browser.execute(() => {
          document
            .querySelectorAll(".log-path")
            .forEach((node) => ((node as HTMLElement).style.display = "none"));
        });
        await setInputValue(SEL.logFilter, "analysis");
        await browser.pause(500);
      },
      act: async (index) => {
        await hoverTour([SEL.logList, SEL.logFilter, SEL.logFollow])(index);
        if (index === 2) markGuide("success", "each run is written when it starts and ends");
      },
      after: async () => {
        await closeCurrentWindow();
        await browser.tauri.switchWindow("main");
        await waitForShell();
      },
    },
  ],
};

describe("Manual guide — 010 appearance and log", () => {
  it("captures chapter 010", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

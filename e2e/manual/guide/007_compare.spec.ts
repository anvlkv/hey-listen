/**
 * Manual video guide — 007, *Compare two projects*.
 *
 * A comparison is the same analyzer on two recordings, each with its own window and
 * filter. The chapter opens a second project, overlays the spectrum, then switches a
 * matrix to Δ.
 */
import { click, closeAllTabs, count, waitFor } from "../../support/helpers.ts";
import { compareToolFromMain, compareView, waitForCompareChart } from "../../support/compare.ts";
import { closeWindowsMatching, openProjectWindow } from "../../support/windows.ts";
import { expectLogErrors } from "../../support/logs.ts";
import { waitForShell } from "../../support/app.ts";
import {
  REFERENCE_PROJECT,
  openExampleProject,
  openProject,
  runChapter,
} from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

let reference = "";

// Closing the live reference after the comparison is captured logs this once.
expectLogErrors(/compare_peer_setup failed: the reference project '.*' is closed/);

const CHAPTER: GuideChapter = {
  id: "007",
  title: "Compare two projects",
  summary:
    "The same analyzer on two recordings, each with its own window, filter and options. The question is whether the difference is trustworthy.",
  steps: [
    {
      id: "01-peer-window",
      caption:
        "The second recording opens in its own project window. It is a peer project, not a track inside this one — its own source, window and tabs.",
      chrome: "mac",
      chromeTitle: "testdrive-melody",
      seconds: 5,
      before: async () => {
        reference = await openProjectWindow();
        await browser.tauri.switchWindow(reference);
        await waitForShell();
        await openProject(REFERENCE_PROJECT);
      },
      after: async () => {
        await browser.tauri.switchWindow("main");
        await waitForShell();
      },
    },
    {
      id: "02-line",
      caption:
        "A line comparison draws A, B and Δ together. The header names both sides, and the badge says whether they are aligned.",
      focus: "compare.spectrum",
      extraRects: {
        compare: compareView("spectrum"),
        "compare.canvas": `${compareView("spectrum")} canvas`,
      },
      seconds: 4.8,
      before: async () => {
        await compareToolFromMain("spectrum", reference);
        await waitForCompareChart("spectrum");
      },
    },
    {
      id: "03-matrix",
      caption:
        "A matrix comparison shows one side at a time, with an A / B / Δ switch — two heatmaps on one canvas would only hide each other.",
      focus: "compare.melSpectrogram",
      extraRects: {
        compare: compareView("melSpectrogram"),
        "compare.canvas": `${compareView("melSpectrogram")} canvas`,
      },
      seconds: 4.6,
      before: async () => {
        await closeAllTabs();
        await compareToolFromMain("melSpectrogram", reference);
        await waitForCompareChart("melSpectrogram");
        await click('[data-testid="compare.matrix.mode.delta"]');
        await waitFor(
          async () => (await count('[data-testid="compare.matrix.legend"]')) === 1,
          "the Δ legend never appeared",
        );
        await browser.pause(500);
      },
    },
    {
      id: "04-badge",
      caption:
        "Trust a delta when the badge says Aligned and the notice strip is quiet. Different grids, filters or barely overlapping windows make it an indicator.",
      focus: "compare.badge",
      extraRects: {
        compare: compareView("melSpectrogram"),
        "compare.badge": '[data-testid="compare.badge"]',
      },
      seconds: 4.8,
    },
  ],
};

describe("Manual guide — 007 compare", () => {
  it("captures chapter 007", async () => {
    await runChapter(CHAPTER, {
      setup: openExampleProject,
      teardown: async () => {
        await closeAllTabs();
        await closeWindowsMatching(/^(compare|project)-\d+$/);
      },
    });
  });
});

/**
 * Manual video guide — 002, *Open, record, or synthesize a source*.
 *
 * Shows the one-source rule, the storage chooser every new file passes through, and a
 * synth graph becoming a source the same way a recording would.
 */
import { SEL } from "../../support/selectors.ts";
import { SUBSYSTEM_FIXTURES } from "../../support/fixtures.ts";
import {
  click,
  count,
  mockReturn,
  openTool,
  prepareFilePicker,
  prepareSynthSource,
  showSources,
  timelineReadoutText,
  waitFor,
} from "../../support/helpers.ts";
import { importGraph } from "../../support/graph.ts";
import { setInputValue } from "../../support/timelinePrecision.ts";
import { settleGraphLayout } from "../../support/manualGraph.ts";
import { guideRects } from "../../support/guideCapture.ts";
import { EXAMPLE_AUDIO, openExampleProject, runChapter } from "../../support/guideSession.ts";
import type { GuideChapter } from "../../support/guideCapture.ts";

const CHAPTER: GuideChapter = {
  id: "002",
  title: "Open, record, or synthesize a source",
  summary:
    "A project has exactly one source, and everything you measure belongs to it. Choose it once, in the Sources rail.",
  steps: [
    {
      id: "01-source",
      caption:
        "The Sources rail says what is loaded: name, format, sample rate, channels, and how a save will store it.",
      focus: "source",
      seconds: 4.4,
      before: async () => {
        await showSources();
      },
    },
    {
      id: "02-storage",
      caption:
        "Every new file passes one question: embedded travels inside the project, linked points at the file, live link also reloads it when the file changes.",
      focus: "storage.dialog",
      extraRects: guideRects({ "storage.dialog": SEL.storageDialog }),
      seconds: 4.8,
      before: async () => {
        await prepareFilePicker();
        await mockReturn("pick_audio_file", EXAMPLE_AUDIO);
        await click(SEL.sourceOpenFile);
        await waitFor(
          async () => (await count(SEL.storageDialog)) > 0,
          "the storage chooser did not open",
        );
      },
      after: async () => {
        await click(SEL.storageDialogCancel);
      },
    },
    {
      id: "03-synth",
      caption:
        "A synth is the other kind of source: build the graph, set a length, and Render. It lands on the Timeline exactly like a recording.",
      focus: "source",
      seconds: 4.6,
      cursor: { selector: SEL.graphRender },
      before: async () => {
        await openTool("synth");
        await waitFor(
          async () => (await count(SEL.graphCanvas)) > 0,
          "the synth graph did not render",
        );
        await importGraph(SUBSYSTEM_FIXTURES.synth);
        await settleGraphLayout();
        await prepareSynthSource();
        await setInputValue(SEL.synthLength, "8");
      },
    },
    {
      id: "04-render",
      caption:
        "Press Render and the recipe becomes audio. From here every analyzer, the filter and the annotations see a normal source.",
      focus: "timeline",
      seconds: 4.4,
      before: async () => {
        await click(SEL.graphRender);
        await browser.waitUntil(async () => (await timelineReadoutText()).includes("0:08"), {
          timeout: 90_000,
          timeoutMsg: "the synth render never landed on the Timeline",
        });
      },
    },
  ],
};

describe("Manual guide — 002 sources", () => {
  it("captures chapter 002", async () => {
    await runChapter(CHAPTER, { setup: openExampleProject });
  });
});

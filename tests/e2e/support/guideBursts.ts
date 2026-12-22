/**
 * Step fragments more than one film replays.
 *
 * A chapter and the tutorial perform the same gestures — select a note, write one, open
 * the export popover, open the audio rail — with different words on the overlay. The
 * gesture is identical, so it lives here once and each spec passes its labels in.
 *
 * A fragment is a partial `GuideStep` (`before` / `act` / `after`), spread into the step
 * that owns the caption, focus and timings.
 */
import { ensureAnnotationsRail } from "./hero.ts";
import { activityTab, SEL } from "./selectors.ts";
import {
  click,
  count,
  dismissPopovers,
  openTool,
  pressChord,
  waitFor,
  waitForAnalyzer,
} from "./helpers.ts";
import { closeWindowPopover } from "./timelinePrecision.ts";
import { hoverTour, markGuide } from "./guideCapture.ts";
import type { GuideStep } from "./guideCapture.ts";

/** The gesture part of a step: everything but the caption, focus and timings. */
type Burst = Pick<GuideStep, "before" | "act" | "after">;

const HEADING = '[data-testid^="annotation.heading."]';
const BODY = '[data-testid^="annotation.bodyInput."]';
const CANCEL = '[data-testid^="annotation.cancel."]';
const EXPORT_BUTTON = '[data-testid="analyzer.export.spectrum"]';

/** Select the first annotation, so it is drawn on the Timeline and every time-based chart. */
export function selectAnnotationBurst(success: string): Burst {
  return {
    before: async () => {
      await ensureAnnotationsRail();
      await click(HEADING);
      await browser.pause(400);
    },
    act: async (index) => {
      await hoverTour([HEADING, SEL.timeline, SEL.annotationsRows])(index);
      if (index === 1) markGuide("success", success);
    },
  };
}

/** Tour the open annotation editor's fields, then leave it without saving. */
function annotationEditorFields(interaction: string, success?: string): Burst {
  return {
    act: async (index) => {
      await hoverTour([BODY, CANCEL])(index);
      if (index === 1) markGuide("interaction", interaction);
      if (success && index === 3) markGuide("success", success);
    },
    after: async () => {
      await click(CANCEL);
    },
  };
}

/** Edit an existing annotation: open its editor, tour the fields, cancel. */
export function editNoteBurst(success: string): Burst {
  return {
    before: async () => {
      await click('[data-testid^="annotation.edit."]');
      await waitFor(async () => (await count(BODY)) > 0, "the annotation editor did not open");
    },
    ...annotationEditorFields("edit the note", success),
  };
}

/** Press `N` to write a note at the playhead, tour the editor, cancel. */
export function writeNoteBurst(interaction: string, success: string): Burst {
  return {
    before: async () => {
      await pressChord("n");
      await waitFor(async () => (await count(BODY)) > 0, "the annotation editor did not open");
    },
    ...annotationEditorFields(interaction, success),
  };
}

/**
 * Open an analyzer's export popover and tour its entries.
 *
 * `prepare` runs first when a film needs a quieter starting point (the tutorial closes its
 * other tabs so the spectrum is the only tab on screen).
 */
export function exportPopoverBurst(success: string, prepare?: () => Promise<void>): Burst {
  return {
    before: async () => {
      await prepare?.();
      await openTool("spectrum");
      await waitForAnalyzer("spectrum");
      await click(EXPORT_BUTTON);
      await waitFor(
        async () => (await count(".pop-panel-export")) > 0,
        "the analysis export menu did not open",
      );
    },
    act: async (index) => {
      await hoverTour([EXPORT_BUTTON, ".pop-panel-export"])(index);
      if (index === 1) markGuide("success", success);
    },
    after: dismissPopovers,
  };
}

/**
 * Open the numeric window fields popover, tour Start / End / Duration (and the edit
 * button and back/forward arrows), then close it. `labels` carries the film's own
 * wording; a chapter with no success ding on this step passes only `interaction`.
 */
export function windowFieldsBurst(labels: { interaction?: string; success?: string }): Burst {
  return {
    before: async () => {
      await click(SEL.timelineWindowEdit);
      await waitFor(
        async () => (await count(".pop-panel")) > 0,
        "the numeric window fields did not open",
      );
      await browser.pause(250);
    },
    act: async (index) => {
      await hoverTour([
        SEL.timelineWindowEdit,
        ".pop-panel",
        SEL.windowStart,
        SEL.windowEnd,
        SEL.windowDuration,
      ])(index);
      if (index === 1 && labels.interaction) markGuide("interaction", labels.interaction);
      if (index === 4 && labels.success) markGuide("success", labels.success);
    },
    after: closeWindowPopover,
  };
}

/** Open the Export rail and tour the audio controls it offers. */
export function exportRailBurst(success: string): Burst {
  return {
    before: async () => {
      await click(activityTab("export"));
      await waitFor(
        async () => (await count(SEL.exportRegion)) > 0,
        "the Export rail did not open",
      );
    },
    act: async (index) => {
      await hoverTour([SEL.exportFormat, SEL.exportDepth, SEL.exportChannels, SEL.exportRun])(
        index,
      );
      if (index === 3) markGuide("success", success);
    },
  };
}

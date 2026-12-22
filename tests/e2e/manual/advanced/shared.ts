/**
 * Shared fragments for the advanced-analysis tutorial's steps: the filter tab's Output
 * selector, the call-band pick, the analysis-graph rects and the named-result opener.
 */
import { SEL } from "../../support/selectors.ts";
import { count, openSelect, pickOption, waitFor } from "../../support/helpers.ts";
import { guideRects } from "../../support/guideCapture.ts";

/** The filter tab's Output selector (a Kobalte trigger, labelled by its aria-label). */
const OUTPUT_SELECT = '[aria-label="Filter output"]';
/** The call band sits on output channel 1 — the selector labels it "Output 2". */
export const CALL_BAND = "Output 2";

/** The rects every analysis-graph step pushes into. */
export const analysisRects = (extra: Record<string, string> = {}) =>
  guideRects({
    "analysis.canvas": SEL.analysisCanvas,
    "analysis.palette": ".graph-palette",
    ...extra,
  });

/** Choose one band in the filter tab's Output selector and let the filter re-apply. */
export async function pickOutput(label: string): Promise<void> {
  await openSelect(OUTPUT_SELECT);
  await pickOption(label);
  await browser.pause(700);
}

/** Open a named result from the Graphs sidebar's Results section. */
export async function openResult(label: string): Promise<void> {
  await browser.execute(
    (sel: string, wanted: string) => {
      const row = Array.from(document.querySelectorAll(sel)).find((element) =>
        (element.textContent ?? "").includes(wanted),
      ) as HTMLElement | undefined;
      if (!row) throw new Error(`no result row matching "${wanted}"`);
      row.click();
    },
    SEL.sidebarAnalysisResult,
    label,
  );
  await waitFor(
    async () => (await count(SEL.analysisResultPanel)) > 0,
    `the "${label}" result did not open`,
  );
}

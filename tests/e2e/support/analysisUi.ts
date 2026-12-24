/**
 * Shared analysis UI drivers (M50.E): the toolbar's shared params popover, the model
 * calibration field, channel picks, and a captured `run_analysis` helper.
 *
 * Labels are read from the English catalogue (the locale root hook pins every spec to
 * English), so the selectors follow shipped copy rather than duplicating it.
 */
import { cardValue, readoutValue } from "./analyzers.ts";
import { newEmptyProject } from "./app.ts";
import type { AnalysisRequestLike } from "./correctness.ts";
import { waitForRunRequest } from "./correctness.ts";
import { click, count, textOf, waitFor } from "./dom.ts";
import { startInvokeCounts } from "./ipc.ts";
import { activeLocale, uiString } from "./locale.ts";
import { openSelect, pickOption, dismissPopovers, closeSelectPopup } from "./popups.ts";
import { analyzerParams, SEL } from "./selectors.ts";
import { setInputValue } from "./timelinePrecision.ts";

async function analyzersString(key: string): Promise<string> {
  return uiString(await activeLocale(), "analyzers", key);
}

/** Open the toolbar's shared Analysis params popover. */
export async function openSharedParams(): Promise<void> {
  await closeSelectPopup();
  if ((await count(".pop-panel")) > 0) await dismissPopovers();
  await click(SEL.toolbarParams);
  await waitFor(
    async () => (await count(".pop-panel")) > 0,
    "the shared params popover did not open",
  );
}

/** Select one shared-params dropdown option by its catalogue label. */
async function setSharedSelect(ariaLabel: string, optionLabel: string): Promise<void> {
  await openSharedParams();
  await openSelect(`[aria-label="${ariaLabel}"]`);
  await pickOption(optionLabel);
  await dismissPopovers();
}

/** Set the shared FFT size through the toolbar popover. */
export async function setSharedFftSize(size: number): Promise<void> {
  await setSharedSelect(await analyzersString("shared.fftSize"), String(size));
}

/** Set the shared hop/overlap option (`p25`, `p50`, `p75`, `p100`). */
export async function setSharedHop(key: "p25" | "p50" | "p75" | "p100"): Promise<void> {
  await setSharedSelect(
    await analyzersString("shared.hop"),
    await analyzersString(`shared.hopOptions.${key}.label`),
  );
}

/** Set the shared window function (`hann`, `hamming`, `blackman`, `rectangular`). */
export async function setSharedWindowFn(
  key: "hann" | "hamming" | "blackman" | "rectangular",
): Promise<void> {
  await setSharedSelect(
    await analyzersString("shared.windowLabel"),
    await analyzersString(`shared.windowFns.${key}.label`),
  );
}

/** Set the shared analysis sample rate (`source`, `r22050`, `r44100`, `r48000`). */
export async function setSharedAnalysisRate(
  key: "source" | "r22050" | "r44100" | "r48000",
): Promise<void> {
  await setSharedSelect(
    await analyzersString("shared.analysisRateLabel"),
    await analyzersString(`shared.rates.${key}.label`),
  );
}

/** Set the shared spectral frequency-range controls (Hz; 0 max = Nyquist). */
export async function setSharedFrequencyRange(min: number, max: number): Promise<void> {
  await openSharedParams();
  await commitNumericInput(
    `[aria-label="${await analyzersString("shared.minFreq")}"]`,
    String(min),
  );
  await commitNumericInput(
    `[aria-label="${await analyzersString("shared.maxFreq")}"]`,
    String(max),
  );
  await dismissPopovers();
}

/** Set a numeric input and commit it with input/change/blur/Enter events. */
export async function commitNumericInput(selector: string, value: string): Promise<void> {
  await setInputValue(selector, value, { change: true, blur: true });
}

/** Set a numbered per-tool param through the analyzer's own params popover. */
export async function setToolNumberParam(
  id: string,
  key: string,
  value: number | string,
): Promise<void> {
  const field = `[data-testid="toolparam.${id}.${key}"] input`;
  if ((await count(".pop-panel")) > 0) await dismissPopovers();
  await click(analyzerParams(id));
  await waitFor(
    async () => (await count(field)) > 0,
    `the params popover for "${id}" did not show "${key}"`,
  );
  await commitNumericInput(field, String(value));
  await dismissPopovers();
}

/** Set a per-tool select param through the analyzer's own params popover. */
export async function setToolSelectParam(
  id: string,
  key: string,
  optionLabel: string,
): Promise<void> {
  const field = `[data-testid="toolparam.${id}.${key}"]`;
  if ((await count(".pop-panel")) > 0) await dismissPopovers();
  await click(analyzerParams(id));
  await waitFor(
    async () => (await count(`${field} .select-trigger`)) > 0,
    `the params popover for "${id}" did not show "${key}"`,
  );
  await openSelect(`${field} .select-trigger`);
  await pickOption(optionLabel);
  await dismissPopovers();
}

/** Set the calibration model option through the toolbar popover's Model params. */
export async function setCalibrationDbSpl(value: number | string): Promise<void> {
  await openSharedParams();
  await commitNumericInput('[data-testid="shared.calibration"] input', String(value));
  await dismissPopovers();
}

/** Reset the shared params used by the correctness specs to the manifest defaults. */
export async function resetSharedParams(): Promise<void> {
  await setSharedFftSize(2048);
  await setSharedHop("p25");
  await setSharedWindowFn("hann");
  await setSharedAnalysisRate("source");
  // The "source" rate is a nullable option; verify it actually took. A build whose
  // select drops a null-valued option leaves the previous rate behind, so fall back to
  // New Project (which resets every shared param, per-tool option and the filter).
  await openSharedParams();
  const rate = (await textOf('[aria-label="Analysis sample rate"]')).trim();
  await dismissPopovers();
  if (!rate.startsWith("Source rate")) {
    await newEmptyProject();
    return;
  }
  await openSharedParams();
  await commitNumericInput(`[aria-label="${await analyzersString("shared.minFreq")}"]`, "0");
  await commitNumericInput(`[aria-label="${await analyzersString("shared.maxFreq")}"]`, "0");
  await dismissPopovers();
  await setCalibrationDbSpl(0);
}

/** Pick the shared analysis channel: `"mix"` or a 0-based lane index. */
export async function pickChannel(pick: number | "mix"): Promise<void> {
  if (pick === "mix") {
    await click(SEL.channelMix);
    await waitFor(
      async () =>
        (await browser.execute(
          (sel: string) => document.querySelector(sel)?.getAttribute("aria-pressed") === "true",
          SEL.channelMix,
        )) === true,
      "the downmix channel did not become active",
    );
    return;
  }
  const selector = `[data-testid="timeline.channel.${pick}"]`;
  await click(selector);
  await waitFor(
    async () =>
      (await browser.execute(
        (sel: string) => (document.querySelector(sel) as HTMLInputElement | null)?.checked === true,
        selector,
      )) === true,
    `the channel ${pick} pick did not become active`,
  );
}

/** Start invoke counting, run an action, and return the `run_analysis` request it sent. */
export async function captureRunRequest(
  tool: string,
  action: () => Promise<void>,
  timeout = 30_000,
): Promise<AnalysisRequestLike> {
  await startInvokeCounts();
  await action();
  return waitForRunRequest(tool, timeout);
}

/** Wait until an analyzer panel has rendered its result (dots/readouts/canvas). */
export async function waitForPanelResult(id: string, timeout = 60_000): Promise<void> {
  const scope = `[data-testid="analyzer.${id}"]`;
  await waitFor(
    async () => {
      if ((await count(scope)) === 0) return false;
      if ((await count(`${scope} [data-testid="analyzer.busy"]`)) > 0) return false;
      const error = await count(`${scope} .analyzer-error`);
      if (error > 0) return true;
      const empty = await count(`${scope} .analyzer-empty`);
      const canvas = await count(`${scope} canvas`);
      const values = await count(`${scope} .readout-value`);
      const cards = await count(`${scope} .readout-card-value`);
      return empty === 0 && (canvas > 0 || values > 0 || cards > 0);
    },
    `analyzer "${id}" never rendered a result`,
    timeout,
  );
}

/** Wait until a labeled readout (chart readout or summary card) shows a value. */
export async function waitForReadout(id: string, label: string, timeout = 30_000): Promise<void> {
  await waitFor(
    async () => ((await readoutValue(id, label)) ?? (await cardValue(id, label))) != null,
    `analyzer "${id}" never showed the "${label}" readout`,
    timeout,
  );
}

/** The currently displayed analyzer error text (empty when none). */
export async function analyzerError(id: string): Promise<string> {
  return (await textOf(`[data-testid="analyzer.${id}"] .analyzer-error`)).trim();
}

/**
 * E3. Conditioning through the UI (M50.E): apply the shared committed gain filter
 * (`tests/reference/filters/gain_half.dot`) through the graph editor, prove the
 * request reaches the core, the level changes by the golden −6.02 dB, and clearing the
 * filter restores the golden baseline.
 */
import { REFERENCE_FILTERS } from "../support/fixtures.ts";
import {
  assertDisplayedMatchesCheck,
  assertGoldenAnalysis,
  checkBySummaryKey,
} from "../support/goldenChecks.ts";
import { goldenAnalysis } from "../support/golden.ts";
import { assertRequestMatchesManifest, directRunAnalysis } from "../support/correctness.ts";
import { captureRunRequest, resetSharedParams, waitForReadout } from "../support/analysisUi.ts";
import {
  applyFilterFixture,
  clearFilterFixture,
  filterSpecHasGain,
  resetFilterToSeed,
} from "../support/filterUi.ts";
import {
  cardValue,
  closeAllTabs,
  closeTool,
  mockReturn,
  openFixture,
  openTool,
  waitForApp,
} from "../support/helpers.ts";

interface LevelsLike {
  peakDb: number;
  rmsDb: number;
  duration: number;
}

const GAIN_ATOL_SUM = 0.04; // the sum of the two golden peakDb checks' 0.02 dB atols

describe("E3. Conditioning (filter graph) through the UI (M50.E)", () => {
  before(async () => {
    await waitForApp();
    await closeAllTabs();
    await mockReturn("confirm", true);
    await resetSharedParams();
    await openFixture("referenceSine440");
    await resetFilterToSeed();
  });

  after(async () => {
    await closeAllTabs();
    await resetFilterToSeed();
    await resetSharedParams();
  });

  it("C1 — gain_half reaches the core, drops the level by the golden delta, and reverts", async () => {
    const baselineCheck = checkBySummaryKey(goldenAnalysis("sine_440", "levels").checks, "peakDb");
    const filteredCheck = checkBySummaryKey(
      goldenAnalysis("sine_440", "levels_gain_half").checks,
      "peakDb",
    );

    const baselineRequest = await captureRunRequest("levels", () => openTool("levels"));
    await waitForReadout("levels", "Peak");
    assertRequestMatchesManifest("sine_440", "levels", baselineRequest);
    const baseline = await directRunAnalysis<LevelsLike>(baselineRequest);
    assertGoldenAnalysis("sine_440", "levels", baseline as unknown as Record<string, unknown>);
    assertDisplayedMatchesCheck(
      baselineCheck,
      (await cardValue("levels", "Peak"))!,
      1,
      "levels Peak (baseline)",
    );
    const baselineCards = {
      peak: await cardValue("levels", "Peak"),
      rms: await cardValue("levels", "RMS"),
    };
    await closeTool("levels");

    const args = await applyFilterFixture(REFERENCE_FILTERS.gainHalf, 3, 2);
    expect(filterSpecHasGain(args, "gain", 0.5)).toBe(true);

    const filteredRequest = await captureRunRequest("levels", () => openTool("levels"));
    await waitForReadout("levels", "Peak");
    assertRequestMatchesManifest("sine_440", "levels_gain_half", filteredRequest);
    const filtered = await directRunAnalysis<LevelsLike>(filteredRequest);
    assertGoldenAnalysis(
      "sine_440",
      "levels_gain_half",
      filtered as unknown as Record<string, unknown>,
    );
    // The golden level change (derived from the two golden checks, not copied here).
    const expectedDelta = (filteredCheck.value as number) - (baselineCheck.value as number);
    expect(
      Math.abs(filtered.result.peakDb - baseline.result.peakDb - expectedDelta),
    ).toBeLessThanOrEqual(GAIN_ATOL_SUM);
    assertDisplayedMatchesCheck(
      filteredCheck,
      (await cardValue("levels", "Peak"))!,
      1,
      "levels Peak (gain_half)",
    );
    await closeTool("levels");

    // Revert the filter: the graph is bypassed, and the baseline value is restored in
    // the UI (the frontend's per-tool cache adopts the baseline result) and in a direct
    // run of the same baseline request.
    await clearFilterFixture();
    await openTool("levels");
    await waitForReadout("levels", "Peak");
    assertDisplayedMatchesCheck(
      baselineCheck,
      (await cardValue("levels", "Peak"))!,
      1,
      "levels Peak (filter reverted)",
    );
    expect(await cardValue("levels", "Peak")).toBe(baselineCards.peak);
    expect(await cardValue("levels", "RMS")).toBe(baselineCards.rms);
    const restored = await directRunAnalysis<LevelsLike>(baselineRequest);
    assertGoldenAnalysis("sine_440", "levels", restored as unknown as Record<string, unknown>);
    expect(Math.abs(restored.result.peakDb - baseline.result.peakDb)).toBeLessThanOrEqual(
      GAIN_ATOL_SUM,
    );
    await closeTool("levels");
  });
});

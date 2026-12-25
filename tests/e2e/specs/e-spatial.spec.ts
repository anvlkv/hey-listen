/**
 * E5. Spatial exception through the UI (M50.E).
 *
 * `spatial` reads the source's left/right pair before the shared channel selector, so
 * the documented channel exemption is checked through the UI (Left/Right picks send
 * `params.channel` yet produce the same mid/side/correlation), a gain filter is checked
 * against the golden `spatial_gain_half` entry, and a mono source must surface the
 * stereo-only error instead of stale or empty data.
 *
 * The Spatial view renders only the correlation track and its Min/Max readouts; the
 * window's midDb/sideDb are compared through the direct `run_analysis` result against
 * the same golden checks (the one sanctioned non-UI path for unrendered fields).
 */
import { REFERENCE_FILTERS } from "../support/fixtures.ts";
import { expectLogErrors } from "../support/logs.ts";
import { assertGoldenAnalysis } from "../support/goldenChecks.ts";
import { assertRequestMatchesManifest, directRunAnalysis } from "../support/correctness.ts";
import {
  analyzerError,
  captureRunRequest,
  pickChannel,
  resetSharedParams,
  waitForPanelResult,
  waitForReadout,
} from "../support/analysisUi.ts";
import {
  applyFilterFixture,
  clearFilterFixture,
  filterSpecHasGain,
  resetFilterToSeed,
} from "../support/filterUi.ts";
import { fmt, expectReadout } from "../support/readoutCheck.ts";
import {
  closeAllTabs,
  closeTool,
  mockReturn,
  openFixture,
  openTool,
  readoutValue,
  waitFor,
  waitForApp,
} from "../support/helpers.ts";

// S3 deliberately runs `spatial` on a mono source to prove the stereo-only error surfaces.
expectLogErrors("run_analysis failed: analysis failed: spatial needs a stereo (2-channel) source");

interface SpatialLike {
  midDb: number;
  sideDb: number;
  minValue: number;
  maxValue: number;
  values: (number | null)[];
  times: number[];
  hopSize: number;
  sampleRate: number;
}

async function assertSpatialReadouts(result: SpatialLike): Promise<void> {
  await waitForReadout("spatial", "Min");
  expectReadout(
    await readoutValue("spatial", "Frames"),
    String(result.values.length),
    "spatial Frames",
  );
  expectReadout(
    await readoutValue("spatial", "Min"),
    result.minValue.toFixed(2),
    "spatial Min (correlation)",
  );
  expectReadout(
    await readoutValue("spatial", "Max"),
    result.maxValue.toFixed(2),
    "spatial Max (correlation)",
  );
  expectReadout(
    await readoutValue("spatial", "Hop"),
    fmt.ms(result.hopSize, result.sampleRate),
    "spatial Hop",
  );
  expectReadout(await readoutValue("spatial", "Rate"), fmt.hz(result.sampleRate), "spatial Rate");
}

describe("E5. Spatial exception through the UI (M50.E)", () => {
  before(async () => {
    await waitForApp();
    await closeAllTabs();
    await mockReturn("confirm", true);
    await resetSharedParams();
    await openFixture("stereoTones");
    await resetFilterToSeed();
    await pickChannel("mix");
  });

  after(async () => {
    await closeAllTabs();
    await resetFilterToSeed();
    await pickChannel("mix").catch(() => undefined);
    await resetSharedParams();
  });

  it("S1 — stereo_tones: channel picks are exempt and send params.channel", async () => {
    await closeAllTabs();
    await openFixture("stereoTones");
    await pickChannel("mix");
    const mixRequest = await captureRunRequest("spatial", () => openTool("spatial"));
    await waitForPanelResult("spatial");
    assertRequestMatchesManifest("stereo_tones", "spatial", mixRequest);
    expect(mixRequest.params.channel).toBeNull();
    const mix = await directRunAnalysis<SpatialLike>(mixRequest);
    assertGoldenAnalysis("stereo_tones", "spatial", mix as unknown as Record<string, unknown>);
    await assertSpatialReadouts(mix.result);
    await closeTool("spatial");

    // Left channel (0): the request carries channel 0, but the documented exemption means
    // the stereo pair is still read before the selector.
    const leftRequest = await captureRunRequest("spatial", async () => {
      await pickChannel(0);
      await openTool("spatial");
    });
    await waitForPanelResult("spatial");
    expect(leftRequest.params.channel).toBe(0);
    assertRequestMatchesManifest("stereo_tones", "spatial_ch0", leftRequest);
    const left = await directRunAnalysis<SpatialLike>(leftRequest);
    assertGoldenAnalysis("stereo_tones", "spatial_ch0", left as unknown as Record<string, unknown>);
    expect(Math.abs(left.result.midDb - mix.result.midDb)).toBeLessThanOrEqual(0.0001);
    expect(Math.abs(left.result.sideDb - mix.result.sideDb)).toBeLessThanOrEqual(0.0001);
    await assertSpatialReadouts(left.result);
    await closeTool("spatial");

    // Right channel (1) likewise; the golden `spatial` checks (identical expectation)
    // are the documented exemption's reference.
    const rightRequest = await captureRunRequest("spatial", async () => {
      await pickChannel(1);
      await openTool("spatial");
    });
    await waitForPanelResult("spatial");
    expect(rightRequest.params.channel).toBe(1);
    const right = await directRunAnalysis<SpatialLike>(rightRequest);
    assertGoldenAnalysis("stereo_tones", "spatial", right as unknown as Record<string, unknown>);
    await assertSpatialReadouts(right.result);
    await closeTool("spatial");
    await pickChannel("mix");
  });

  it("S2 — stereo_unequal with the gain_half filter matches spatial_gain_half", async () => {
    await closeAllTabs();
    await openFixture("stereoUnequal");
    await pickChannel("mix");
    const baselineRequest = await captureRunRequest("spatial", () => openTool("spatial"));
    await waitForPanelResult("spatial");
    assertRequestMatchesManifest("stereo_unequal", "spatial", baselineRequest);
    const baseline = await directRunAnalysis<SpatialLike>(baselineRequest);
    assertGoldenAnalysis(
      "stereo_unequal",
      "spatial",
      baseline as unknown as Record<string, unknown>,
    );
    await assertSpatialReadouts(baseline.result);
    await closeTool("spatial");

    const args = await applyFilterFixture(REFERENCE_FILTERS.gainHalf, 3, 2);
    expect(filterSpecHasGain(args, "gain", 0.5)).toBe(true);
    const filteredRequest = await captureRunRequest("spatial", () => openTool("spatial"));
    await waitForPanelResult("spatial");
    assertRequestMatchesManifest("stereo_unequal", "spatial_gain_half", filteredRequest);
    const filtered = await directRunAnalysis<SpatialLike>(filteredRequest);
    assertGoldenAnalysis(
      "stereo_unequal",
      "spatial_gain_half",
      filtered as unknown as Record<string, unknown>,
    );
    // Mid/side both drop by the golden 6.02 dB filter gain (exact golden checks above).
    expect(filtered.result.midDb - baseline.result.midDb).toBeLessThan(-5.9);
    expect(filtered.result.sideDb - baseline.result.sideDb).toBeLessThan(-5.9);
    await assertSpatialReadouts(filtered.result);
    await closeTool("spatial");
    await clearFilterFixture();
  });

  it("S3 — a mono source surfaces the stereo-only error (no stale readouts)", async () => {
    await closeAllTabs();
    await openFixture("referenceSine440");
    await openTool("spatial");
    await waitForPanelResult("spatial");
    await waitFor(
      async () => (await analyzerError("spatial")).length > 0,
      "the spatial analyzer showed no error on a mono source",
    );
    expect(await analyzerError("spatial")).toMatch(/stereo/i);
    expect(await readoutValue("spatial", "Frames")).toBeNull();
    await closeTool("spatial");
  });
});

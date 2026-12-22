/**
 * E4. Resampling through the UI (M50.E): the shared analysis-rate control must reach
 * `run_analysis` as `params.resampleTo`; target-rate metadata must match the golden
 * `levels_resample_*` entries; the rendered cards must show the engine result; and the
 * Timeline must keep reporting source seconds (not target-rate seconds).
 *
 * F-3 (linear resampler peak/RMS vs `scipy.signal.resample_poly`) is an open reference
 * finding, so the golden peak/RMS checks are not asserted as engine conformance here:
 * the target-rate golden metadata (`frames`, `duration`, `sampleRate`) is asserted, and
 * the rendered Peak/RMS cards are compared with the direct engine result they display.
 */
import {
  assertDisplayedMatchesCheck,
  assertGoldenAnalysis,
  checkBySummaryKey,
  evaluateChecks,
} from "../support/goldenChecks.ts";
import { goldenAnalysis, manifestFixture } from "../support/golden.ts";
import { assertRequestMatchesManifest, directRunAnalysis } from "../support/correctness.ts";
import {
  captureRunRequest,
  resetSharedParams,
  setSharedAnalysisRate,
  waitForPanelResult,
  waitForReadout,
} from "../support/analysisUi.ts";
import { expectReadout, fmt } from "../support/readoutCheck.ts";
import { seekTimelineAtTime } from "../support/timeline.ts";
import {
  TIMELINE_READOUT_PRECISION,
  timelinePosition,
  timelineReadout,
  timelineSourceDuration,
  wholeSourceWindow,
} from "../support/timelineReadout.ts";
import {
  cardValue,
  closeAllTabs,
  closeTool,
  mockReturn,
  openFixture,
  openTool,
  readoutValue,
  waitFor,
  waitForApp,
} from "../support/helpers.ts";

interface LevelsLike {
  peakDb: number;
  rmsDb: number;
  duration: number;
  frames: number;
  sampleRate: number;
}

async function assertLevelsMetadata(
  audit: string,
  envelope: Record<string, unknown>,
): Promise<void> {
  const checks = goldenAnalysis("pulse_interior", audit).checks;
  const metadata = checks.filter(
    (check) =>
      check.path === "result.frames" ||
      check.path === "result.duration" ||
      check.path === "result.sampleRate",
  );
  expect(metadata.length).toBe(3);
  expect(
    evaluateChecks(metadata, envelope, {
      fixture: "pulse_interior",
      tool: "levels",
      sampleRate: manifestFixture("pulse_interior").sampleRate,
    }),
  ).toEqual([]);
}

async function assertTimelineUnchanged(): Promise<void> {
  const duration = await timelineSourceDuration();
  expect(duration).toBe(1);
  const span = (await timelineReadout()).window;
  expect(span).not.toBeNull();
  expect(Math.abs(span![0])).toBeLessThanOrEqual(TIMELINE_READOUT_PRECISION);
  expect(Math.abs(span![1] - 1)).toBeLessThanOrEqual(TIMELINE_READOUT_PRECISION);
}

describe("E4. Resampling through the UI (M50.E)", () => {
  before(async () => {
    await waitForApp();
    await closeAllTabs();
    await mockReturn("confirm", true);
    await resetSharedParams();
  });

  after(async () => {
    await closeAllTabs();
    await resetSharedParams();
  });

  it("R1 — 22.05 kHz levels: request + golden metadata, cards, source-time timeline", async () => {
    await closeAllTabs();
    await openFixture("pulseInterior");
    await wholeSourceWindow();
    const before = await timelineReadout();

    const request = await captureRunRequest("levels", async () => {
      await setSharedAnalysisRate("r22050");
      await openTool("levels");
    });
    await waitForReadout("levels", "Peak");
    expect(request.params.resampleTo).toBe(22050);
    assertRequestMatchesManifest("pulse_interior", "levels_resample_22050", request);

    // The analysis rate is a conditioning choice: the timeline keeps its source
    // duration/window and reports source seconds, not target-rate seconds.
    await assertTimelineUnchanged();
    const after = await timelineReadout();
    expect(after.window![0]).toBe(before.window![0]);
    expect(after.window![1]).toBe(before.window![1]);

    const response = await directRunAnalysis<LevelsLike>(request);
    await assertLevelsMetadata(
      "levels_resample_22050",
      response as unknown as Record<string, unknown>,
    );
    const checks = goldenAnalysis("pulse_interior", "levels_resample_22050").checks;
    expectReadout(
      await cardValue("levels", "Peak"),
      fmt.dbFs(response.result.peakDb),
      "levels Peak @22.05k",
    );
    expectReadout(
      await cardValue("levels", "RMS"),
      fmt.dbFs(response.result.rmsDb),
      "levels RMS @22.05k",
    );
    assertDisplayedMatchesCheck(
      checkBySummaryKey(checks, "duration"),
      (await cardValue("levels", "Duration"))!,
      3,
      "levels Duration @22.05k",
    );

    // Pulse at sample 24000 is 0.5 s in source seconds; target-rate seconds would be
    // 24000 / 22050 ≈ 1.088 s (past the source duration).
    await seekTimelineAtTime(0.5, { duration: 1, lanes: 1 });
    await waitFor(async () => {
      const { position } = await timelinePosition();
      return position != null && Math.abs(position - 0.5) <= TIMELINE_READOUT_PRECISION;
    }, "the timeline position became target-rate seconds after resampling");
    await closeTool("levels");
    await setSharedAnalysisRate("source");
    // Switching back to the source rate must reach run_analysis as `resampleTo: null`
    // (the nullable rate option sits at the top of the list).
    const backRequest = await captureRunRequest("levels", () => openTool("levels"));
    expect(backRequest.params.resampleTo).toBeNull();
    await waitForReadout("levels", "Peak");
    await closeTool("levels");
  });

  it("R2 — 44.1 kHz levels: request + golden metadata and rendered cards", async () => {
    await closeAllTabs();
    await openFixture("pulseInterior");
    await wholeSourceWindow();
    const request = await captureRunRequest("levels", async () => {
      await setSharedAnalysisRate("r44100");
      await openTool("levels");
    });
    await waitForReadout("levels", "Peak");
    expect(request.params.resampleTo).toBe(44100);
    assertRequestMatchesManifest("pulse_interior", "levels_resample_44100", request);
    const response = await directRunAnalysis<LevelsLike>(request);
    await assertLevelsMetadata(
      "levels_resample_44100",
      response as unknown as Record<string, unknown>,
    );
    const checks = goldenAnalysis("pulse_interior", "levels_resample_44100").checks;
    expectReadout(
      await cardValue("levels", "Peak"),
      fmt.dbFs(response.result.peakDb),
      "levels Peak @44.1k",
    );
    assertDisplayedMatchesCheck(
      checkBySummaryKey(checks, "duration"),
      (await cardValue("levels", "Duration"))!,
      3,
      "levels Duration @44.1k",
    );
    await closeTool("levels");
    await setSharedAnalysisRate("source");
  });

  it("R3 — resampled spectrum peak frequency and loudness match manifest/golden invariants", async () => {
    await closeAllTabs();
    await openFixture("referenceSine440");
    await wholeSourceWindow();
    const fixture = manifestFixture("sine_440");
    const toneHz = Number(fixture.parameters!.frequencyHz);

    const spectrumRequest = await captureRunRequest("spectrum", async () => {
      await setSharedAnalysisRate("r22050");
      await openTool("spectrum");
    });
    await waitForPanelResult("spectrum");
    expect(spectrumRequest.params.resampleTo).toBe(22050);
    // There is no target-rate spectrum golden entry; the expected peak frequency comes
    // from the manifest fixture's tone and the target rate's one-bin resolution.
    const fftSize = Number(spectrumRequest.params.fftSize);
    const oneBin = 22050 / fftSize;
    const spectrum = await directRunAnalysis<{
      peakHz: number;
      peakDb: number;
      fftSize: number;
      hopSize: number;
      sampleRate: number;
    }>(spectrumRequest);
    expect(spectrum.result.sampleRate).toBe(22050);
    expect(Math.abs(spectrum.result.peakHz - toneHz)).toBeLessThanOrEqual(oneBin);
    await waitForReadout("spectrum", "Peak");
    expectReadout(
      await readoutValue("spectrum", "Peak"),
      `${fmt.hz(spectrum.result.peakHz)} · ${spectrum.result.peakDb.toFixed(1)} dB`,
      "spectrum Peak @22.05k",
    );
    expectReadout(
      await readoutValue("spectrum", "Rate"),
      `${spectrum.result.sampleRate} Hz`,
      "spectrum Rate @22.05k",
    );
    await closeTool("spectrum");

    // Resampling a steady 440 Hz tone preserves integrated loudness: use the source-rate
    // golden as the invariance expectation (no target-rate loudness golden exists).
    const loudnessRequest = await captureRunRequest("loudnessIntegrated", () =>
      openTool("loudnessIntegrated"),
    );
    await waitForReadout("loudnessIntegrated", "Integrated");
    expect(loudnessRequest.params.resampleTo).toBe(22050);
    const loudness = await directRunAnalysis<{ lufs: number }>(loudnessRequest);
    assertGoldenAnalysis(
      "sine_440",
      "loudnessIntegrated",
      loudness as unknown as Record<string, unknown>,
    );
    assertDisplayedMatchesCheck(
      checkBySummaryKey(goldenAnalysis("sine_440", "loudnessIntegrated").checks, "lufs"),
      (await cardValue("loudnessIntegrated", "Integrated"))!,
      1,
      "loudnessIntegrated Integrated @22.05k",
    );
    await assertTimelineUnchanged();
    await closeTool("loudnessIntegrated");
    await setSharedAnalysisRate("source");
  });
});

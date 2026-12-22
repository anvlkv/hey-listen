/**
 * E. Analyzer correctness spot-checks (E1–E5) plus the M50.E E2E correctness mirror
 * (E6–E9): golden-loaded UI checks, captured requests, chart-axis localisation, fixture
 * parity and negative controls.
 *
 * The `sine440` fixture (a −12 dBFS, 440 Hz tone) gives most legacy checks a known value;
 * `tempo` uses `chirp_noise` because a steady tone has no rhythm. M50.E uses the
 * manifest-defined reference fixtures and the committed golden files as the one source
 * of expected numbers; where a value has no UI readout we read it straight from
 * `run_analysis` via `invokeCore` (the one sanctioned non-UI path), while the fixture is
 * loaded in the UI (the core analyses the project's current source).
 */
import { verifyManifestFixtureParity } from "../support/fixtures.ts";
import { assertChartHoverAtTime } from "../support/chartCursor.ts";
import {
  captureRunRequest,
  waitForPanelResult,
  waitForReadout,
  resetSharedParams,
  setSharedFftSize,
  setSharedFrequencyRange,
  setSharedHop,
  setSharedWindowFn,
} from "../support/analysisUi.ts";
import {
  assertDisplayedMatchesCheck,
  assertGoldenAnalysis,
  checkByPath,
  checkBySummaryKey,
  evaluateChecks,
} from "../support/goldenChecks.ts";
import {
  MANIFEST,
  goldenAnalysis,
  manifestFixture,
  manifestRequest,
  type GoldenCheck,
} from "../support/golden.ts";
import { assertRequestMatchesManifest, directRunAnalysis } from "../support/correctness.ts";
import { expectReadout } from "../support/readoutCheck.ts";
import {
  openFixture,
  openTool,
  cardValue,
  invokeCore,
  readoutValue,
  waitForApp,
  waitForReadouts,
  closeAllTabs,
  closeTool,
  mockReturn,
} from "../support/helpers.ts";

/** The manifest's one shared-params table (also what the reference suite sends). */
const DEFAULT_PARAMS = MANIFEST.sharedParams as Record<string, unknown>;

async function runAnalysis<T>(tool: string, start: number, end: number): Promise<T> {
  const response = await invokeCore<{ result?: T }>(
    "run_analysis",
    {
      request: { tool, start, end, params: DEFAULT_PARAMS, options: {}, shape: "full" },
    },
    { progress: true },
  );
  return response.result as T;
}

/** Median of a numeric array (even counts average the two middle values). */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Poll until the loaded source is ~`expected` seconds long (a source swap is async). */
async function waitForSourceDuration(expected: number, timeout = 30_000): Promise<void> {
  await browser.waitUntil(
    async () => {
      try {
        const wf = await runAnalysis<{ duration: number }>("waveform", 0, expected + 1);
        return Math.abs(wf.duration - expected) < 0.25;
      } catch {
        return false;
      }
    },
    { timeout, timeoutMsg: `the source never became ~${expected}s long` },
  );
}

describe("E. Analyzer correctness spot-checks", () => {
  before(async () => {
    await waitForApp();
    await closeAllTabs();
    await openFixture("sine440");
  });

  it("E1 spectrum peak is at 440 Hz (within one STFT bin)", async () => {
    const res = await runAnalysis<{ peakHz: number; sampleRate: number; fftSize: number }>(
      "spectrum",
      0.1,
      1.9,
    );
    const oneBin = res.sampleRate / res.fftSize; // 48000 / 2048 ≈ 23.4 Hz
    const tolerance = Math.max(10, oneBin);
    expect(Math.abs(res.peakHz - 440)).toBeLessThanOrEqual(tolerance);
  });

  it("E2 pYIN median f0 is within 2% of 440 Hz", async () => {
    const res = await runAnalysis<{ values: (number | null)[] }>("pitchPyin", 0.1, 1.9);
    const voiced = res.values.filter(
      (value): value is number => value != null && Number.isFinite(value),
    );
    expect(voiced.length).toBeGreaterThan(0);
    const f0 = median(voiced);
    expect(Math.abs(f0 - 440) / 440).toBeLessThanOrEqual(0.02);
  });

  it("E3 levels peak is ≈ −12 dBFS", async () => {
    await openTool("levels");
    await waitForReadouts("levels");
    const text = await cardValue("levels", "Peak");
    expect(text).toBeTruthy();
    const db = Number.parseFloat(text as string);
    expect(Number.isFinite(db)).toBe(true);
    expect(Math.abs(db - -12)).toBeLessThanOrEqual(0.5);
  });

  it("E4 integrated loudness matches the tone's expected LUFS (± 2 LU)", async () => {
    await openTool("loudnessIntegrated");
    await waitForReadouts("loudnessIntegrated");
    const text = await cardValue("loudnessIntegrated", "Integrated");
    expect(text).toBeTruthy();
    const lufs = Number.parseFloat(text as string);
    expect(Number.isFinite(lufs)).toBe(true);
    const amp = 10 ** (-12 / 20);
    const expected = -0.691 + 10 * Math.log10((amp * amp) / 2);
    expect(Math.abs(lufs - expected)).toBeLessThanOrEqual(2);
  });

  it("E5 tempo on chirp_noise is finite (and plausible when detected)", async () => {
    // This test runs last in this legacy block: swapping the source replaces the timeline.
    await openFixture("chirpNoise");
    await waitForSourceDuration(3);

    const result = await runAnalysis<{ bpm: number; confidence: number }>("tempo", 0, 3);
    expect(Number.isFinite(result.bpm)).toBe(true);
    if (result.bpm > 0) {
      expect(result.bpm).toBeGreaterThanOrEqual(40);
      expect(result.bpm).toBeLessThanOrEqual(240);
    }
  });
});

describe("E-M50.E. Golden parity, captured requests and negative controls", () => {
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

  it("E6 — manifest-driven fixtures match the committed reference WAVs", async () => {
    const reports = verifyManifestFixtureParity();
    expect(reports.length).toBeGreaterThan(0);
    const problems = reports.flatMap((report) =>
      report.problems.map((problem) => `${report.name}: ${problem}`),
    );
    expect(problems).toEqual([]);
    for (const report of reports) {
      const fixture = manifestFixture(report.name);
      expect(report.sampleRate).toBe(fixture.sampleRate);
      expect(report.channels).toBe(fixture.channels);
      expect(report.frames).toBe(Math.round(fixture.sampleRate * fixture.duration));
      expect(report.maxPcmDiff).toBeLessThanOrEqual(1);
    }
    // Impulse fixtures (the time-grid pulses) are byte-identical to soundfile's output;
    // the formulaic tone fixtures agree within 1 LSB at half-LSB rounding boundaries.
    const impulses = reports.filter((report) => report.impulseIndices != null);
    expect(impulses.length).toBeGreaterThanOrEqual(5);
    for (const report of impulses) {
      expect(report.exactBytes).toBe(true);
    }
  });

  it("E7 — captured levels request matches the manifest and cards match golden", async () => {
    await closeAllTabs();
    await openFixture("pulseAm70");
    const request = await captureRunRequest("levels", () => openTool("levels"));
    await waitForReadouts("levels");
    assertRequestMatchesManifest("pulse_am_70hz", "levels", request);

    const response = await directRunAnalysis<Record<string, unknown>>(request);
    assertGoldenAnalysis("pulse_am_70hz", "levels", response as Record<string, unknown>);

    const checks = goldenAnalysis("pulse_am_70hz", "levels").checks;
    assertDisplayedMatchesCheck(
      checkBySummaryKey(checks, "peakDb"),
      (await cardValue("levels", "Peak"))!,
      1,
      "levels Peak",
    );
    assertDisplayedMatchesCheck(
      checkBySummaryKey(checks, "rmsDb"),
      (await cardValue("levels", "RMS"))!,
      1,
      "levels RMS",
    );
    assertDisplayedMatchesCheck(
      checkBySummaryKey(checks, "duration"),
      (await cardValue("levels", "Duration"))!,
      3,
      "levels Duration",
    );
    await closeTool("levels");
  });

  it("E8 — readout cards and the series chart axis agree with golden/time", async () => {
    await closeAllTabs();
    await openFixture("pulseAm4");
    const loudnessRequest = await captureRunRequest("loudnessIntegrated", () =>
      openTool("loudnessIntegrated"),
    );
    await waitForReadouts("loudnessIntegrated");
    assertRequestMatchesManifest("pulse_am_4hz", "loudnessIntegrated", loudnessRequest);
    const loudnessResponse = await directRunAnalysis(loudnessRequest);
    assertGoldenAnalysis("pulse_am_4hz", "loudnessIntegrated", loudnessResponse);
    const loudChecks = goldenAnalysis("pulse_am_4hz", "loudnessIntegrated").checks;
    assertDisplayedMatchesCheck(
      checkBySummaryKey(loudChecks, "lufs"),
      (await cardValue("loudnessIntegrated", "Integrated"))!,
      1,
      "loudnessIntegrated Integrated",
    );
    await closeTool("loudnessIntegrated");

    // A known impulse at sample k is placed at k / sr on the chart's source-seconds axis.
    await closeAllTabs();
    await openFixture("pulseInterior");
    const request = await captureRunRequest("frameRms", () => openTool("frameRms"));
    await waitForPanelResult("frameRms");
    const response = await directRunAnalysis<{ times: number[]; values: number[] }>(request);
    assertGoldenAnalysis("pulse_interior", "frameRms", response);
    const fixture = manifestFixture("pulse_interior");
    const pulseSample = (fixture.parameters!.samples as number[])[0];
    const pulseSeconds = pulseSample / fixture.sampleRate;
    // Tolerance source: the chart's pixel resolution over the time axis (two pixels)
    // plus the tooltip's 3-decimal formatting.
    await assertChartHoverAtTime("frameRms", pulseSeconds, response.result.times);
    await closeTool("frameRms");
  });

  it("E9 — negative controls fail loudly (broken golden and shifted request)", async () => {
    await closeAllTabs();
    await openFixture("pulseAm70");
    const request = manifestRequest("pulse_am_70hz", "spectrum");
    const response = await directRunAnalysis<Record<string, unknown>>(request);
    const golden = goldenAnalysis("pulse_am_70hz", "spectrum");
    const meta = {
      fixture: "pulse_am_70hz",
      tool: "spectrum",
      sampleRate: manifestFixture("pulse_am_70hz").sampleRate,
    };
    // The intact golden passes first, so the control below is the only cause of failure.
    expect(evaluateChecks(golden.checks, response as Record<string, unknown>, meta)).toEqual([]);

    const broken: GoldenCheck[] = structuredClone(golden.checks);
    const target = checkByPath(broken, "result.peakHz");
    target.value = (target.value as number) + 1;
    const failures = evaluateChecks(broken, response as Record<string, unknown>, meta);
    expect(failures.length).toBeGreaterThan(0);
    expect(
      failures.some(
        (failure) =>
          failure.includes("pulse_am_70hz/spectrum") &&
          failure.includes("result.peakHz") &&
          failure.includes("expected") &&
          failure.includes("got") &&
          failure.includes("tolerance"),
      ),
    ).toBe(true);

    // Shift a frontend param: capture the real UI spectrum request, then alter fftSize to
    // another valid UI choice (1024) so the core accepts it and the shifted golden fails.
    const uiRequest = await captureRunRequest("spectrum", () => openTool("spectrum"));
    await waitForPanelResult("spectrum");
    assertRequestMatchesManifest("pulse_am_70hz", "spectrum", uiRequest);
    const shifted = structuredClone(uiRequest);
    shifted.params.fftSize = 1024;
    expect(() => assertRequestMatchesManifest("pulse_am_70hz", "spectrum", shifted)).toThrow(
      /params\.fftSize/,
    );
    const shiftedResponse = await directRunAnalysis<Record<string, unknown>>(shifted);
    const shiftedFailures = evaluateChecks(
      golden.checks,
      shiftedResponse as Record<string, unknown>,
      meta,
    );
    expect(shiftedFailures.some((failure) => failure.includes("result.fftSize"))).toBe(true);
    await closeTool("spectrum");
  });

  it("E10 — shared params controls reach run_analysis exactly", async () => {
    await closeAllTabs();
    await openFixture("pulseAm70");
    const request = await captureRunRequest("spectrum", async () => {
      await setSharedFftSize(1024);
      await setSharedHop("p50");
      await setSharedWindowFn("hamming");
      await setSharedFrequencyRange(200, 2000);
      await openTool("spectrum");
    });
    await waitForPanelResult("spectrum");
    expect(request.params.fftSize).toBe(1024);
    expect(request.params.hop).toBe(0.5);
    expect(request.params.windowFn).toBe("hamming");
    expect(request.params.freqMinHz).toBe(200);
    expect(request.params.freqMaxHz).toBe(2000);
    // The selected fftSize/hop are what the direct result reports back (fft*hop = 512).
    const response = await directRunAnalysis<{ fftSize: number; hopSize: number }>(request);
    expect(response.result.fftSize).toBe(1024);
    expect(response.result.hopSize).toBe(512);
    await waitForReadout("spectrum", "FFT");
    expectReadout(
      await readoutValue("spectrum", "FFT"),
      `${response.result.fftSize} · hop ${response.result.hopSize}`,
      "spectrum FFT (shared params)",
    );
    await closeTool("spectrum");
    await resetSharedParams();
  });
});

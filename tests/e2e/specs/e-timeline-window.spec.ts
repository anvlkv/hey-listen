/**
 * E2. Timeline consistency + time grid/window through the UI (M50.E).
 *
 * The Timeline is the UI's authority for source seconds: every case asserts the
 * displayed window/position, the captured `run_analysis` request, the direct core
 * result and the rendered chart cursor agree. Tolerance sources are named per
 * assertion: the Timeline's `m:ss.ss` display precision (10 ms), the chart's own
 * pixel/bin resolution, or a golden check's predeclared `atol`/`rtol`.
 */
import { goldenAnalysis, manifestFixture, manifestRequest } from "../support/golden.ts";
import {
  assertDisplayedMatchesCheck,
  assertGoldenAnalysis,
  checkBySummaryKey,
} from "../support/goldenChecks.ts";
import {
  assertRequestMatchesManifest,
  assertRequestWindow,
  directRunAnalysis,
  firstSampleStart,
} from "../support/correctness.ts";
import {
  captureRunRequest,
  resetSharedParams,
  setToolNumberParam,
  waitForPanelResult,
  waitForReadout,
} from "../support/analysisUi.ts";
import { assertChartHoverAtTime } from "../support/chartCursor.ts";
import { expectReadout, fmt } from "../support/readoutCheck.ts";
import { seekTimelineAtTime } from "../support/timeline.ts";
import {
  TIMELINE_READOUT_PRECISION,
  assertTimelineWindowMatchesRequest,
  setWindowThroughFields,
  timelinePosition,
  timelineReadout,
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

interface SeriesLike {
  times: number[];
  values: (number | null)[];
  windowStart?: number;
  frames?: number;
  frameSize?: number;
  hopSize?: number;
  minValue?: number;
  maxValue?: number;
}

interface OnsetsLike {
  onsetTimes: number[];
  onsetStrength: (number | null)[];
  bpm: number;
  confidence: number;
  hopSize: number;
}

interface SpectrogramLike {
  frames: number;
  bins: number;
  fftSize: number;
  hopSize: number;
  maxDb: number;
}

describe("E2. Timeline consistency and time grid/window (M50.E)", () => {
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

  it("T1 — absolute time at a known pulse: timeline position and chart cursor", async () => {
    await closeAllTabs();
    await openFixture("pulseInterior");
    await wholeSourceWindow();
    const fixture = manifestFixture("pulse_interior");
    const pulseSample = (fixture.parameters!.samples as number[])[0];
    const pulseSeconds = pulseSample / fixture.sampleRate;

    const request = await captureRunRequest("frameRms", () => openTool("frameRms"));
    await waitForPanelResult("frameRms");
    assertRequestMatchesManifest("pulse_interior", "frameRms", request);
    const response = await directRunAnalysis<SeriesLike>(request);
    assertGoldenAnalysis("pulse_interior", "frameRms", response);
    // The result's time axis is in absolute source seconds (never window-relative).
    expect(response.result.times[0]).toBeGreaterThan(0);
    expect(response.result.times.at(-1)!).toBeLessThanOrEqual(fixture.duration);

    // Timeline playhead at k / sr; tolerance = the readout's 10 ms display precision.
    await seekTimelineAtTime(pulseSeconds, { duration: fixture.duration, lanes: 1 });
    await waitFor(async () => {
      const { position } = await timelinePosition();
      return position != null && Math.abs(position - pulseSeconds) <= TIMELINE_READOUT_PRECISION;
    }, "the timeline playhead never resolved to the pulse's source time");

    const readout = await timelineReadout();
    expect(Math.abs(readout.window![0])).toBeLessThanOrEqual(TIMELINE_READOUT_PRECISION);
    expect(Math.abs(readout.window![1] - fixture.duration)).toBeLessThanOrEqual(
      TIMELINE_READOUT_PRECISION,
    );

    // Chart cursor: tolerance = the chart's pixel resolution over its time axis
    // (two pixels) plus the tooltip's 3-decimal formatting.
    await assertChartHoverAtTime("frameRms", pulseSeconds, response.result.times);
    await closeTool("frameRms");
  });

  it("T2 — window readout == request == result, and time stays absolute after a window", async () => {
    await closeAllTabs();
    await openFixture("pulseInterior");
    await wholeSourceWindow();
    const fixture = manifestFixture("pulse_interior");
    const pulseSeconds = (fixture.parameters!.samples as number[])[0] / fixture.sampleRate;

    const request = await captureRunRequest("frameRms", async () => {
      await setWindowThroughFields(0.25, 0.75);
      await openTool("frameRms");
    });
    await waitForPanelResult("frameRms");
    await assertTimelineWindowMatchesRequest(request);
    assertRequestWindow(request, 0.25, 0.75, 1e-6);
    assertRequestMatchesManifest("pulse_interior", "frameRms_window", request);
    const response = await directRunAnalysis<SeriesLike>(request);
    assertGoldenAnalysis("pulse_interior", "frameRms_window", response);
    // Result origin follows the independent first-sample rule within display precision.
    expect(
      Math.abs(response.result.windowStart! - firstSampleStart(request.start, fixture.sampleRate)),
    ).toBeLessThanOrEqual(TIMELINE_READOUT_PRECISION);
    expect(response.result.times[0]).toBeGreaterThanOrEqual(request.start);

    // After selecting a non-zero window, both timeline and chart still report absolute
    // source seconds (0.5 s), not window-relative seconds (0.25 s).
    await seekTimelineAtTime(pulseSeconds, { duration: fixture.duration, lanes: 1 });
    await waitFor(async () => {
      const { position } = await timelinePosition();
      return position != null && Math.abs(position - pulseSeconds) <= TIMELINE_READOUT_PRECISION;
    }, "the timeline position became window-relative after a non-zero window");
    await assertChartHoverAtTime("frameRms", pulseSeconds, response.result.times);
    expectReadout(
      await readoutValue("frameRms", "Frames"),
      String(response.result.frames),
      "frameRms Frames",
    );
    await closeTool("frameRms");
  });

  it("T3 — non-aligned numeric window: fields round to ms, request==readout, origin rule", async () => {
    await closeAllTabs();
    await openFixture("pulseInterior");
    await wholeSourceWindow();
    const request = await captureRunRequest("frameRms", async () => {
      await setWindowThroughFields(0.12345, 0.87345);
      await openTool("frameRms");
    });
    await waitForPanelResult("frameRms");
    await assertTimelineWindowMatchesRequest(request);
    // The window fields display two decimals and the blur commit snaps the span to
    // that 10 ms display precision (0.12345 → 0.12, 0.87345 → 0.87). The request
    // equals the Timeline readout (asserted above) and stays within display precision
    // of the requested values — never a wider tolerance hiding a rebase.
    assertRequestWindow(request, 0.12345, 0.87345, TIMELINE_READOUT_PRECISION);
    const response = await directRunAnalysis<SeriesLike>(request);
    const sr = manifestFixture("pulse_interior").sampleRate;
    // Tolerance = the timeline readout's 10 ms display precision (F-2 records the
    // engine's requested-start vs first-sample difference as an open finding).
    expect(
      Math.abs(response.result.windowStart! - firstSampleStart(request.start, sr)),
    ).toBeLessThanOrEqual(TIMELINE_READOUT_PRECISION);
    expect(response.result.times[0]).toBeGreaterThanOrEqual(request.start);
    expect(response.result.times[0]).toBeLessThanOrEqual(request.start + 0.02);
    expectReadout(
      await readoutValue("frameRms", "Frames"),
      String(response.result.frames),
      "frameRms Frames (unaligned window)",
    );
    await closeTool("frameRms");
  });

  it("T4 — the unaligned manifest window follows the independent first-sample rule within 10 ms", async () => {
    await closeAllTabs();
    await openFixture("pulseInterior");
    await wholeSourceWindow();
    const fixture = manifestFixture("pulse_interior");
    const request = manifestRequest("pulse_interior", "frameRms_unaligned");
    const response = await directRunAnalysis<SeriesLike>(request);
    // F-2 is an open reference finding: the engine records the requested start, while
    // the independent rule is ceil(start*sr)/sr. The E2E contract asserts only the
    // Timeline's 10 ms display precision — never a wider tolerance — and leaves the
    // tighter finding to the Python suite.
    const independent = firstSampleStart(request.start, fixture.sampleRate);
    expect(Math.abs(response.result.windowStart! - independent)).toBeLessThanOrEqual(
      TIMELINE_READOUT_PRECISION,
    );
    expect(response.result.times[0]).toBeGreaterThanOrEqual(
      independent - TIMELINE_READOUT_PRECISION,
    );
    expect(response.result.times[0]).toBeLessThanOrEqual(request.start + 0.02);
  });

  it("T5 — spectrogram window: captured request, direct golden, rendered readouts", async () => {
    await closeAllTabs();
    await openFixture("pulseAm70");
    await wholeSourceWindow();
    const request = await captureRunRequest("spectrogram", async () => {
      await setWindowThroughFields(0.5, 1.5);
      await openTool("spectrogram");
    });
    await waitForPanelResult("spectrogram");
    await assertTimelineWindowMatchesRequest(request);
    assertRequestMatchesManifest("pulse_am_70hz", "spectrogram_window", request);
    const response = await directRunAnalysis<SpectrogramLike>(request);
    assertGoldenAnalysis("pulse_am_70hz", "spectrogram_window", response);
    const r = response.result;
    await waitForReadout("spectrogram", "Peak");
    expectReadout(await readoutValue("spectrogram", "Peak"), fmt.db(r.maxDb), "spectrogram Peak");
    expectReadout(
      await readoutValue("spectrogram", "Grid"),
      `${r.frames} × ${r.bins}`,
      "spectrogram Grid",
    );
    expectReadout(
      await readoutValue("spectrogram", "FFT"),
      `${r.fftSize} · hop ${r.hopSize}`,
      "spectrogram FFT",
    );
    expectReadout(await readoutValue("spectrogram", "Time"), "—", "spectrogram Time (no hover)");
    await closeTool("spectrogram");
  });

  it("T6 — onsets on the pulse pair: golden event times and timeline source time", async () => {
    await closeAllTabs();
    await openFixture("pulsePair");
    await wholeSourceWindow();
    const fixture = manifestFixture("pulse_pair_48000");
    const firstPulse = (fixture.parameters!.samples as number[])[0] / fixture.sampleRate;

    const request = await captureRunRequest("onsets", () => openTool("onsets"));
    await waitForPanelResult("onsets");
    assertRequestMatchesManifest("pulse_pair_48000", "onsets", request);
    const response = await directRunAnalysis<OnsetsLike>(request);
    assertGoldenAnalysis("pulse_pair_48000", "onsets", response);
    const r = response.result;
    await waitForReadout("onsets", "Onsets");
    expectReadout(
      await readoutValue("onsets", "Onsets"),
      String(r.onsetTimes.length),
      "onsets count",
    );
    expectReadout(
      await readoutValue("onsets", "Tempo"),
      r.bpm > 0 ? `${r.bpm.toFixed(1)} BPM` : "—",
      "onsets Tempo",
    );
    expectReadout(
      await readoutValue("onsets", "Confidence"),
      fmt.percent(r.confidence),
      "onsets Confidence",
    );
    // Event times are absolute source seconds, inside the source duration.
    for (const time of r.onsetTimes) {
      expect(time).toBeGreaterThan(0);
      expect(time).toBeLessThan(fixture.duration);
    }
    await seekTimelineAtTime(firstPulse, { duration: fixture.duration, lanes: 1 });
    await waitFor(async () => {
      const { position } = await timelinePosition();
      return position != null && Math.abs(position - firstPulse) <= TIMELINE_READOUT_PRECISION;
    }, "the timeline playhead never resolved to the first pulse time");
    await closeTool("onsets");
  });

  it("T7 — levels at window zero vs a non-zero window (golden cards + timeline)", async () => {
    await closeAllTabs();
    await openFixture("pulseAtZero");
    await wholeSourceWindow();
    const wholeRequest = await captureRunRequest("levels", () => openTool("levels"));
    await waitForReadout("levels", "Peak");
    assertRequestMatchesManifest("pulse_at_zero", "levels", wholeRequest);
    assertRequestWindow(wholeRequest, 0, 1, 1e-6);
    const whole = await directRunAnalysis<Record<string, unknown>>(wholeRequest);
    assertGoldenAnalysis("pulse_at_zero", "levels", whole as unknown as Record<string, unknown>);
    const wholeChecks = goldenAnalysis("pulse_at_zero", "levels").checks;
    assertDisplayedMatchesCheck(
      checkBySummaryKey(wholeChecks, "peakDb"),
      (await cardValue("levels", "Peak"))!,
      1,
      "pulse_at_zero levels Peak",
    );
    await closeTool("levels");

    const windowRequest = await captureRunRequest("levels", async () => {
      await setWindowThroughFields(0.25, 0.75);
      await openTool("levels");
    });
    await waitForReadout("levels", "Peak");
    await assertTimelineWindowMatchesRequest(windowRequest);
    assertRequestMatchesManifest("pulse_at_zero", "levels_window_mid", windowRequest);
    const windowed = await directRunAnalysis<Record<string, unknown>>(windowRequest);
    assertGoldenAnalysis(
      "pulse_at_zero",
      "levels_window_mid",
      windowed as unknown as Record<string, unknown>,
    );
    const windowChecks = goldenAnalysis("pulse_at_zero", "levels_window_mid").checks;
    assertDisplayedMatchesCheck(
      checkBySummaryKey(windowChecks, "peakDb"),
      (await cardValue("levels", "Peak"))!,
      1,
      "pulse_at_zero levels_window Peak",
    );
    await closeTool("levels");
  });

  it("T8 — per-tool option plumbing: frameRms hop to 10 ms matches golden", async () => {
    await closeAllTabs();
    await openFixture("pulseInterior");
    await wholeSourceWindow();
    await openTool("frameRms");
    await waitForPanelResult("frameRms");
    try {
      const request = await captureRunRequest("frameRms", async () => {
        await setToolNumberParam("frameRms", "hopMs", 10);
      });
      await waitForPanelResult("frameRms");
      assertRequestMatchesManifest("pulse_interior", "frameRms_hop_ms", request);
      expect(request.options.hopMs).toBe(10);
      expect(request.options.frameMs).toBe(10);
      const response = await directRunAnalysis<SeriesLike>(request);
      assertGoldenAnalysis("pulse_interior", "frameRms_hop_ms", response);
      expectReadout(
        await readoutValue("frameRms", "Frames"),
        String(response.result.frames),
        "frameRms Frames (hopMs 10)",
      );
      expectReadout(
        await readoutValue("frameRms", "Hop"),
        fmt.ms(response.result.hopSize!, 48000),
        "frameRms Hop (hopMs 10)",
      );
    } finally {
      // Restore the default hop so later specs see the registered defaults.
      await setToolNumberParam("frameRms", "hopMs", 5).catch(() => undefined);
      await closeTool("frameRms");
    }
  });
});

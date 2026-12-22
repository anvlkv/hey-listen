/**
 * E6. Perception / calibration through the UI (M50.E).
 *
 * Calibration is set through the toolbar's Model params popover (the shared field that
 * fans out `calibrationDbSpl` to every declaring tool), the captured request's
 * `options.calibrationDbSpl` must match the manifest fixture's value, and the rendered
 * readouts must display the direct engine result (units, percentiles, calibration echo).
 *
 * Open findings F-8 (calibration convention) and F-13 (masking model) mean the golden
 * model values are recorded mismatches, not engine conformance targets: for those cases
 * the E2E asserts the non-finding golden metadata (calibrated, calibrationDbSpl, rate,
 * hop/FFT/frames) and UI-vs-direct parity; the full golden is asserted where the
 * reference suite records no finding (sharpness, roughness, fluctuationStrength, tonality).
 */
import { goldenAnalysis, manifestAnalysis, type GoldenCheck } from "../support/golden.ts";
import { assertGoldenAnalysis, evaluateChecks } from "../support/goldenChecks.ts";
import {
  assertRequestMatchesManifest,
  directRunAnalysis,
  type AnalysisRequestLike,
} from "../support/correctness.ts";
import {
  captureRunRequest,
  resetSharedParams,
  setCalibrationDbSpl,
  waitForPanelResult,
  waitForReadout,
} from "../support/analysisUi.ts";
import {
  expectReadout,
  finiteValues,
  fmt,
  meanOf,
  percentileOf,
  phonOfSone,
} from "../support/readoutCheck.ts";
import { wholeSourceWindow } from "../support/timelineReadout.ts";
import {
  closeAllTabs,
  closeTool,
  mockReturn,
  openFixture,
  openTool,
  readoutValue,
  waitForApp,
} from "../support/helpers.ts";

type FixtureKey = Parameters<typeof openFixture>[0];

interface LoudnessLike {
  calibrated: boolean;
  calibrationDbSpl: number;
  sampleRate: number;
  hopSize: number;
  times: number[];
  loudnessSone: (number | null)[];
  loudnessPhon: (number | null)[];
  model?: string | null;
  standard?: string | null;
  frameRmsDb?: (number | null)[];
  frameSplDb?: (number | null)[];
}

interface CalibratedSeriesLike {
  calibrated: boolean;
  calibrationDbSpl: number;
  sampleRate: number;
  hopSize: number;
  times: number[];
  values: (number | null)[];
  minValue: number;
  maxValue: number;
}

interface MaskingLike {
  calibrated: boolean;
  calibrationDbSpl: number;
  sampleRate: number;
  fftSize: number;
  frames: number;
  smrDb: number[];
  spectrumDb: number[];
  globalMaskDb: number[];
  thresholdQuietDb: number[];
}

async function prepare(
  fixtureKey: FixtureKey,
  fixtureName: string,
  analysisId: string,
): Promise<number> {
  await closeAllTabs();
  await openFixture(fixtureKey);
  await wholeSourceWindow();
  const options = manifestAnalysis(fixtureName, analysisId).options;
  const calibration = Number(options.calibrationDbSpl);
  if (!Number.isFinite(calibration)) {
    throw new Error(`manifest "${fixtureName}/${analysisId}" has no calibrationDbSpl option`);
  }
  await setCalibrationDbSpl(calibration);
  return calibration;
}

function assertCalibrationOption(
  fixtureName: string,
  analysisId: string,
  request: AnalysisRequestLike,
  calibration: number,
): void {
  assertRequestMatchesManifest(fixtureName, analysisId, request);
  expect(request.options.calibrationDbSpl).toBeDefined();
  expect(Math.abs(Number(request.options.calibrationDbSpl) - calibration)).toBeLessThanOrEqual(
    1e-6,
  );
}

/** Golden metadata checks only (calibration echo + grid), never the open-finding model values. */
function assertGoldenMetadata(
  fixtureName: string,
  analysisId: string,
  envelope: Record<string, unknown>,
  sampleRate = 48000,
): void {
  const paths = new Set([
    "result.calibrated",
    "result.calibrationDbSpl",
    "result.sampleRate",
    "result.hopSize",
    "result.frames",
    "result.fftSize",
  ]);
  const metadata = goldenAnalysis(fixtureName, analysisId).checks.filter(
    (check: GoldenCheck) => check.path != null && paths.has(check.path),
  );
  expect(metadata.length).toBeGreaterThan(0);
  expect(
    evaluateChecks(metadata, envelope, {
      fixture: fixtureName,
      tool: goldenAnalysis(fixtureName, analysisId).tool,
      sampleRate,
    }),
  ).toEqual([]);
}

async function assertSeriesReadouts(
  id: string,
  label: "sharpness" | "roughness" | "fluctuationStrength" | "tonality",
  result: CalibratedSeriesLike,
): Promise<void> {
  const format =
    label === "sharpness"
      ? (value: number) => `${value.toFixed(2)} acum`
      : label === "roughness"
        ? (value: number) => `${value.toFixed(2)} asper`
        : label === "fluctuationStrength"
          ? (value: number) => `${value.toFixed(2)} vacil`
          : (value: number) => `${(value * 100).toFixed(0)}%`;
  await waitForReadout(id, "Min");
  expectReadout(await readoutValue(id, "Min"), format(result.minValue), `${id} Min`);
  expectReadout(await readoutValue(id, "Max"), format(result.maxValue), `${id} Max`);
  expectReadout(await readoutValue(id, "Frames"), String(result.values.length), `${id} Frames`);
  expectReadout(await readoutValue(id, "Rate"), fmt.hz(result.sampleRate), `${id} Rate`);
}

describe("E6. Perception / calibration through the UI (M50.E)", () => {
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

  it("P1 — loudness (F-8 metadata + display parity) and sharpness (full golden)", async () => {
    const calibration = await prepare("perceptionCalRms", "perception_cal_rms", "loudness");
    const loudnessRequest = await captureRunRequest("loudness", () => openTool("loudness"));
    await waitForReadout("loudness", "Mean");
    assertCalibrationOption("perception_cal_rms", "loudness", loudnessRequest, calibration);
    const loudness = await directRunAnalysis<LoudnessLike>(loudnessRequest);
    assertGoldenMetadata(
      "perception_cal_rms",
      "loudness",
      loudness as unknown as Record<string, unknown>,
    );
    const l = loudness.result;
    const sones = finiteValues(l.loudnessSone);
    const n5 = percentileOf(sones, 0.95);
    expectReadout(await readoutValue("loudness", "N5"), fmt.sone(n5), "loudness N5");
    expectReadout(
      await readoutValue("loudness", "N50"),
      fmt.sone(percentileOf(sones, 0.5)),
      "loudness N50",
    );
    expectReadout(
      await readoutValue("loudness", "N95"),
      fmt.sone(percentileOf(sones, 0.05)),
      "loudness N95",
    );
    expectReadout(await readoutValue("loudness", "Mean"), fmt.sone(meanOf(sones)), "loudness Mean");
    expectReadout(
      await readoutValue("loudness", "Max"),
      fmt.sone(Math.max(...sones)),
      "loudness Max",
    );
    expectReadout(
      await readoutValue("loudness", "N5 level"),
      fmt.phon(phonOfSone(n5)),
      "loudness N5 level",
    );
    expectReadout(
      await readoutValue("loudness", "Calibration"),
      fmt.dbSpl(Number(l.calibrationDbSpl)),
      "loudness Calibration",
    );
    const expectedModel =
      [l.model, l.standard && `(${l.standard})`].filter(Boolean).join(" ") || "—";
    expectReadout(await readoutValue("loudness", "Model"), expectedModel, "loudness Model");
    expectReadout(
      await readoutValue("loudness", "Frames"),
      String(l.times.length),
      "loudness Frames",
    );
    if (Array.isArray(l.frameRmsDb) && l.frameRmsDb.length === l.times.length) {
      const track = finiteValues(l.frameRmsDb);
      if (track.length > 0) {
        expectReadout(
          await readoutValue("loudness", "RMS"),
          fmt.dbFs(percentileOf(track, 0.5)),
          "loudness RMS",
        );
      }
    }
    if (Array.isArray(l.frameSplDb) && l.frameSplDb.length === l.times.length) {
      const track = finiteValues(l.frameSplDb);
      if (track.length > 0) {
        expectReadout(
          await readoutValue("loudness", "SPL"),
          fmt.dbSpl(percentileOf(track, 0.5)),
          "loudness SPL",
        );
      }
    }
    await closeTool("loudness");

    const sharpnessRequest = await captureRunRequest("sharpness", () => openTool("sharpness"));
    await waitForPanelResult("sharpness");
    assertCalibrationOption("perception_cal_rms", "sharpness", sharpnessRequest, calibration);
    const sharpness = await directRunAnalysis<CalibratedSeriesLike>(sharpnessRequest);
    assertGoldenAnalysis(
      "perception_cal_rms",
      "sharpness",
      sharpness as unknown as Record<string, unknown>,
    );
    await assertSeriesReadouts("sharpness", "sharpness", sharpness.result);
    await closeTool("sharpness");
  });

  it("P2 — roughness and fluctuationStrength: calibration plumbing and full golden", async () => {
    const roughCal = await prepare("perceptionAm70", "perception_am_70hz", "roughness");
    const roughRequest = await captureRunRequest("roughness", () => openTool("roughness"));
    await waitForPanelResult("roughness");
    assertCalibrationOption("perception_am_70hz", "roughness", roughRequest, roughCal);
    const rough = await directRunAnalysis<CalibratedSeriesLike>(roughRequest);
    assertGoldenAnalysis(
      "perception_am_70hz",
      "roughness",
      rough as unknown as Record<string, unknown>,
    );
    await assertSeriesReadouts("roughness", "roughness", rough.result);
    await closeTool("roughness");

    const fluctCal = await prepare("perceptionAm4", "perception_am_4hz", "fluctuationStrength");
    const fluctRequest = await captureRunRequest("fluctuationStrength", () =>
      openTool("fluctuationStrength"),
    );
    await waitForPanelResult("fluctuationStrength");
    assertCalibrationOption("perception_am_4hz", "fluctuationStrength", fluctRequest, fluctCal);
    const fluct = await directRunAnalysis<CalibratedSeriesLike>(fluctRequest);
    assertGoldenAnalysis(
      "perception_am_4hz",
      "fluctuationStrength",
      fluct as unknown as Record<string, unknown>,
    );
    await assertSeriesReadouts("fluctuationStrength", "fluctuationStrength", fluct.result);
    await closeTool("fluctuationStrength");
  });

  it("P3 — tonality (full golden) and masking (F-13 metadata + display parity)", async () => {
    const calibration = await prepare("perceptionTwoTone", "perception_two_tone", "tonality");
    const tonalityRequest = await captureRunRequest("tonality", () => openTool("tonality"));
    await waitForPanelResult("tonality");
    assertCalibrationOption("perception_two_tone", "tonality", tonalityRequest, calibration);
    const tonality = await directRunAnalysis<CalibratedSeriesLike>(tonalityRequest);
    assertGoldenAnalysis(
      "perception_two_tone",
      "tonality",
      tonality as unknown as Record<string, unknown>,
    );
    await assertSeriesReadouts("tonality", "tonality", tonality.result);
    await closeTool("tonality");

    const maskingRequest = await captureRunRequest("masking", () => openTool("masking"));
    await waitForReadout("masking", "SMR");
    assertCalibrationOption("perception_two_tone", "masking", maskingRequest, calibration);
    const masking = await directRunAnalysis<MaskingLike>(maskingRequest);
    assertGoldenMetadata(
      "perception_two_tone",
      "masking",
      masking as unknown as Record<string, unknown>,
    );
    const m = masking.result;
    const smr = m.smrDb.filter((value) => Number.isFinite(value));
    const min = Math.min(...smr);
    const max = Math.max(...smr);
    const masked = smr.filter((value) => value < 0).length;
    expectReadout(
      await readoutValue("masking", "SMR"),
      `${min.toFixed(1)} … ${max.toFixed(1)} dB`,
      "masking SMR",
    );
    expectReadout(
      await readoutValue("masking", "Masked"),
      `${masked} / ${smr.length} bins`,
      "masking Masked",
    );
    expectReadout(
      await readoutValue("masking", "Calibration"),
      fmt.dbSpl(Number(m.calibrationDbSpl)),
      "masking Calibration",
    );
    expectReadout(await readoutValue("masking", "FFT"), String(m.fftSize), "masking FFT");
    expectReadout(await readoutValue("masking", "Frames"), String(m.frames), "masking Frames");
    expectReadout(await readoutValue("masking", "Rate"), `${m.sampleRate} Hz`, "masking Rate");
    await closeTool("masking");
  });
});

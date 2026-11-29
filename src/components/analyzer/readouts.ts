import type { AnalyzerTranslate } from "../../lib/analyzerText";
import { formatHz, type LevelsResult, type LraResult, type LufsResult } from "../../state/analyzer";

/** A small labeled value rendered by the analyzer readout rows. */
export interface ReadoutSpec {
  label: string;
  value: string;
  title?: string;
}

/** Result kinds whose body is just readouts (no chart). */
export type ReadoutResult = LevelsResult | LufsResult | LraResult;

/** Translate a label, or fall back to its English copy when no translator is passed. */
function label(t: AnalyzerTranslate | undefined, key: string, english: string): string {
  return t ? t(key) : english;
}

const seconds = (value: number) => `${value.toFixed(3)} s`;

/**
 * Readouts shown above the (chartless) readout tools. Every chart-backed view
 * (waveform, spectrum, spectrogram, series, matrix, rhythm, noteMetrics, modulation)
 * builds its own readouts. Labels come from the `analyzers` catalogue so they follow the
 * active language; values are data and stay invariant. `t` is optional so a surface that
 * has not adopted the catalogue (the compare readouts, M44.C) keeps its English copy.
 */
export function readoutsFor(result: ReadoutResult, t?: AnalyzerTranslate): ReadoutSpec[] {
  switch (result.tool) {
    case "levels":
      return [
        { label: label(t, "readout.peak", "Peak"), value: `${result.peakDb.toFixed(1)} dBFS` },
        { label: label(t, "readout.rms", "RMS"), value: `${result.rmsDb.toFixed(1)} dBFS` },
        { label: label(t, "readout.peakLin", "Peak (lin)"), value: result.peak.toFixed(3) },
        { label: label(t, "readout.rmsLin", "RMS (lin)"), value: result.rms.toFixed(3) },
        { label: label(t, "readout.duration", "Duration"), value: seconds(result.duration) },
      ];
    case "loudnessIntegrated":
      return [
        {
          label: label(t, "readout.integrated", "Integrated"),
          value: `${result.lufs.toFixed(1)} LUFS`,
        },
      ];
    case "loudnessRange":
      return [
        {
          label: label(t, "readout.loudnessRange", "Loudness range"),
          value: `${result.lra.toFixed(1)} LU`,
        },
      ];
    default:
      return [];
  }
}

/** Readouts for a plain `SeriesResult` (many scalar-over-time spectral tools). */
export function seriesReadouts(
  result: {
    /** Frame count; derived from `values` when a result (such as `spatial`) omits it. */
    frames?: number;
    values?: (number | null)[];
    hopSize: number;
    sampleRate: number;
    minValue: number;
    maxValue: number;
    /** The RMS frame length, for tools that measure per frame (`frameRms`). */
    frameSize?: number | null;
  },
  formatY: (value: number) => string,
  t?: AnalyzerTranslate,
): ReadoutSpec[] {
  const frames = result.frames ?? result.values?.length ?? 0;
  const rate = result.sampleRate;
  /** A sample count as its real time in the source, so the frame grid is legible. */
  const asMs = (samples: number) =>
    rate > 0 ? `${((samples / rate) * 1000).toFixed(1)} ms` : `${samples} samples`;
  const samplesTitle = (samples: number) => `${samples} samples at ${formatHz(rate)}`;
  const specs: ReadoutSpec[] = [
    { label: label(t, "readout.frames", "Frames"), value: `${frames}` },
    {
      label: label(t, "readout.hop", "Hop"),
      value: asMs(result.hopSize),
      title: samplesTitle(result.hopSize),
    },
    { label: label(t, "readout.rate", "Rate"), value: formatHz(rate) },
  ];
  if (result.frameSize != null) {
    specs.push({
      label: label(t, "readout.frame", "Frame"),
      value: asMs(result.frameSize),
      title: `${samplesTitle(result.frameSize)} — the measurement window a frame value summarises`,
    });
  }
  if (frames > 0) {
    specs.push({ label: label(t, "readout.min", "Min"), value: formatY(result.minValue) });
    specs.push({ label: label(t, "readout.max", "Max"), value: formatY(result.maxValue) });
  }
  return specs;
}

/** Fraction of a series' frames that carry a value (e.g. voiced pitch frames). */
export function coverage(values: (number | null)[]): number {
  if (values.length === 0) return 0;
  const filled = values.reduce<number>((count, value) => count + (value == null ? 0 : 1), 0);
  return filled / values.length;
}

import type { MatrixResult } from "../../bindings/MatrixResult";
import type { ModulationResult } from "../../bindings/ModulationResult";
import type { NoteMetricsResult } from "../../bindings/NoteMetricsResult";
import type { RhythmResult } from "../../bindings/RhythmResult";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";

/**
 * Shape guards for visualizer sink values (M48.E-d2b).
 *
 * A visualizer receives whatever the upstream node shaped for it: `includeData` gives
 * full arrays (the existing charts can draw them), the default compact shape gives
 * stats objects (`{ length, min, max, … }`). These helpers extract the plottable view
 * when the arrays are present and return `null` otherwise, so the renderer falls back
 * to a readout instead of failing.
 */

type Rec = { [key: string]: JsonValue };

function asRecord(value: JsonValue | undefined | null): Rec | null {
  return value != null && typeof value === "object" && !Array.isArray(value) ? value : null;
}

function finiteOrNull(value: JsonValue | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function numberArray(value: JsonValue | undefined): number[] | null {
  if (!Array.isArray(value)) return null;
  const out: number[] = [];
  for (const item of value) {
    if (typeof item !== "number" || !Number.isFinite(item)) return null;
    out.push(item);
  }
  return out;
}

function nullableNumberArray(value: JsonValue | undefined): (number | null)[] | null {
  if (!Array.isArray(value)) return null;
  const out: (number | null)[] = [];
  for (const item of value) {
    if (item === null) out.push(null);
    else if (typeof item === "number" && Number.isFinite(item)) out.push(item);
    else return null;
  }
  return out;
}

interface SeriesPlotData {
  times: number[];
  values: (number | null)[];
}

/** A `series` value's time track, when it carries full arrays. */
export function seriesPlot(value: JsonValue): SeriesPlotData | null {
  const rec = asRecord(value);
  if (!rec) return null;
  const times = numberArray(rec.times);
  const values = nullableNumberArray(rec.values);
  if (!times || !values || times.length < 2 || times.length !== values.length) return null;
  return { times, values };
}

interface SpectrumPlotData {
  freqs: number[];
  magDb: number[];
}

/** A `spectrum` value's bin arrays, when it carries full arrays. */
export function spectrumPlot(value: JsonValue): SpectrumPlotData | null {
  const rec = asRecord(value);
  if (!rec) return null;
  const freqs = numberArray(rec.freqs);
  const magDb = numberArray(rec.magDb);
  if (!freqs || !magDb || freqs.length < 2 || freqs.length !== magDb.length) return null;
  return { freqs, magDb };
}

interface WaveformPlotData {
  times: number[];
  max: (number | null)[];
  min: (number | null)[];
}

/** A `waveform` value's time-domain envelope, when it carries full arrays. */
export function waveformPlot(value: JsonValue): WaveformPlotData | null {
  const rec = asRecord(value);
  if (!rec) return null;
  const max = nullableNumberArray(rec.max);
  const min = nullableNumberArray(rec.min);
  if (!max || !min || max.length < 2 || max.length !== min.length) return null;
  const count = max.length;
  const duration = finiteOrNull(rec.duration) ?? count;
  const windowStart = finiteOrNull(rec.windowStart) ?? 0;
  const step = count > 0 ? duration / count : 0;
  const times = Array.from({ length: count }, (_, index) => windowStart + index * step);
  return { times, max, min };
}

/** An `events` value as a full `RhythmResult`, when it carries the event arrays. */
export function rhythmResult(value: JsonValue): RhythmResult | null {
  const rec = asRecord(value);
  if (!rec) return null;
  const times = numberArray(rec.times);
  const onsetStrength = numberArray(rec.onsetStrength);
  const onsetTimes = numberArray(rec.onsetTimes);
  const beatTimes = numberArray(rec.beatTimes);
  const downbeatTimes = numberArray(rec.downbeatTimes);
  if (!times || !onsetStrength || times.length < 2 || times.length !== onsetStrength.length) {
    return null;
  }
  if (!onsetTimes || !beatTimes || !downbeatTimes) return null;
  return {
    bpm: finiteOrNull(rec.bpm) ?? 0,
    confidence: finiteOrNull(rec.confidence) ?? 0,
    hopSize: finiteOrNull(rec.hopSize) ?? 0,
    times,
    windowStart: finiteOrNull(rec.windowStart) ?? 0,
    onsetStrength,
    onsetTimes,
    beatTimes,
    downbeatTimes,
  };
}

/** An `events` value's onset-strength track, when it carries full arrays. */
export function rhythmPlot(value: JsonValue): SeriesPlotData | null {
  const rec = asRecord(value);
  if (!rec) return null;
  const times = numberArray(rec.times);
  const values = numberArray(rec.onsetStrength);
  if (!times || !values || times.length < 2 || times.length !== values.length) return null;
  return { times, values };
}

function uniformTimes(start: number, duration: number, frames: number): number[] {
  const step = frames > 0 ? duration / frames : 0;
  return Array.from({ length: frames }, (_, index) => start + index * step);
}

function minMax(values: number[]): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return { min: Number.isFinite(min) ? min : 0, max: Number.isFinite(max) ? max : 0 };
}

function matrixFrom(rec: Rec, frames: number, bins: number, values: number[]): MatrixResult | null {
  const windowStart = finiteOrNull(rec.windowStart) ?? 0;
  const duration = finiteOrNull(rec.duration) ?? frames;
  const bandsRaw = numberArray(rec.bands);
  const bands =
    bandsRaw && bandsRaw.length === bins ? bandsRaw : Array.from({ length: bins }, (_, i) => i);
  const timesRaw = numberArray(rec.times);
  const times =
    timesRaw && timesRaw.length === frames ? timesRaw : uniformTimes(windowStart, duration, frames);
  const bounds = minMax(values);
  const minValue = finiteOrNull(rec.minValue) ?? bounds.min;
  const maxValue = finiteOrNull(rec.maxValue) ?? bounds.max;
  const bandEdgesRaw = numberArray(rec.bandEdges);
  const bandLabelsRaw = rec.bandLabels;
  const bandLabels = Array.isArray(bandLabelsRaw)
    ? bandLabelsRaw.filter((item): item is string => typeof item === "string")
    : undefined;
  return {
    sampleRate: finiteOrNull(rec.sampleRate) ?? 0,
    hopSize: finiteOrNull(rec.hopSize) ?? 0,
    frames,
    bins,
    duration,
    times,
    windowStart,
    bands,
    values,
    minValue,
    maxValue,
    bandEdges: bandEdgesRaw && bandEdgesRaw.length >= bins + 1 ? bandEdgesRaw : null,
    unit: typeof rec.unit === "string" ? rec.unit : null,
    calibrated: rec.calibrated === true,
    calibrationDbSpl: finiteOrNull(rec.calibrationDbSpl) ?? 0,
    model: typeof rec.model === "string" ? rec.model : undefined,
    normalized: typeof rec.normalized === "boolean" ? rec.normalized : undefined,
    bandLabels: bandLabels && bandLabels.length === bins ? bandLabels : undefined,
  };
}

/** A `matrix` value as a full `MatrixResult`, when it carries full data. */
export function matrixResult(value: JsonValue): MatrixResult | null {
  const rec = asRecord(value);
  if (!rec) return null;
  const frames = finiteOrNull(rec.frames);
  const bins = finiteOrNull(rec.bins);
  const values = numberArray(rec.values);
  if (frames == null || bins == null || !values) return null;
  if (frames <= 0 || bins <= 0 || values.length !== frames * bins) return null;
  return matrixFrom(rec, frames, bins, values);
}

/** A `spectrogram` value reshaped into a full `MatrixResult` for the heatmap view. */
export function spectrogramMatrix(value: JsonValue): MatrixResult | null {
  const rec = asRecord(value);
  if (!rec) return null;
  const frames = finiteOrNull(rec.frames);
  const bins = finiteOrNull(rec.bins);
  const magDb = numberArray(rec.magDb);
  if (frames == null || bins == null || !magDb) return null;
  if (frames <= 0 || bins <= 0 || magDb.length !== frames * bins) return null;
  const freqs = numberArray(rec.freqs);
  const bounds = minMax(magDb);
  return matrixFrom(
    {
      ...rec,
      bands:
        freqs && freqs.length === bins
          ? freqs
          : (Array.from({ length: bins }, (_, i) => i) as JsonValue),
      values: magDb as JsonValue,
      minValue: finiteOrNull(rec.minDb) ?? bounds.min,
      maxValue: finiteOrNull(rec.maxDb) ?? bounds.max,
      unit: "dBFS",
      calibrated: false,
      calibrationDbSpl: 0,
      model: "spectrogram",
    },
    frames,
    bins,
    magDb,
  );
}

/** A `notes` value as a full `NoteMetricsResult`, when it carries the note records. */
export function noteMetricsResult(value: JsonValue): NoteMetricsResult | null {
  const rec = asRecord(value);
  if (!rec) return null;
  if (
    !Array.isArray(rec.notes) ||
    !Array.isArray(rec.gaps) ||
    !Array.isArray(rec.envelopePositions)
  ) {
    return null;
  }
  const notes = rec.notes as JsonValue[];
  const gaps = rec.gaps as JsonValue[];
  const syllables = Array.isArray(rec.syllables) ? rec.syllables : undefined;
  return {
    windowStart: finiteOrNull(rec.windowStart) ?? 0,
    noteCount: finiteOrNull(rec.noteCount) ?? notes.length,
    gapCount: finiteOrNull(rec.gapCount) ?? gaps.length,
    totalGapSecs: finiteOrNull(rec.totalGapSecs) ?? 0,
    longestGapSecs: finiteOrNull(rec.longestGapSecs) ?? 0,
    medianNoteSecs: finiteOrNull(rec.medianNoteSecs) ?? 0,
    medianGapSecs: finiteOrNull(rec.medianGapSecs) ?? 0,
    thresholdDb: finiteOrNull(rec.thresholdDb) ?? 0,
    envelopePositions: rec.envelopePositions as unknown as NoteMetricsResult["envelopePositions"],
    referenceNoteIndex: typeof rec.referenceNoteIndex === "number" ? rec.referenceNoteIndex : null,
    notes: notes as unknown as NoteMetricsResult["notes"],
    gaps: gaps as unknown as NoteMetricsResult["gaps"],
    syllables: syllables as unknown as NoteMetricsResult["syllables"],
  };
}

/** A `modulation` value as a full `ModulationResult`, when it carries the spectra. */
export function modulationResult(value: JsonValue): ModulationResult | null {
  const rec = asRecord(value);
  if (!rec) return null;
  const modFreqs = numberArray(rec.modFreqs);
  const amDb = numberArray(rec.amDb);
  const fmDb = numberArray(rec.fmDb);
  if (!modFreqs || !amDb || !fmDb || modFreqs.length < 2) return null;
  const listOf = (key: string): JsonValue[] => (Array.isArray(rec[key]) ? rec[key] : []);
  return {
    windowStart: finiteOrNull(rec.windowStart) ?? 0,
    effectiveModMinHz: finiteOrNull(rec.effectiveModMinHz) ?? modFreqs[0],
    effectiveModMaxHz: finiteOrNull(rec.effectiveModMaxHz) ?? modFreqs[modFreqs.length - 1],
    modFreqs,
    amDb,
    fmDb,
    amPeaks: listOf("amPeaks") as unknown as ModulationResult["amPeaks"],
    fmPeaks: listOf("fmPeaks") as unknown as ModulationResult["fmPeaks"],
    amDepth: finiteOrNull(rec.amDepth),
    amPeakToTroughDb: finiteOrNull(rec.amPeakToTroughDb),
    fmRunStartSecs: finiteOrNull(rec.fmRunStartSecs),
    fmRunEndSecs: finiteOrNull(rec.fmRunEndSecs),
    fmRateHz: finiteOrNull(rec.fmRateHz),
    fmPeakToPeakCents: finiteOrNull(rec.fmPeakToPeakCents),
    fmStdCents: finiteOrNull(rec.fmStdCents),
    fmReliable: rec.fmReliable === true,
    voicedFraction: finiteOrNull(rec.voicedFraction) ?? 0,
    notes: listOf("notes") as unknown as ModulationResult["notes"],
  };
}

function formatScalar(value: JsonValue): string {
  if (value === null) return "—";
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : value.toFixed(4).replace(/\.?0+$/, "");
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return `[${value.length}]`;
  return `{ ${Object.keys(value).slice(0, 4).join(", ")} }`;
}

function formatJsonValue(value: JsonValue): string {
  if (Array.isArray(value)) return `[${value.length}]`;
  if (value !== null && typeof value === "object") {
    const rec = value;
    const length = finiteOrNull(rec.length);
    const min = finiteOrNull(rec.min);
    const max = finiteOrNull(rec.max);
    if (length != null && min != null && max != null) {
      return `${length} · ${formatScalar(min)} – ${formatScalar(max)}`;
    }
    const preview = Array.isArray(rec.preview)
      ? ` · ${rec.preview.length}/${formatScalar(rec.length ?? 0)}`
      : "";
    return `{ ${Object.keys(rec).slice(0, 4).join(", ")}${Object.keys(rec).length > 4 ? ", …" : ""} }${preview}`;
  }
  return formatScalar(value);
}

/** Flatten any visualizer value into labelled readout rows (the scalar/fallback view). */
export function readoutRows(value: JsonValue): { label: string; value: string }[] {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    const entries = Object.entries(value);
    if (entries.length === 0) return [{ label: "value", value: "—" }];
    return entries.slice(0, 60).map(([key, item]) => ({
      label: key,
      value: formatJsonValue(item),
    }));
  }
  if (Array.isArray(value)) return [{ label: "items", value: `${value.length}` }];
  return [{ label: "value", value: formatScalar(value) }];
}

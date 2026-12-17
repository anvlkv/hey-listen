import type { GapMetric } from "../../bindings/GapMetric";
import type { NoteMetric } from "../../bindings/NoteMetric";
import type { NoteMetricsResult } from "../../bindings/NoteMetricsResult";
import type { SyllableMetric } from "../../bindings/SyllableMetric";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import { asRecord, finiteOrNull as finite, numberArray, type Rec } from "./jsonValue";

/**
 * Normalize a `notes`-family visualizer value into a `NoteMetricsResult`.
 *
 * The core accepts either the full `NoteMetricsResult` map or a bare array of note
 * records for `Family::Notes` (the `noteMetrics` node's `notes` port, or a Rhai output).
 * The note-segments view needs the result map, so an array — or a map that only carries
 * a `notes` array — is adapted here with derived gaps, loudness deltas and summary
 * statistics, rather than showing "no plottable data".
 */

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function startOf(raw: Rec): number | null {
  return finite(raw.startSecs);
}

function endOf(raw: Rec): number | null {
  const start = finite(raw.startSecs);
  const duration = finite(raw.durationSecs);
  return finite(raw.endSecs) ?? (start != null && duration != null ? start + duration : null);
}

function normalizeNote(
  raw: Rec,
  previousEnd: number | null,
  nextStart: number | null,
  loudestRms: number,
  loudestPeak: number,
): NoteMetric | null {
  const start = startOf(raw);
  const end = endOf(raw);
  if (start == null || end == null) return null;
  const rmsDb = finite(raw.rmsDb) ?? 0;
  const peakDb = finite(raw.peakDb) ?? 0;
  return {
    startSecs: start,
    endSecs: end,
    durationSecs: finite(raw.durationSecs) ?? Math.max(0, end - start),
    gapBeforeSecs:
      finite(raw.gapBeforeSecs) ?? (previousEnd == null ? start : Math.max(0, start - previousEnd)),
    gapAfterSecs:
      finite(raw.gapAfterSecs) ?? (nextStart == null ? 0 : Math.max(0, nextStart - end)),
    rmsDb,
    peakDb,
    rmsDbRelLoudest: finite(raw.rmsDbRelLoudest) ?? rmsDb - loudestRms,
    peakDbRelLoudest: finite(raw.peakDbRelLoudest) ?? peakDb - loudestPeak,
    envelopeDb: numberArray(raw.envelopeDb) ?? [],
    voicedFraction: finite(raw.voicedFraction),
    f0MedianHz: finite(raw.f0MedianHz),
    jitterProxyCents: finite(raw.jitterProxyCents),
    shimmerProxyDb: finite(raw.shimmerProxyDb),
    hnrProxy: finite(raw.hnrProxy),
  };
}

function betweenGaps(notes: NoteMetric[]): GapMetric[] {
  const gaps: GapMetric[] = [];
  for (let index = 0; index + 1 < notes.length; index++) {
    const current = notes[index];
    const next = notes[index + 1];
    if (next.startSecs > current.endSecs) {
      gaps.push({
        startSecs: current.endSecs,
        endSecs: next.startSecs,
        durationSecs: next.startSecs - current.endSecs,
      });
    }
  }
  return gaps;
}

function normalizeGaps(notes: NoteMetric[], raw: JsonValue | undefined): GapMetric[] {
  if (!Array.isArray(raw)) return betweenGaps(notes);
  const gaps: GapMetric[] = [];
  for (const item of raw) {
    const rec = asRecord(item);
    if (!rec) continue;
    const start = finite(rec.startSecs);
    const end = finite(rec.endSecs);
    const duration =
      finite(rec.durationSecs) ?? (start != null && end != null ? end - start : null);
    if (start == null || end == null || duration == null) continue;
    gaps.push({ startSecs: start, endSecs: end, durationSecs: duration });
  }
  return gaps;
}

function noteMetricsFrom(records: JsonValue[], rec: Rec | null): NoteMetricsResult | null {
  const rawNotes: Rec[] = [];
  for (const item of records) {
    const note = asRecord(item);
    if (!note) return null;
    rawNotes.push(note);
  }
  let loudestRms = -Infinity;
  let loudestPeak = -Infinity;
  for (const raw of rawNotes) {
    const rms = finite(raw.rmsDb);
    const peak = finite(raw.peakDb);
    if (rms != null) loudestRms = Math.max(loudestRms, rms);
    if (peak != null) loudestPeak = Math.max(loudestPeak, peak);
  }
  if (!Number.isFinite(loudestRms)) loudestRms = 0;
  if (!Number.isFinite(loudestPeak)) loudestPeak = 0;

  const notes: NoteMetric[] = [];
  for (let index = 0; index < rawNotes.length; index++) {
    const raw = rawNotes[index];
    const previousEnd = index > 0 ? notes[index - 1].endSecs : null;
    const nextRaw = rawNotes[index + 1];
    const nextStart = nextRaw ? startOf(nextRaw) : null;
    const note = normalizeNote(raw, previousEnd, nextStart, loudestRms, loudestPeak);
    if (!note) return null;
    notes.push(note);
  }

  const gaps = normalizeGaps(notes, rec?.gaps);
  const durations = notes.map((note) => note.durationSecs);
  const gapDurations = gaps.map((gap) => gap.durationSecs);
  const loudestIndex =
    notes.length > 0
      ? notes.reduce((best, note, index) => (note.rmsDb > notes[best].rmsDb ? index : best), 0)
      : null;
  const storedReference = rec ? finite(rec.referenceNoteIndex) : null;
  const syllables =
    rec && Array.isArray(rec.syllables)
      ? (rec.syllables as unknown as SyllableMetric[])
      : undefined;
  return {
    windowStart:
      finite(rec?.windowStart) ??
      (notes.length > 0 ? Math.max(0, notes[0].startSecs - notes[0].gapBeforeSecs) : 0),
    noteCount: (rec && finite(rec.noteCount)) ?? notes.length,
    gapCount: (rec && finite(rec.gapCount)) ?? gaps.length,
    totalGapSecs: (rec && finite(rec.totalGapSecs)) ?? gapDurations.reduce((sum, d) => sum + d, 0),
    longestGapSecs: (rec && finite(rec.longestGapSecs)) ?? Math.max(0, ...gapDurations),
    medianNoteSecs: (rec && finite(rec.medianNoteSecs)) ?? median(durations),
    medianGapSecs: (rec && finite(rec.medianGapSecs)) ?? median(gapDurations),
    thresholdDb: (rec && finite(rec.thresholdDb)) ?? 0,
    envelopePositions: (rec && numberArray(rec.envelopePositions)) ?? [],
    referenceNoteIndex: storedReference != null ? storedReference : loudestIndex,
    notes,
    gaps,
    syllables,
  };
}

/** A `notes` value as a full `NoteMetricsResult`: a result map or an array of note records. */
export function noteMetricsResult(value: JsonValue): NoteMetricsResult | null {
  if (Array.isArray(value)) return noteMetricsFrom(value, null);
  const rec = asRecord(value);
  if (!rec || !Array.isArray(rec.notes)) return null;
  return noteMetricsFrom(rec.notes, rec);
}

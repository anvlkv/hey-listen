import { describe, expect, it } from "vitest";

import type { JsonValue } from "../bindings/serde_json/JsonValue";
import { noteMetricsResult } from "../lib/analysisGraph/noteMetricsValue";

/**
 * A `notes`-family visualizer value may be a full `NoteMetricsResult` map, a bare array
 * of note records (the `noteMetrics` `notes` port, or a Rhai output), or a partial map —
 * all must render the note-segments view instead of "no plottable data".
 */
describe("noteMetricsResult", () => {
  const records: { [key: string]: JsonValue }[] = [
    { startSecs: 0.2, endSecs: 0.5, durationSecs: 0.3, rmsDb: -24, peakDb: -12, f0MedianHz: 1200 },
    { startSecs: 0.8, endSecs: 1.1, rmsDb: -18, peakDb: -6, f0MedianHz: 1500 },
  ];

  it("adapts a bare array of note records", () => {
    const result = noteMetricsResult(records);
    expect(result).not.toBeNull();
    expect(result?.noteCount).toBe(2);
    expect(result?.notes).toHaveLength(2);
    expect(result?.notes[0].endSecs).toBe(0.5);
    expect(result?.notes[1].durationSecs).toBeCloseTo(0.3);
    expect(result?.notes[0].gapAfterSecs).toBeCloseTo(0.3);
    expect(result?.notes[1].gapBeforeSecs).toBeCloseTo(0.3);
    expect(result?.notes[0].rmsDbRelLoudest).toBeCloseTo(-6);
    expect(result?.referenceNoteIndex).toBe(1);
    expect(result?.gaps).toHaveLength(1);
    expect(result?.medianNoteSecs).toBeCloseTo(0.3);
  });

  it("accepts a map with only a notes array", () => {
    const result = noteMetricsResult({ notes: records, windowStart: 0 });
    expect(result?.notes).toHaveLength(2);
    expect(result?.windowStart).toBe(0);
  });

  it("keeps a full result map intact", () => {
    const result = noteMetricsResult({
      windowStart: 0.1,
      noteCount: 1,
      gapCount: 0,
      totalGapSecs: 0,
      longestGapSecs: 0,
      medianNoteSecs: 0.2,
      medianGapSecs: 0,
      thresholdDb: -35,
      envelopePositions: [0, 0.5, 1],
      referenceNoteIndex: 0,
      notes: [
        {
          startSecs: 0.2,
          endSecs: 0.4,
          durationSecs: 0.2,
          gapBeforeSecs: 0.1,
          gapAfterSecs: 0,
          rmsDb: -20,
          peakDb: -10,
          rmsDbRelLoudest: 0,
          peakDbRelLoudest: 0,
          envelopeDb: [-30, -20, -15],
          voicedFraction: 0.8,
          f0MedianHz: 1000,
          jitterProxyCents: 1,
          shimmerProxyDb: 0.5,
          hnrProxy: 0.9,
        },
      ],
      gaps: [],
    });
    expect(result?.thresholdDb).toBe(-35);
    expect(result?.envelopePositions).toEqual([0, 0.5, 1]);
    expect(result?.notes[0].envelopeDb).toEqual([-30, -20, -15]);
  });

  it("returns null for a non-notes value", () => {
    expect(noteMetricsResult({ foo: 1 })).toBeNull();
    expect(noteMetricsResult(42)).toBeNull();
  });
});

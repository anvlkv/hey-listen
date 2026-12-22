import { For, createSignal, Show } from "solid-js";
import { useAnalyzerT } from "../../lib/analyzerText";
import { NoAudioState } from "./chartCommon";
import NoteSegmentChart from "./NoteSegmentChart";
import {
  cents,
  duration,
  hz,
  level,
  percent,
  periodicity,
  relative,
  span,
  spread,
} from "./noteMetricsFormat";
import type {
  AnalysisHandle,
  AnyAnalysisResult,
  AnalyzerId,
  NoteMetricsResult,
} from "../../state/analyzer";

/**
 * The `noteMetrics` view (M18): summary cards, a segment chart, and a scrollable
 * per-note table.
 *
 * These are **detected audio note segments** — not the project's user-authored
 * annotations. The chart places every note on the source timeline
 * (its own envelope, with the gaps left empty); the table is the detail: start/end,
 * the silence around each note, its level, its level against the loudest note, plus
 * the M19 voice-quality **proxies** (voicing, f0, jitter, shimmer, HNR) where the
 * note is long enough to measure them.
 */
export default function NoteMetricsView(props: {
  id: AnalyzerId;
  analysis: AnalysisHandle<AnyAnalysisResult>;
  /** Render as a compact thumbnail: the segment chart only, no cards or table. */
  thumbnail?: boolean;
}) {
  const t = useAnalyzerT();
  const result = () => props.analysis.result() as NoteMetricsResult | null;
  /** The note under the chart's pointer, so its table row is easy to find. */
  const [hovered, setHovered] = createSignal<number | null>(null);

  return (
    <Show when={result()} fallback={<NoAudioState />}>
      {(value) => (
        <div class="analyzer-chart note-metrics" data-testid="analyzer.noteMetrics">
          <Show when={!props.thumbnail}>
            <div class="readout-cards note-metrics-summary">
              <div class="readout-card">
                <div class="readout-card-label">{t("readout.notes")}</div>
                <div class="readout-card-value" data-testid="noteMetrics.count">
                  {value().noteCount}
                </div>
              </div>
              <div class="readout-card">
                <div class="readout-card-label">{t("readout.gaps")}</div>
                <div class="readout-card-value">{value().gapCount}</div>
              </div>
              <div class="readout-card">
                <div class="readout-card-label">{t("readout.totalGap")}</div>
                <div class="readout-card-value">{duration(value().totalGapSecs)}</div>
              </div>
              <div class="readout-card">
                <div class="readout-card-label">{t("readout.longestGap")}</div>
                <div class="readout-card-value">{duration(value().longestGapSecs)}</div>
              </div>
              <div class="readout-card">
                <div class="readout-card-label">{t("readout.medianNote")}</div>
                <div class="readout-card-value">{duration(value().medianNoteSecs)}</div>
              </div>
              <div class="readout-card">
                <div class="readout-card-label">{t("readout.medianGap")}</div>
                <div class="readout-card-value">{duration(value().medianGapSecs)}</div>
              </div>
              <div class="readout-card" title={t("notes.gateTitle")}>
                <div class="readout-card-label">{t("readout.gate")}</div>
                <div class="readout-card-value">{value().thresholdDb.toFixed(1)} dBFS</div>
              </div>
            </div>
          </Show>

          <Show
            when={value().notes.length > 0}
            fallback={
              <div class="analyzer-empty" data-testid="noteMetrics.empty">
                {t("empty.noNotes")}
              </div>
            }
          >
            <NoteSegmentChart
              id={props.id}
              result={result}
              onHover={setHovered}
              thumbnail={props.thumbnail}
            />

            <Show when={!props.thumbnail}>
              <div class="note-metrics-scroll">
                <table class="note-metrics-table" data-testid="noteMetrics.table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>{t("notes.start")}</th>
                      <th>{t("notes.end")}</th>
                      <th>{t("notes.duration")}</th>
                      <th>{t("notes.gapBefore")}</th>
                      <th>{t("notes.gapAfter")}</th>
                      <th>{t("readout.rms")}</th>
                      <th>{t("readout.peak")}</th>
                      <th>{t("notes.deltaRms")}</th>
                      <th>{t("notes.deltaPeak")}</th>
                      <th title={t("notes.voicedTip")}>{t("readout.voiced")}</th>
                      <th title={t("notes.f0Tip")}>f0</th>
                      <th title={t("notes.jitterTip")}>Jitter</th>
                      <th title={t("notes.shimmerTip")}>Shimmer</th>
                      <th title={t("notes.hnrTip")}>HNR</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={value().notes}>
                      {(note, index) => (
                        <tr
                          classList={{
                            "is-reference": index() === value().referenceNoteIndex,
                            "is-hovered": index() === hovered(),
                          }}
                          data-testid={`noteMetrics.row.${index()}`}
                        >
                          <td>{index() + 1}</td>
                          <td>{span(note.startSecs)}</td>
                          <td>{span(note.endSecs)}</td>
                          <td>{duration(note.durationSecs)}</td>
                          <td>{duration(note.gapBeforeSecs)}</td>
                          <td>{duration(note.gapAfterSecs)}</td>
                          <td>{level(note.rmsDb)}</td>
                          <td>{level(note.peakDb)}</td>
                          <td>{relative(note.rmsDbRelLoudest)}</td>
                          <td>{relative(note.peakDbRelLoudest)}</td>
                          <td>{percent(note.voicedFraction)}</td>
                          <td>{hz(note.f0MedianHz)}</td>
                          <td>{cents(note.jitterProxyCents)}</td>
                          <td>{spread(note.shimmerProxyDb)}</td>
                          <td>{periodicity(note.hnrProxy)}</td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </Show>
          </Show>
        </div>
      )}
    </Show>
  );
}

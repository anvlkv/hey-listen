import { For, Match, Show, Switch } from "solid-js";
import type { VisualizerKind } from "../../bindings/VisualizerKind";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import { chartTheme } from "../../state/themes";
import { type AnalysisHandle, type AnalyzerId, type AnyAnalysisResult } from "../../state/analyzer";
import {
  matrixResult,
  modulationResult,
  noteMetricsResult,
  readoutRows,
  rhythmPlot,
  rhythmResult,
  seriesPlot,
  spectrogramMatrix,
  spectrumPlot,
  waveformPlot,
} from "../../lib/analysisGraph/visualizerValue";
import FrequencyChart from "./FrequencyChart";
import MatrixView from "./MatrixView";
import ModulationView from "./ModulationView";
import NoteMetricsView from "./NoteMetricsView";
import RhythmView from "./RhythmView";
import TimeSeriesChart from "./TimeSeriesChart";
import { UplotChartPlot } from "./chartCommon";
import { createUplotZoom } from "./uplotZoom";
import type { SecondaryTrack } from "./TimeSeriesChart";

/**
 * Visualizer body dispatch (M48.E-d2b): `VisualizerKind` → the existing chart component.
 *
 * - `series`      → `TimeSeriesChart` (one track over time)
 * - `spectrum`    → `FrequencyChart` (Hz × dB)
 * - `spectrogram` → `MatrixView` (reshaped to a frame × band matrix)
 * - `matrix`      → `MatrixView`
 * - `events`      → `RhythmView` (onset envelope + markers)
 * - `notes`       → `NoteMetricsView` (summary cards + segment chart)
 * - `modulation`  → `ModulationView`
 * - `waveform`    → `TimeSeriesChart` (max/min envelope on one time axis)
 * - `scalar`      → the readout cards (`Readout` path)
 *
 * A sink receives the upstream node's **full** analyzer result (the core hands every
 * visualizer chart the complete arrays), or whatever a Rhai node returned. A chart whose
 * value is not plottable says so rather than falling back to readout cards; the readout
 * cards are the `scalar` chart's own renderer. Views reused with an `AnalyzerId` use a
 * fixed representative id; chart-image registration under that id is the known side
 * effect.
 */
export default function VisualizerBody(props: {
  value: JsonValue;
  kind: VisualizerKind;
  /** Render a compact thumbnail: no axes, legends, readouts or zoom chrome. */
  thumbnail?: boolean;
}) {
  return (
    <Switch fallback={<ChartUnavailable />}>
      <Match when={props.kind === "series"}>
        <SeriesVisualizer value={props.value} thumbnail={props.thumbnail} />
      </Match>
      <Match when={props.kind === "spectrum"}>
        <SpectrumVisualizer value={props.value} thumbnail={props.thumbnail} />
      </Match>
      <Match when={props.kind === "spectrogram"}>
        <SpectrogramVisualizer value={props.value} thumbnail={props.thumbnail} />
      </Match>
      <Match when={props.kind === "matrix"}>
        <MatrixVisualizer value={props.value} thumbnail={props.thumbnail} />
      </Match>
      <Match when={props.kind === "events"}>
        <EventsVisualizer value={props.value} thumbnail={props.thumbnail} />
      </Match>
      <Match when={props.kind === "notes"}>
        <NotesVisualizer value={props.value} thumbnail={props.thumbnail} />
      </Match>
      <Match when={props.kind === "modulation"}>
        <ModulationVisualizer value={props.value} thumbnail={props.thumbnail} />
      </Match>
      <Match when={props.kind === "waveform"}>
        <WaveformVisualizer value={props.value} thumbnail={props.thumbnail} />
      </Match>
      <Match when={props.kind === "scalar"}>
        <ReadoutVisualizer value={props.value} thumbnail={props.thumbnail} />
      </Match>
    </Switch>
  );
}

function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  const abs = Math.abs(value);
  if (abs !== 0 && (abs >= 1e5 || abs < 1e-3)) return value.toExponential(3);
  return value.toFixed(4).replace(/\.?0+$/, "");
}

/** The scalar view: labelled readout cards from any shaped value. */
function ReadoutVisualizer(props: { value: JsonValue; thumbnail?: boolean }) {
  const rows = () => readoutRows(props.value);
  return (
    <div class="analyzer-chart" classList={{ "is-thumbnail": props.thumbnail }}>
      <div class="readout-cards">
        <For each={rows()}>
          {(row) => (
            <div class="readout-card" title={`${row.label}: ${row.value}`}>
              <div class="readout-card-label">{row.label}</div>
              <div class="readout-card-value">{row.value}</div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

function SeriesVisualizer(props: { value: JsonValue; thumbnail?: boolean }) {
  const plot = () => seriesPlot(props.value);
  return (
    <Show when={plot()} fallback={<ChartUnavailable />}>
      {(data) => (
        <TimePlot data={data()} yLabel="value" formatY={formatNumber} thumbnail={props.thumbnail} />
      )}
    </Show>
  );
}

/** What a non-scalar chart shows when the incoming value carries no plottable data. */
function ChartUnavailable() {
  return (
    <div class="analyzer-empty" data-testid="visualizer.unavailable">
      The connected value has no plottable data for this chart.
    </div>
  );
}

function TimePlot(props: {
  data: { times: number[]; values: (number | null)[] };
  yLabel: string;
  formatY: (value: number) => string;
  secondary?: SecondaryTrack;
  thumbnail?: boolean;
}) {
  const zoom = createUplotZoom("time");
  return (
    <div class="analyzer-chart">
      <UplotChartPlot zoom={zoom} onWheel={zoom.wheel} thumbnail={props.thumbnail}>
        <TimeSeriesChart
          id={"frameRms" as AnalyzerId}
          zoom={zoom}
          data={[props.data.times, props.data.values]}
          yLabel={props.yLabel}
          formatY={props.formatY}
          secondary={props.secondary}
          thumbnail={props.thumbnail}
        />
      </UplotChartPlot>
    </div>
  );
}

function SpectrumVisualizer(props: { value: JsonValue; thumbnail?: boolean }) {
  const plot = () => spectrumPlot(props.value);
  const zoom = createUplotZoom("freq");
  return (
    <Show when={plot()} fallback={<ChartUnavailable />}>
      {(data) => (
        <div class="analyzer-chart">
          <UplotChartPlot zoom={zoom} onWheel={zoom.wheel} thumbnail={props.thumbnail}>
            <FrequencyChart
              zoom={zoom}
              data={[data().freqs, data().magDb]}
              series={[{ label: "magnitude", stroke: chartTheme().series, width: 1 }]}
              yWindow={90}
              thumbnail={props.thumbnail}
            />
          </UplotChartPlot>
        </div>
      )}
    </Show>
  );
}

function SpectrogramVisualizer(props: { value: JsonValue; thumbnail?: boolean }) {
  const matrix = () => spectrogramMatrix(props.value);
  return (
    <Show when={matrix()} fallback={<ChartUnavailable />}>
      {(result) => <MatrixAdapter result={() => result()} thumbnail={props.thumbnail} />}
    </Show>
  );
}

function MatrixVisualizer(props: { value: JsonValue; thumbnail?: boolean }) {
  const matrix = () => matrixResult(props.value);
  return (
    <Show when={matrix()} fallback={<ChartUnavailable />}>
      {(result) => <MatrixAdapter result={() => result()} thumbnail={props.thumbnail} />}
    </Show>
  );
}

/** A static `AnalysisHandle` over a synthesized result (the reused chart views). */
function staticHandle(result: () => unknown): AnalysisHandle<AnyAnalysisResult> {
  return {
    result: () => result() as AnyAnalysisResult,
    loading: () => false,
    error: () => null,
    progress: () => null,
    cancel: () => {},
    run: () => {},
  };
}

/** `MatrixView` with a reactive synthetic handle over the sink value. */
function MatrixAdapter(props: {
  result: () => NonNullable<ReturnType<typeof matrixResult>>;
  thumbnail?: boolean;
}) {
  return (
    <MatrixView
      id={"melSpectrogram" as AnalyzerId}
      analysis={staticHandle(props.result)}
      thumbnail={props.thumbnail}
    />
  );
}

function EventsVisualizer(props: { value: JsonValue; thumbnail?: boolean }) {
  const result = () => rhythmResult(props.value);
  return (
    <Show
      when={result()}
      fallback={
        <Show when={rhythmPlot(props.value)} fallback={<ChartUnavailable />}>
          {(data) => (
            <TimePlot
              data={data()}
              yLabel="onset strength"
              formatY={formatNumber}
              thumbnail={props.thumbnail}
            />
          )}
        </Show>
      }
    >
      {(value) => <RhythmAdapter result={() => value()} thumbnail={props.thumbnail} />}
    </Show>
  );
}

function RhythmAdapter(props: {
  result: () => NonNullable<ReturnType<typeof rhythmResult>>;
  thumbnail?: boolean;
}) {
  return (
    <RhythmView
      id={"tempo" as AnalyzerId}
      analysis={staticHandle(props.result)}
      thumbnail={props.thumbnail}
    />
  );
}

function NotesVisualizer(props: { value: JsonValue; thumbnail?: boolean }) {
  const result = () => noteMetricsResult(props.value);
  return (
    <Show when={result()} fallback={<ChartUnavailable />}>
      {(value) => <NotesAdapter result={() => value()} thumbnail={props.thumbnail} />}
    </Show>
  );
}

function NotesAdapter(props: {
  result: () => NonNullable<ReturnType<typeof noteMetricsResult>>;
  thumbnail?: boolean;
}) {
  return (
    <NoteMetricsView
      id={"noteMetrics" as AnalyzerId}
      analysis={staticHandle(props.result)}
      thumbnail={props.thumbnail}
    />
  );
}

function ModulationVisualizer(props: { value: JsonValue; thumbnail?: boolean }) {
  const result = () => modulationResult(props.value);
  return (
    <Show when={result()} fallback={<ChartUnavailable />}>
      {(value) => <ModulationAdapter result={() => value()} thumbnail={props.thumbnail} />}
    </Show>
  );
}

function ModulationAdapter(props: {
  result: () => NonNullable<ReturnType<typeof modulationResult>>;
  thumbnail?: boolean;
}) {
  return (
    <ModulationView
      id={"modulation" as AnalyzerId}
      analysis={staticHandle(props.result)}
      thumbnail={props.thumbnail}
    />
  );
}

function WaveformVisualizer(props: { value: JsonValue; thumbnail?: boolean }) {
  const plot = () => waveformPlot(props.value);
  return (
    <Show when={plot()} fallback={<ChartUnavailable />}>
      {(data) => (
        <TimePlot
          data={{ times: data().times, values: data().max }}
          yLabel="amplitude"
          formatY={formatNumber}
          thumbnail={props.thumbnail}
          secondary={{
            label: "min",
            values: data().min,
            yLabel: "amplitude",
            format: formatNumber,
            stroke: chartTheme().seriesMin,
          }}
        />
      )}
    </Show>
  );
}

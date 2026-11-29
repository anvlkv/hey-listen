import { SolidUplot } from "@dschz/solid-uplot";
import { cursor } from "@dschz/solid-uplot/plugins";
import uPlot from "uplot";
import { createMemo, createSignal, Show, untrack } from "solid-js";
import Readout from "../analyzer/Readout";
import { useNsT } from "../../lib/i18nT";
import CompareDeltaReadouts from "./CompareDeltaReadouts";
import CompareSideFrame from "./CompareSideFrame";
import { createUplotZoom } from "../analyzer/uplotZoom";
import { timeTooltip } from "../analyzer/chartCommon";
import { paddedYRange } from "../analyzer/range";
import { compareMarkers } from "./peerPlugins";
import CompareLegend from "./CompareLegend";
import ComparePlot from "./ComparePlot";
import CompareTimeChart from "./CompareTimeChart";
import { timeAxis, valueAxis } from "./axes";
import { compareSides, liveMarkers } from "./sides";
import { mergeSeries, toUplotData, type MergedSeries } from "./align";
import { seriesTrack } from "./curves";
import { clipSeries, displayTimes, type CompareTime } from "./time";
import { activeThemeId, chartTheme } from "../../state/themes";
import { analyzerBus } from "../../state/chartSync";
import {
  analyzerById,
  type AnalyzerId,
  type AnyAnalysisResult,
  type SeriesView as SeriesViewConfig,
} from "../../state/analyzer";
import type { CompareLiveHandle } from "../../state/compare/live";
import type { ComparisonDto, SeriesDiffDto } from "../../state/compare/types";

export interface CompareSeriesProps {
  tool: AnalyzerId;
  comparison: ComparisonDto;
  live: CompareLiveHandle;
  /** The relative display transform (M25.B). */
  time: CompareTime;
}

/** A log-scale y-range with headroom, clamped so it never reaches 0. */
function logYRange(_u: unknown, min: number, max: number): [number, number] {
  const lo = min > 0 ? min : 0.1;
  const hi = max > lo ? max : lo * 10;
  return [lo / 1.15, hi * 1.15];
}

/**
 * The display fields this chart reads. A `series` view declares all of them; the loudness
 * view declares the label and formatter and leaves the log scale and fixed range absent,
 * which is what a sone track wants.
 */
type TrackView = Pick<SeriesViewConfig, "yLabel" | "formatY" | "yScale" | "yRange">;

/**
 * The **series** compare chart (M25): A and B overlaid on one absolute-time axis with
 * an optional Δ line, or two side-by-side plots when the grids differ (no
 * interpolation). B's window, cursor and playhead are drawn by [`compareMarkers`];
 * the chart joins A's `time` sync group.
 */
export default function CompareSeries(props: CompareSeriesProps) {
  const t = useNsT("compare");
  const view = (): TrackView => analyzerById(props.tool).view as SeriesViewConfig;
  /* eslint-disable solid/reactivity -- both accessors are only read inside tracked scopes */
  const sides = compareSides<AnyAnalysisResult>(() => props.comparison);
  /* eslint-enable solid/reactivity */
  const trackA = () => seriesTrack(sides.resultA());
  const trackB = () => seriesTrack(sides.resultB());
  const diff = (): SeriesDiffDto | null =>
    props.comparison.diff?.kind === "series" ? props.comparison.diff : null;
  const [showDelta, setShowDelta] = createSignal(false);

  const aligned = sides.aligned;

  const merged = createMemo(() => {
    const a = trackA();
    const b = trackB();
    if (!a || !b) return null;
    const d = diff();
    const values = d?.values ?? [];
    const end = props.time.extent();
    const aRel = clipSeries(displayTimes(a.times, props.time.originA()), a.values, 0, end);
    const bRel = clipSeries(
      displayTimes(b.times, props.time.originB(), props.time.shiftB()),
      b.values,
      0,
      end,
    );
    const deltaRel = clipSeries(d?.times ?? [], values, 0, end);
    return mergeSeries(
      aRel.times,
      aRel.values,
      bRel.times,
      bRel.values,
      deltaRel.times,
      deltaRel.values,
    );
  });

  const zoom = createUplotZoom(
    "time",
    untrack(() => props.time.axis()),
  );
  const Tooltip = timeTooltip(untrack(() => view().formatY));
  const markers = () =>
    compareMarkers({
      ...liveMarkers({
        live: props.live,
        time: props.time,
        axis: "time",
      }),
      // The strip labels the reference's absolute window; the chart axis stays relative.
      absolute: () => props.comparison.b.window,
    });

  const yScale = (): uPlot.Scale =>
    view().yScale === "log"
      ? { distr: 3, log: 10, range: logYRange }
      : { range: view().yRange ? () => view().yRange! : paddedYRange };

  /** The chart's columns: the Δ column only exists while the Δ line is on. */
  const chartData = (merged: MergedSeries): uPlot.AlignedData => {
    const data = toUplotData(merged);
    return (showDelta() ? data : data.slice(0, 3)) as uPlot.AlignedData;
  };

  return (
    <div class="analyzer-chart compare-chart">
      <div class="analyzer-readouts">
        <CompareDeltaReadouts stats={diff()?.stats ?? null} format={formatDelta} />
        <Readout label={t("series.pairs")} value={diff() ? `${diff()!.stats.matched}` : "—"} />
        <Readout
          label={t("series.correlation")}
          value={diff()?.stats.correlation != null ? diff()!.stats.correlation!.toFixed(3) : "—"}
          title={t("series.correlationTitle")}
        />
        <Show when={diff()}>
          <button
            type="button"
            class={`compare-toggle ${showDelta() ? "on" : ""}`}
            aria-pressed={showDelta()}
            onClick={() => setShowDelta((on) => !on)}
          >
            {t("series.deltaLine")}
          </button>
        </Show>
      </div>

      <CompareLegend
        delta={showDelta()}
        aLabel={sides.a().project ?? t("legend.thisProject")}
        bLabel={sides.b().project ?? t("legend.reference")}
      />

      <Show
        when={aligned() && merged()}
        fallback={
          <div class="compare-side-by-side">
            <SidePlot
              label="A"
              color={chartTheme().compareA}
              times={trackA() ? displayTimes(trackA()!.times, props.time.originA()) : []}
              values={trackA()?.values}
              view={view()}
              scale={yScale()}
              markers={markers}
            />
            <SidePlot
              label="B"
              color={chartTheme().compareB}
              times={
                trackB()
                  ? displayTimes(trackB()!.times, props.time.originB(), props.time.shiftB())
                  : []
              }
              values={trackB()?.values}
              view={view()}
              scale={yScale()}
              markers={markers}
            />
          </div>
        }
      >
        {(data) => (
          <ComparePlot zoom={zoom}>
            <Show when={`${activeThemeId()}|${showDelta()}`} keyed>
              <CompareTimeChart
                zoom={zoom}
                Tooltip={Tooltip}
                axis={() => props.time.axis()}
                markers={markers()}
                data={chartData(data())}
                series={[
                  {},
                  {
                    label: "A",
                    stroke: chartTheme().compareA,
                    width: 1.4,
                  },
                  {
                    label: "B",
                    stroke: chartTheme().compareB,
                    width: 1.4,
                  },
                  ...(showDelta()
                    ? [
                        {
                          label: t("legend.delta"),
                          stroke: chartTheme().compareDelta,
                          width: 1,
                          dash: [5, 3],
                        },
                      ]
                    : []),
                ]}
                scales={{ x: { time: false, range: () => [0, props.time.extent()] }, y: yScale() }}
                axes={[timeAxis(), valueAxis(view().yLabel)]}
              />
            </Show>
          </ComparePlot>
        )}
      </Show>
    </div>
  );
}

/** One side's own plot, used when the two grids differ (never interpolated). */
function SidePlot(props: {
  label: string;
  color: string;
  times: number[];
  values: (number | null)[] | undefined;
  view: TrackView;
  scale: uPlot.Scale;
  markers: () => ReturnType<typeof compareMarkers>;
}) {
  const t = useNsT("compare");
  return (
    <CompareSideFrame
      label={props.label}
      color={props.color}
      when={props.times.length > 0 && props.values}
      empty={t("series.noResult")}
    >
      <Show when={activeThemeId()} keyed>
        <SolidUplot
          autoResize
          pluginBus={analyzerBus}
          plugins={[cursor(), props.markers()]}
          data={[props.times, props.values ?? []]}
          series={[{}, { label: props.label, stroke: props.color, width: 1.2 }]}
          scales={{ x: { time: false }, y: props.scale }}
          axes={[timeAxis(), valueAxis(props.view.yLabel)]}
        />
      </Show>
    </CompareSideFrame>
  );
}

function formatDelta(value: number | null | undefined): string {
  return value == null ? "—" : `${value >= 0 ? "+" : ""}${value.toFixed(2)}`;
}

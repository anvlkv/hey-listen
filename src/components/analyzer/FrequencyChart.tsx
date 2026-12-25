import { SolidUplot, type UplotPluginFactory } from "@dschz/solid-uplot";
import { cursor } from "@dschz/solid-uplot/plugins";
import { tooltip } from "./tooltipPlugins";
import uPlot from "uplot";
import { Show } from "solid-js";
import { useAnalyzerT } from "../../lib/analyzerText";
import ChartLegend, { type ChartLegendEntry } from "./chartLegend";
import { type UplotZoom } from "./uplotZoom";
import { mirrorCursor, syncView } from "./syncPlugins";
import { FREQ_AXIS_SPACE, X_AXIS_SIZE, Y_AXIS_SIZE, Y_AXIS_SPACE } from "./axisFormat";
import {
  chartAxisStyle,
  thumbnailAxisStyle,
  frequencyDbTooltip,
  frequencyRangeLabel,
  UplotChartPlot,
} from "./chartCommon";
import {
  frequencyAxisTransform,
  frequencyColumn,
  frequencyScaleAxisValues,
  frequencyScaleXScale,
  type FrequencyScale,
} from "./frequencyScale";
import { analyzerBus, type AnalyzerBus } from "../../state/chartSync";
import { activeThemeId } from "../../state/themes";

/**
 * A reference curve drawn on its own right-hand axis. The equal-loudness contour is
 * in dB SPL while the spectrum is dBFS, so the two scales are auto-ranged
 * **independently**: a crossing of the curves is a drawing coincidence, not evidence
 * that a component is audible or at the phon contour's threshold.
 */
export interface FrequencyReference {
  /** One level per x value (the same length as the chart's x axis). */
  values: (number | null)[];
  label: string;
  stroke: string;
  dash?: number[];
  /** The right-hand axis title (default `reference (dB SPL)`). */
  axisLabel?: string;
  /** A fixed right-hand domain (masking's SMR must always contain 0 dB). */
  range?: (self: uPlot, min: number, max: number) => [number, number];
  /** Show the reference in the cursor tooltip (masking's SMR is a readout of its own). */
  inTooltip?: boolean;
  /** Draw the reference faintly under the primary series (a derived, noisier quantity). */
  alpha?: number;
}

/** Props for the shared frequency-axis chart (spectrum and its masking overlay). */
export interface FrequencyChartProps {
  zoom: UplotZoom;
  /** The columns: physical x (Hz) first, then one per y-series. */
  data: [number[], ...(number | null)[][]];
  /** The y-series (the x-series placeholder is added here). */
  series: uPlot.Series[];
  /** The dB span kept in view, anchored on the peak. */
  yWindow: number;
  /**
   * The data column the level window is anchored on (default `1`, the first series).
   * A series with a sentinel value (a threshold model's out-of-range ceiling) must not
   * stretch the window: the plot is drawn around the primary curve, and a threshold
   * above it simply leaves the top of the plot.
   */
  yAnchor?: number;
  /**
   * The frequency-axis scale. A caller that never offers the control keeps the
   * default (linear Hz); `spectrum` passes the `frequencyScale` view params.
   */
  frequencyScale?: FrequencyScale;
  /** An optional band between two adjacent series (e.g. the spectrum's min/max spread). */
  bands?: uPlot.Band[];
  /** Extra `draw` plugins appended to the synced stack (peak labels, band guides). */
  plugins?: UplotPluginFactory<AnalyzerBus>[];
  /** Extra remount key beyond the active theme (the chart's scale mode, an overlay toggle). */
  remountKey?: string;
  /** An optional reference curve on a secondary (dB SPL) axis. */
  reference?: FrequencyReference;
  /** The primary y-axis title (default `level (dB)`; masking names the calibrated unit). */
  yLabel?: string;
  /** Series named in the shared compact legend along the chart's bottom edge. */
  legend?: ChartLegendEntry[];
  /** A trailing fact for the legend (the calibration state, the axis mode). */
  legendNote?: string;
  /** Reports the frequency under the cursor, in Hz, or `null` when it leaves the plot. */
  onCursorMove?: (frequency: number | null) => void;
  /** Render as a compact thumbnail: no axes, legend, cursor or zoom chrome. */
  thumbnail?: boolean;
}

/**
 * The frequency-axis chart shared by the spectrum-style views (M30): zoom controls,
 * the synced uPlot stack, the frequency / dB axes, and a peak-anchored y window. The
 * caller owns the data, the series config, readouts and empty state.
 *
 * The x column is **physical Hz**; this chart applies the [`FrequencyScale`] transform
 * before handing it to uPlot, and inverts the cursor/range back to Hz, so sync with the
 * other frequency charts is always on physical Hz (see `frequencyScale.ts`).
 */
export default function FrequencyChart(props: FrequencyChartProps) {
  const t = useAnalyzerT();
  const scale = () => props.frequencyScale ?? "linearHz";

  /** The axis title in the unit the ticks are drawn in. */
  const scaleAxisLabel = () =>
    scale() === "bark" ? t("axis.bark") : scale() === "erb" ? t("axis.erb") : t("axis.frequency");

  /** The axis coordinate ↔ Hz conversion, shared by the sync plugins and the readouts. */
  const transform = () => frequencyAxisTransform(scale);
  const toHz = (value: number) => transform().toBus(value);

  const data = (): uPlot.AlignedData => {
    const [xs, ...rest] = props.data;
    const x = frequencyColumn(xs, scale());
    const reference = props.reference;
    const columns: (number | null)[][] = reference ? [...rest, reference.values] : rest;
    const aligned: [number[], ...(number | null)[][]] = [x, ...columns];
    return aligned;
  };

  const series = (): uPlot.Series[] => {
    const base: uPlot.Series[] = [{}, ...props.series];
    const reference = props.reference;
    if (!reference) return base;
    return [
      ...base,
      {
        label: reference.label,
        stroke: reference.stroke,
        width: 1.25,
        dash: reference.dash ?? [6, 4],
        alpha: reference.alpha,
        scale: "y2",
        points: { show: false },
      },
    ];
  };

  const scales = (): uPlot.Scales => ({
    x: frequencyScaleXScale(scale()),
    y: {
      range: (u, min, max): [number, number] => {
        const column = u.data[props.yAnchor ?? 1];
        let lo = Infinity;
        let hi = -Infinity;
        if (column) {
          for (const value of column) {
            if (typeof value !== "number" || !Number.isFinite(value)) continue;
            if (value < lo) lo = value;
            if (value > hi) hi = value;
          }
        }
        // An empty anchor column falls back to every series' extent (uPlot's own scan).
        if (!(hi > lo)) {
          lo = min;
          hi = max;
        }
        const top = Math.max(hi, lo + 6) + 2;
        return [Math.max(lo, top - props.yWindow), top];
      },
    },
    ...(props.reference
      ? {
          y2: {
            range:
              props.reference.range ??
              ((_u: uPlot, min: number, max: number): [number, number] => [
                Math.max(0, Math.floor(min / 10) * 10 - 5),
                Math.ceil(max / 10) * 10 + 5,
              ]),
          },
        }
      : {}),
  });

  const axes = (): uPlot.Axis[] => {
    if (props.thumbnail) {
      const list: uPlot.Axis[] = [
        { ...thumbnailAxisStyle("x"), values: frequencyScaleAxisValues(scale()) },
        { ...thumbnailAxisStyle("y") },
      ];
      if (props.reference)
        list.push({ ...thumbnailAxisStyle("y"), scale: "y2", side: 1, show: false });
      return list;
    }
    const list: uPlot.Axis[] = [
      {
        ...chartAxisStyle(),
        label: scaleAxisLabel(),
        size: X_AXIS_SIZE,
        space: FREQ_AXIS_SPACE,
        values: frequencyScaleAxisValues(scale()),
      },
      {
        ...chartAxisStyle(),
        label: props.yLabel ?? t("axis.levelDb"),
        size: Y_AXIS_SIZE,
        space: Y_AXIS_SPACE,
      },
    ];
    if (props.reference) {
      list.push({
        ...chartAxisStyle(),
        scale: "y2",
        side: 1,
        label: props.reference.axisLabel ?? t("axis.reference"),
        size: Y_AXIS_SIZE,
        space: Y_AXIS_SPACE,
        // One grid: both axes are dB, but the quantities are not comparable.
        grid: { show: false },
      });
    }
    return list;
  };

  /** The visible band, labelled in physical Hz whatever the axis mode. */
  const rangeLabel = () => {
    const range = props.zoom.range();
    return range ? frequencyRangeLabel([toHz(range[0]), toHz(range[1])]) : "";
  };

  return (
    <div class="frequency-chart">
      <UplotChartPlot
        class="frequency-chart-plot"
        zoom={props.zoom}
        label={rangeLabel()}
        onWheel={props.zoom.wheel}
        thumbnail={props.thumbnail}
      >
        <Show when={`${activeThemeId()}|${props.remountKey ?? ""}`} keyed>
          <SolidUplot
            autoResize
            pluginBus={analyzerBus}
            plugins={
              props.thumbnail
                ? []
                : [
                    cursor(),
                    tooltip(
                      frequencyDbTooltip(scale, {
                        hideScales: props.reference?.inTooltip ? [] : ["y2"],
                      }),
                    ),
                    mirrorCursor("freq", transform()),
                    syncView("freq", transform()),
                    ...(props.plugins ?? []),
                  ]
            }
            onCreate={props.zoom.onReady}
            onCursorMove={(params) => {
              if (props.thumbnail) return;
              props.onCursorMove?.(params.cursor.visible ? toHz(params.cursor.xValue) : null);
            }}
            data={data()}
            series={series()}
            bands={props.bands}
            scales={scales()}
            axes={axes()}
          />
        </Show>
      </UplotChartPlot>
      <Show when={!props.thumbnail && (props.legend?.length ?? 0) > 0}>
        <ChartLegend entries={props.legend!} note={props.legendNote} />
      </Show>
    </div>
  );
}

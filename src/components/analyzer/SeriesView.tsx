import { For, Show, createMemo } from "solid-js";
import { useAnalyzerT } from "../../lib/analyzerText";
import Readout from "./Readout";
import ReframeMenu from "./ReframeMenu";
import TimeSeriesChart, { type SecondaryTrack, type SeriesDrilldown } from "./TimeSeriesChart";
import ChartLegend, { type ChartLegendEntry } from "./chartLegend";
import { scaleGradient } from "./HeatmapColorScale";
import ToolLink from "./ToolLink";
import { useTimeChart, timeSeriesData } from "./timeChart";
import { octaveAmbiguityMarks } from "./seriesPlugins";
import { NoAudioState, UplotChartPlot } from "./chartCommon";
import { drilldownOf, drilldownScale, rateSnapshotAt, type DrilldownGrid } from "./drilldown";
import type { HeatmapScale } from "./heatmapScale";
import { coverage, seriesReadouts } from "./readouts";
import { percentile, present } from "../../lib/percentiles";
import { activeThemeId, chartTheme } from "../../state/themes";
import { analyzerTitle } from "../../state/analyzer/catalog";
import {
  analyzerById,
  toolOptions,
  type AnalysisHandle,
  type AnalyzerId,
  type AnyAnalysisResult,
  type PitchResult,
  type SeriesResult,
  type SeriesView as SeriesViewConfig,
} from "../../state/analyzer";

/** The voiced share of a pitch result (server-provided; falls back to the values). */
function voicedShare(result: SeriesResult): number {
  return (result as Partial<PitchResult>).voicedFraction ?? coverage(result.values);
}

/** The f0 window the detector actually searched, or `null` for a non-pitch result. */
function effectivePitchRange(result: SeriesResult): string | null {
  const pitch = result as Partial<PitchResult>;
  if (pitch.effectiveMinF0Hz == null || pitch.effectiveMaxF0Hz == null) return null;
  return `${Math.round(pitch.effectiveMinF0Hz)}–${Math.round(pitch.effectiveMaxF0Hz)} Hz`;
}

/**
 * A drill-down's domain, in its own unit, with the unit written **once**: the scale's
 * formatter appends it to every value, and a legend entry needs one short range.
 */
function domainText(grid: DrilldownGrid, scale: HeatmapScale): string {
  const tail = grid.unit ? ` ${grid.unit}` : "";
  const short = (value: number) => {
    const text = scale.formatter(value);
    return tail && text.endsWith(tail) ? text.slice(0, -tail.length) : text;
  };
  return `${short(scale.min)} – ${short(scale.max)}${tail}`;
}

/** How a track's samples relate to time, for the legend's trailing fact (catalogue key). */
const SAMPLING_KEY: Record<NonNullable<SeriesViewConfig["sampling"]>, string> = {
  "frame-centre": "oneSamplePerFrameCentre",
  block: "blockSamples",
  step: "stepsAtEachSample",
};

/**
 * Generic time-series view (M5): plots a tool's one-value-per-frame result against
 * time. The y-axis label / formatter, the sampling model and the fill come from the
 * tool's registry entry, so every scalar-over-time tool shares this chart. Zoom and
 * cursor are synced with the other analyzer tabs on the `"time"` group. See
 *
 * A **pitch** track is auditable (M36): its registry entry declares
 * `view.pitchDisplay`, so the per-frame confidence is drawn on its own right-hand
 * scale with a guide rule, the frequency axis names notes, and the legend says what
 * each mark is. A result that carries pYIN candidate distributions gets the
 * candidate-probability heatmap below the chart, and frames flagged octave-ambiguous
 * are ringed on the f0 track. The branch is descriptor data — never an id prefix.
 */
export default function SeriesView(props: {
  id: AnalyzerId;
  analysis: AnalysisHandle<AnyAnalysisResult>;
}) {
  const t = useAnalyzerT();
  const view = () => analyzerById(props.id).view as SeriesViewConfig;
  const pitch = () => view().pitchDisplay;
  const result = () => props.analysis.result() as SeriesResult | null;
  const { zoom, menu, setMenu, openMenu } = useTimeChart(() => props.id);

  /** The y-axis label (and the legend's primary mark) from the catalogue, with the
   * descriptor's English copy as fallback. */
  const yLabel = () => t(`view.${props.id}.yLabel`, { defaultValue: view().yLabel });
  /** What a bounded scale means, localised (e.g. flatness 0 = tonal). */
  const boundedMeaning = () =>
    t(`view.${props.id}.boundedMeaning`, { defaultValue: view().boundedMeaning ?? "" });
  /** The name of the confidence track the descriptor declares. */
  const confidenceLabel = (kind: "voicing" | "periodicity") =>
    kind === "voicing" ? t("legend.voicingProbability") : t("legend.periodicity");

  /** Empty-state copy for a pitch chart: name the range that was actually searched. */
  const pitchEmptyHint = (found: SeriesResult): string => {
    const range = effectivePitchRange(found) ?? t("empty.detectorRange");
    const advice =
      props.id === "pitchPyin" ? t("empty.pitchAdvicePyin") : t("empty.pitchAdviceOther");
    return `${t("empty.pitchNoVoiced", { range })} ${advice}`;
  };

  const data = (): [number[], (number | null)[]] => timeSeriesData(result(), (r) => r.values);

  /** A chart needs at least two frames and some non-gap values. */
  const plottable = () => {
    const r = result();
    return !!r && r.times.length >= 2 && r.values.some((value) => value != null);
  };

  /** The per-frame confidence track (`PitchResult.confidence`), on a fixed 0…1 scale. */
  const confidenceTrack = (): SecondaryTrack | undefined => {
    const display = pitch();
    if (!display || display.confidence === "none") return undefined;
    const r = result();
    const confidence = (r as Partial<PitchResult> | null)?.confidence;
    const values: (number | null)[] =
      r && confidence && confidence.length === r.values.length
        ? confidence
        : (r?.values ?? []).map(() => null);
    return {
      label: confidenceLabel(display.confidence),
      values,
      yLabel: t("legend.confidenceScale"),
      format: (value) => value.toFixed(2),
      stroke: chartTheme().seriesMax,
      yRange: [0, 1],
      points: true,
    };
  };

  /** The display guide on the confidence scale (never the detector's own threshold). */
  const confidenceThreshold = () => {
    const display = pitch();
    if (!display || display.confidence === "none") return undefined;
    const threshold = display.confidenceThreshold;
    return threshold == null
      ? undefined
      : [
          {
            value: threshold,
            label: t("legend.confidenceThreshold", { value: threshold.toFixed(2) }),
            scale: "y2",
          },
        ];
  };

  /** The median confidence over voiced frames — a reading aid, not a verdict. */
  const confidenceMedian = (): number | null => {
    const display = pitch();
    const values = (result() as Partial<PitchResult> | null)?.confidence;
    if (!display || display.confidence === "none" || !values) return null;
    const voiced = present(values);
    return voiced.length === 0 ? null : percentile(voiced, 0.5);
  };

  /**
   * The detector's octave-ambiguity flags, parallel to the f0 track. Only pYIN carries
   * them; `null` means the payload is absent (or does not line up with the track).
   */
  const ambiguousFlags = (): boolean[] | null => {
    const r = result() as Partial<PitchResult> | null;
    const flags = r?.octaveAmbiguous;
    return flags && r?.values && flags.length === r.values.length ? flags : null;
  };

  /** Frames whose f0 has a comparable candidate an octave away. */
  const ambiguousCount = (): number => ambiguousFlags()?.filter(Boolean).length ?? 0;

  /** A pitch chart's extra draw plugins: the rings on octave-ambiguous frames. */
  const pitchPlugins = () => (pitch() ? [octaveAmbiguityMarks(ambiguousFlags)] : []);

  /**
   * The tool's drill-down (M38): the per-band contribution or the pYIN candidate grid,
   * painted as a lane inside the track's own plot with the frame detail on hover. The
   * scale is resolved here — once — so the lane, the card and the legend stripe cannot
   * disagree about the domain or the ramp.
   */
  const drilldown = createMemo<SeriesDrilldown | undefined>(() => {
    activeThemeId(); // the ramp is a theme role
    const grid = drilldownOf(result());
    if (!grid) return undefined;
    return {
      grid,
      scale: drilldownScale(grid),
      rate: (frame) => rateSnapshotAt(result(), frame),
      rateTarget: view().rateTarget,
    };
  });

  /** The drill-down's own legend entry: the lane's ramp and its domain (M38). */
  const drilldownLegend = (): ChartLegendEntry[] => {
    const spec = drilldown();
    if (!spec) return [];
    return [
      {
        label: spec.grid.cellLabel,
        color: chartTheme().series,
        kind: "ramp",
        gradient: scaleGradient(spec.scale),
        value: domainText(spec.grid, spec.scale),
      },
    ];
  };

  /** A pitch chart's marks: f0, the reliability track, its display guide and the rings. */
  const pitchLegend = (): ChartLegendEntry[] => {
    const display = pitch();
    if (!display) return [];
    const rows: ChartLegendEntry[] = [{ label: t("legend.f0"), color: chartTheme().series }];
    if (display.confidence !== "none") {
      rows.push({ label: confidenceLabel(display.confidence), color: chartTheme().seriesMax });
    }
    if (display.confidenceThreshold != null && display.confidence !== "none") {
      rows.push({
        label: t("legend.confidenceGuide", { value: display.confidenceThreshold.toFixed(2) }),
        color: chartTheme().reference,
        kind: "dashed",
      });
    }
    if (ambiguousCount() > 0) {
      rows.push({ label: t("legend.octaveAmbiguous"), color: chartTheme().markerBeat });
    }
    return rows;
  };

  /** An ordinary feature track's marks: its line, and the sampling model beside it. */
  const featureLegend = (): ChartLegendEntry[] => [
    { label: yLabel(), color: chartTheme().series, kind: view().fill ? "fill" : "line" },
  ];

  /** The legend's trailing fact: what a bounded scale means, and how it was sampled. */
  const legendNote = (): string | undefined =>
    [
      view().boundedMeaning ? boundedMeaning() : undefined,
      view().sampling ? t(`legend.${SAMPLING_KEY[view().sampling!]}`) : undefined,
    ]
      .filter(Boolean)
      .join(" · ") || undefined;

  return (
    <Show when={result()} fallback={<NoAudioState />}>
      {(r) => (
        <div class="analyzer-chart">
          <div class="analyzer-readouts">
            <For each={seriesReadouts(r(), view().formatY, t)}>
              {(spec) => <Readout label={spec.label} value={spec.value} title={spec.title} />}
            </For>
            <Show when={pitch()}>
              <Readout
                label={t("readout.voiced")}
                value={`${(voicedShare(r()) * 100).toFixed(0)}%`}
                title="Share of analysed frames with a detected pitch"
              />
              <Show when={effectivePitchRange(r())}>
                {(range) => (
                  <Readout
                    label={t("readout.f0Range")}
                    value={range()}
                    title="The fundamental-frequency window the detector actually searched"
                  />
                )}
              </Show>
              <Show when={confidenceMedian() != null}>
                <Readout
                  label={t("readout.confidence")}
                  value={`${confidenceMedian()!.toFixed(2)}`}
                  title="Median per-frame confidence over voiced frames. Per-frame only — candidate probabilities are the drill-down heatmap below."
                />
              </Show>
              <Show when={ambiguousFlags()}>
                <Readout
                  label={t("readout.ambiguous")}
                  value={t("readout.frameCount", { count: ambiguousCount() })}
                  title="Voiced frames whose f0 has a comparable pitch candidate an octave away — drawn as rings on the track"
                />
              </Show>
            </Show>
            <Show when={view().context}>
              {(context) => (
                <Readout
                  label={t(`view.${props.id}.contextLabel`, { defaultValue: context().label })}
                  value={context().format(toolOptions[props.id]?.[context().option] ?? 0)}
                  title={t(`view.${props.id}.contextTitle`, {
                    defaultValue: context().title ?? "",
                  })}
                />
              )}
            </Show>
            <Show when={view().supportingTool}>
              {(tool) => (
                <ToolLink id={tool()} title={t("tab.openTool", { title: analyzerTitle(tool()) })} />
              )}
            </Show>
          </div>
          <UplotChartPlot zoom={zoom} onWheel={zoom.wheel} onContextMenu={openMenu}>
            <Show
              when={plottable()}
              fallback={
                <div class="analyzer-empty">
                  {pitch() ? pitchEmptyHint(r()) : t("empty.noValues")}
                </div>
              }
            >
              <TimeSeriesChart
                id={props.id}
                zoom={zoom}
                data={data()}
                yLabel={yLabel()}
                formatY={view().formatY}
                seriesStyle={view().style}
                sampling={view().sampling}
                // A drill-down's lane owns the plot floor: an area wash over it would only
                // tint the heatmap it is there to show (M38).
                fill={view().fill && !drilldown()}
                points={view().points}
                yScale={view().yScale}
                yRange={view().yRange}
                reference={view().reference}
                referenceLines={confidenceThreshold()}
                semitoneGrid={view().semitoneGrid}
                frequencyY={pitch()?.noteLabels ?? false}
                yAxisSize={pitch() ? 64 : undefined}
                secondary={confidenceTrack()}
                plugins={pitchPlugins()}
                drilldown={drilldown()}
              />
            </Show>
          </UplotChartPlot>
          <Show when={plottable()}>
            <ChartLegend
              entries={[...(pitch() ? pitchLegend() : featureLegend()), ...drilldownLegend()]}
              note={
                pitch()
                  ? ambiguousCount() > 0
                    ? t("legend.perFrameConfidenceRings")
                    : t("legend.perFrameConfidence")
                  : legendNote()
              }
            />
          </Show>
          {/* The drill-down itself is drawn **inside** the track's plot (M38): the
              frame × band grid is a lane on its own time axis, and the frame under the
              cursor is read out in a hover card — no second chart, axis or colourbar. */}
          <ReframeMenu target={menu()} onClose={() => setMenu(null)} tool={props.id} />
        </div>
      )}
    </Show>
  );
}

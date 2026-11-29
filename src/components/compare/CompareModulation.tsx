import { SolidUplot } from "@dschz/solid-uplot";
import { cursor } from "@dschz/solid-uplot/plugins";
import { tooltip } from "../analyzer/tooltipPlugins";
import uPlot from "uplot";
import { createSignal, For, Show } from "solid-js";
import Readout from "../analyzer/Readout";
import { useNsT } from "../../lib/i18nT";
import { ChartPlot } from "../analyzer/chartCommon";
import { createUplotZoom } from "../analyzer/uplotZoom";
import { mirrorCursor, syncView } from "../analyzer/syncPlugins";
import {
  formatRate,
  MOD_Y_RANGE,
  ModulationTooltip,
  rateAxisValues,
  visibleLevels,
} from "../analyzer/modulationCommon";
import { compareMarkers } from "./peerPlugins";
import CompareLegend from "./CompareLegend";
import { compareSides, liveMarkers } from "./sides";
import { rateAxis, valueAxis } from "./axes";
import type { CompareTime } from "./time";
import { analyzerBus } from "../../state/chartSync";
import { activeThemeId, chartTheme } from "../../state/themes";
import type { AnalyzerId, ModulationResult } from "../../state/analyzer";
import type { CompareLiveHandle } from "../../state/compare/live";
import type { ComparisonDto, ModulationDiffDto } from "../../state/compare/types";

type Band = "am" | "fm";

/** The AM or FM column of a modulation result (gaps where the spectrum is absent). */
function lineOf(result: ModulationResult | undefined, band: Band, bins: number): (number | null)[] {
  const db = band === "am" ? result?.amDb : result?.fmDb;
  if (!db || db.length !== bins) return new Array<number | null>(bins).fill(null);
  return visibleLevels(db);
}

/**
 * The **modulation** compare view (M25.A): A and B's AM (or FM) spectra on one
 * modulation-rate axis, with B's rate cursor drawn as a read-only rule. A segmented
 * **AM / FM** control picks the line; the Δ readouts cover both. It joins the `"mod"`
 * sync group, never the time group — its x-axis is a rate, not time.
 *
 * A differing rate grid shows each side's spectrum separately, never interpolated.
 */
export default function CompareModulation(props: {
  tool: AnalyzerId;
  comparison: ComparisonDto;
  live: CompareLiveHandle;
  /** The relative display transform (the markers ignore it on a rate axis). */
  time: CompareTime;
}) {
  const t = useNsT("compare");
  const [band, setBand] = createSignal<Band>("am");
  /* eslint-disable solid/reactivity -- both accessors are only read inside tracked scopes */
  const sides = compareSides<ModulationResult>(() => props.comparison);
  /* eslint-enable solid/reactivity */
  const diff = (): ModulationDiffDto | null =>
    props.comparison.diff?.kind === "modulation" ? props.comparison.diff : null;
  const aligned = () => sides.aligned() && !!diff();

  const zoom = createUplotZoom("mod");
  const markers = () =>
    compareMarkers(
      liveMarkers({
        live: props.live,
        time: props.time,
        axis: "rate",
      }),
    );

  const rateHz = () => diff()?.rateHz ?? sides.resultA()?.modFreqs ?? [];
  const data = (): uPlot.AlignedData => {
    const rates = rateHz();
    return [
      rates,
      lineOf(sides.resultA(), band(), rates.length),
      lineOf(sides.resultB(), band(), rates.length),
    ];
  };
  const plottable = () => {
    const [rates, a, b] = data();
    return rates.length >= 2 && (a.some((v) => v != null) || b.some((v) => v != null));
  };

  const lineDelta = () => (band() === "am" ? diff()?.am : diff()?.fm);

  return (
    <div class="analyzer-chart compare-chart" data-testid="compare.modulation">
      <div class="analyzer-readouts">
        <Readout label={t("modulation.amMean")} value={db(diff()?.am.stats.mean)} />
        <Readout label={t("modulation.amMax")} value={db(diff()?.am.stats.maxAbs)} />
        <Readout label={t("modulation.fmMean")} value={db(diff()?.fm.stats.mean)} />
        <Readout label={t("modulation.fmMax")} value={db(diff()?.fm.stats.maxAbs)} />
        <div class="compare-segmented" data-testid="compare.modulation.mode">
          <For each={["am", "fm"] as Band[]}>
            {(item) => (
              <button
                type="button"
                class={`compare-segment ${band() === item ? "on" : ""}`}
                aria-pressed={band() === item}
                data-testid={`compare.modulation.mode.${item}`}
                onClick={() => setBand(item)}
              >
                {item.toUpperCase()}
              </button>
            )}
          </For>
        </div>
      </div>

      <CompareLegend
        delta={!!diff()}
        aLabel={sides.a().project ?? t("legend.thisProject")}
        bLabel={sides.b().project ?? t("legend.reference")}
      />

      <Show
        when={aligned() && plottable()}
        fallback={
          <Show
            when={!aligned()}
            fallback={
              <div class="analyzer-empty" data-testid="compare.modulation.empty">
                {t("modulation.empty")}
              </div>
            }
          >
            <div class="compare-side-by-side" data-testid="compare.modulation.side">
              <ModSide label="A" result={sides.resultA()} band={band()} markers={markers} />
              <ModSide label="B" result={sides.resultB()} band={band()} markers={markers} />
            </div>
          </Show>
        }
      >
        <ChartPlot
          zoom={{
            zoomIn: zoom.zoomIn,
            zoomOut: zoom.zoomOut,
            fit: zoom.fit,
            label: zoom.range()
              ? `${formatRate(zoom.range()![0])} – ${formatRate(zoom.range()![1])}`
              : "",
            zoomed: !zoom.fitted(),
          }}
          onWheel={zoom.wheel}
        >
          <Show when={`${activeThemeId()}|${band()}`} keyed>
            <SolidUplot
              autoResize
              pluginBus={analyzerBus}
              plugins={[
                cursor(),
                tooltip(ModulationTooltip),
                mirrorCursor("mod"),
                syncView("mod"),
                markers(),
              ]}
              onCreate={zoom.onReady}
              data={data()}
              series={[
                {},
                { label: "A", stroke: chartTheme().compareA, width: 1.4 },
                { label: "B", stroke: chartTheme().compareB, width: 1.4 },
              ]}
              scales={{ x: { time: false }, y: { range: () => MOD_Y_RANGE } }}
              axes={[{ ...rateAxis(), values: rateAxisValues }, valueAxis("relative level (dB)")]}
            />
          </Show>
        </ChartPlot>
      </Show>

      <Show when={lineDelta()}>
        {(line) => (
          <div class="analyzer-hint" data-testid="compare.modulation.delta">
            {t("modulation.delta", {
              band: band().toUpperCase(),
              mean: db(line().stats.mean),
              max: db(line().stats.maxAbs),
              bins: line().stats.matched,
            })}
          </div>
        )}
      </Show>
    </div>
  );
}

/** One side's own modulation spectrum, used when the rate grids differ. */
function ModSide(props: {
  label: string;
  band: Band;
  result: ModulationResult | undefined;
  markers: () => ReturnType<typeof compareMarkers>;
}) {
  const t = useNsT("compare");
  const rates = () => props.result?.modFreqs ?? [];
  const data = (): uPlot.AlignedData => [rates(), lineOf(props.result, props.band, rates().length)];
  return (
    <div class="compare-side">
      <div class="compare-side-label">{props.label}</div>
      <Show
        when={rates().length >= 2}
        fallback={<div class="analyzer-empty">{t("modulation.noSpectrum")}</div>}
      >
        <Show when={activeThemeId()} keyed>
          <SolidUplot
            autoResize
            pluginBus={analyzerBus}
            plugins={[cursor(), props.markers()]}
            data={data()}
            series={[
              {},
              {
                label: `${props.label} ${props.band.toUpperCase()}`,
                stroke: props.label === "A" ? chartTheme().compareA : chartTheme().compareB,
                width: 1.2,
              },
            ]}
            scales={{ x: { time: false }, y: { range: () => MOD_Y_RANGE } }}
            axes={[{ ...rateAxis(), values: rateAxisValues }, valueAxis("relative level (dB)")]}
          />
        </Show>
      </Show>
    </div>
  );
}

function db(value: number | null | undefined): string {
  return value == null ? "—" : `${value >= 0 ? "+" : ""}${value.toFixed(1)} dB`;
}

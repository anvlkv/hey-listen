import { For, Show, createMemo, createSignal, onCleanup, onMount } from "solid-js";
import { useAnalyzerT } from "../../lib/analyzerText";
import type { TooltipProps } from "@dschz/solid-uplot/plugins";
import { rgba } from "color2k";
import { placeFloating } from "../../lib/floatingCard";
import {
  formatRow,
  frameProfile,
  nearestFrame,
  rateScale,
  type DrilldownGrid,
  type RateSnapshot,
} from "./drilldown";
import type { HeatmapScale } from "./heatmapScale";

/** The uPlot instance type, taken from the wrapper's plugin props. */
type Uplot = TooltipProps["u"];

/** The cursor: its plot-relative position (CSS px), its sample index, and its time. */
export interface CardCursor {
  left: number;
  top: number;
  /** The sample index under the pointer (uPlot's `cursor.idx`). */
  idx: number;
  /** The x value under the pointer, in source seconds. */
  time: number;
}

/** How many of the frame's strongest rows the card names outright. */
const TOP_ROWS = 3;

/** One cell's colour, sampled from exactly the ramp the lane was built with. */
function cellColor(scale: HeatmapScale, value: number): string {
  const [r, g, b] = scale.ramp(scale.position(value));
  return rgba(r, g, b, 1);
}

/** The strongest rows of one frame, strongest first (a zero row is not a finding). */
function strongest(profile: number[], count: number): { row: number; value: number }[] {
  return profile
    .map((value, row) => ({ row, value }))
    .filter((item) => Number.isFinite(item.value) && item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, count);
}

/**
 * The **drill-down card** (M38): the cursor readout for a chart whose tool carries a
 * drill-down. One hover surface, not two — it names the tool's track(s) at the cursor,
 * then the frame's composition: the row profile as a bar register, the strongest rows in
 * the result's own unit, and (for a rate tool) the band × modulation-rate grid.
 *
 * It is inert (`pointer-events: none`), so it can never take a hover or a drag from the
 * chart behind it, and it is **fixed-positioned** in the window: anchored at the cursor's
 * viewport point, then measured and placed by [`placeFloating`](../../lib/floatingCard.ts),
 * so a tall card near a chart's bottom edge stays on screen instead of being cut off.
 *
 * Everything is DOM rather than canvas, and every colour comes from the one
 * [`HeatmapScale`](./heatmapScale.ts) the in-plot lane was built with, so the card and
 * the pixels cannot disagree.
 */
export default function DrilldownCard(props: {
  u: Uplot;
  cursor: CardCursor;
  grid: DrilldownGrid;
  scale: HeatmapScale;
  /** The chart's own tracks at the cursor, already formatted (the tooltip's content). */
  values: { label: string; value: string }[];
  /** The frame's band × rate grid (roughness / fluctuation strength only). */
  rate?: RateSnapshot | null;
  /** The model's weighted rate, named in the rate grid's caption. */
  rateTarget?: number;
}) {
  const t = useAnalyzerT();
  const frame = createMemo(() => nearestFrame(props.grid, props.cursor.time));
  const profile = createMemo(() => frameProfile(props.grid, frame()) ?? []);
  const peak = createMemo(() => Math.max(...profile(), 0));
  const time = createMemo(() => props.grid.times[frame()] ?? props.cursor.time);
  const rate = createMemo(() => props.rate ?? null);
  const rateRamp = createMemo(() => (rate() ? rateScale(rate()!) : null));

  /** The structural row/cell names, localised; a payload's own label stays as data. */
  const rowLabel = () =>
    props.grid.rowLabel === "band (Hz)"
      ? t("drilldown.rowBand")
      : props.grid.rowLabel === "semitone (Hz)"
        ? t("drilldown.rowSemitone")
        : props.grid.rowLabel;
  const cellLabel = () =>
    props.grid.cellLabel === "candidate probability"
      ? t("drilldown.cellCandidate")
      : props.grid.cellLabel;

  const [card, setCard] = createSignal<HTMLDivElement>();
  /** The card's measured box, so placement knows its own height before flipping. */
  const [size, setSize] = createSignal({ width: 0, height: 0 });

  onMount(() => {
    const initialCard = card();
    if (!initialCard) return;
    const measure = () =>
      setSize({ width: initialCard.offsetWidth, height: initialCard.offsetHeight });
    measure();
    const Observer = initialCard.ownerDocument.defaultView?.ResizeObserver;
    if (!Observer) return;
    const observer = new Observer(measure);
    observer.observe(initialCard);
    onCleanup(() => observer.disconnect());
  });

  /**
   * Fixed in the card's own window: the cursor's viewport point is the plot's rect plus
   * its bbox plus the plot-relative cursor, and the card flips/clamps against the window
   * so it can never be pushed off screen.
   */
  const position = () => {
    const rect = props.u.root.getBoundingClientRect();
    const box = props.u.bbox;
    const anchor = {
      left: rect.left + box.left + props.cursor.left,
      top: rect.top + box.top + props.cursor.top,
    };
    const view = card()?.ownerDocument.defaultView ?? props.u.root.ownerDocument.defaultView;
    const viewport = {
      width: view?.innerWidth ?? rect.right,
      height: view?.innerHeight ?? rect.bottom,
    };
    const placed = placeFloating(anchor, size(), viewport);
    return { left: `${placed.left}px`, top: `${placed.top}px` };
  };

  return (
    <div ref={setCard} class="drilldown-card" style={position()} data-testid="drilldown.card">
      <div class="drilldown-card-head">
        <span class="drilldown-card-time">t {time().toFixed(3)} s</span>
      </div>

      <For each={props.values}>
        {(row) => (
          <div class="drilldown-readout">
            <span class="drilldown-readout-label">{row.label}</span>
            <span class="drilldown-readout-value">{row.value}</span>
          </div>
        )}
      </For>

      <Show when={profile().length > 0}>
        <div class="drilldown-card-caption">{cellLabel()}</div>
        <div class="drilldown-bars">
          <For each={profile()}>
            {(value) => (
              <i
                style={{
                  "--drilldown-h": `${peak() > 0 ? Math.max((value / peak()) * 100, 2) : 2}%`,
                  "--drilldown-fill": cellColor(props.scale, value),
                }}
              />
            )}
          </For>
        </div>
        <div class="drilldown-axis">
          <span>{formatRow(props.grid.rowCentres[0] ?? 0)}</span>
          <span>{rowLabel()}</span>
          <span>{formatRow(props.grid.rowCentres[props.grid.rows - 1] ?? 0)}</span>
        </div>

        <For each={strongest(profile(), TOP_ROWS)}>
          {(item) => (
            <div class="drilldown-top-row">
              <span class="drilldown-top-at">
                {formatRow(props.grid.rowCentres[item.row] ?? 0)}
              </span>
              <span class="drilldown-top-value">{props.scale.formatter(item.value)}</span>
            </div>
          )}
        </For>
      </Show>

      <Show when={rate()}>
        {(snapshot) => (
          <>
            <div class="drilldown-axis drilldown-rate-caption">
              <span>{t("drilldown.bandRate")}</span>
              <Show when={props.rateTarget}>
                <span>{t("drilldown.weight", { value: formatRow(props.rateTarget!) })}</span>
              </Show>
              <span>
                {formatRow(snapshot().rates[0])} –{" "}
                {formatRow(snapshot().rates[snapshot().rates.length - 1])}
              </span>
            </div>
            <div
              class="drilldown-rate"
              style={{ "--drilldown-rate-cols": `${snapshot().rates.length}` }}
              title={t("drilldown.rateTitle")}
            >
              <For each={snapshot().values}>
                {(value) => <i style={{ "--drilldown-fill": cellColor(rateRamp()!, value) }} />}
              </For>
            </div>
          </>
        )}
      </Show>
    </div>
  );
}

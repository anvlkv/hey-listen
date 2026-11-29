import { createMemo, createSignal, For, Show } from "solid-js";
import Readout from "../analyzer/Readout";
import { useNsT } from "../../lib/i18nT";
import CompareDeltaReadouts from "./CompareDeltaReadouts";
import { buildHeatmapImage } from "../analyzer/chartCanvas";
import type { PlotBox } from "../analyzer/chartGeometry";
import {
  formatHz,
  analyzerById,
  type AnalyzerId,
  type MatrixView as MatrixViewConfig,
} from "../../state/analyzer";
import { chartTheme } from "../../state/themes";
import { compareViewFamily } from "../../state/compare/id";
import type { CompareLiveHandle } from "../../state/compare/live";
import type { ComparisonDto, MatrixDiffDto, Span } from "../../state/compare/types";
import CompareCanvas from "./CompareCanvas";
import CompareLegend from "./CompareLegend";
import CompareSideFrame from "./CompareSideFrame";
import { compareSides } from "./sides";
import type { CompareTime } from "./time";
import {
  blitRange,
  deltaLimit,
  deltaSpan,
  divergingColor,
  gridValue,
  isSpectrogramGrid,
  sharedRange,
  type GridResult,
} from "./matrix";

type Mode = "a" | "b" | "delta";

const MODES: { id: Mode; label: string }[] = [
  { id: "a", label: "A" },
  { id: "b", label: "B" },
  { id: "delta", label: "Δ" },
];

/**
 * The **matrix / spectrogram** compare view (M25.A): a segmented **A / B / Δ** control.
 * A and B paint through the active theme's heatmap ramp (on a range shared by both, so
 * switching sides never rescales); Δ paints through a **diverging** ramp centred on
 * zero, with its legend under the readouts.
 *
 * A differing grid shows the two heatmaps side by side instead — no interpolation, and
 * no Δ. The canvas is read-only: a compare view never edits annotations or the timeline.
 */
export default function CompareMatrix(props: {
  tool: AnalyzerId;
  comparison: ComparisonDto;
  live: CompareLiveHandle;
  /** The relative display transform (M25.B). */
  time: CompareTime;
}) {
  const t = useNsT("compare");
  const [mode, setMode] = createSignal<Mode>("a");
  const family = () => compareViewFamily(props.tool);
  const spectrogram = () => family() === "spectrogram";

  /* eslint-disable solid/reactivity -- both accessors are only read inside tracked scopes */
  const sides = compareSides<GridResult>(() => props.comparison);
  /* eslint-enable solid/reactivity */
  const diff = (): MatrixDiffDto | null =>
    props.comparison.diff?.kind === "matrix" ? props.comparison.diff : null;
  const aligned = () => sides.aligned() && !!sides.resultA() && !!sides.resultB();

  /** The relative axis extent: the displayed A side's own window length. */
  const span = (): Span => ({ start: 0, end: props.time.extent() });

  /** The shared colour range, so switching A/B never changes the ramp's meaning. */
  const range = createMemo(() => {
    const a = sides.resultA();
    const b = sides.resultB();
    return a && b ? sharedRange(a, b) : null;
  });

  const imageOf = (result: GridResult | undefined) => {
    const shared = range();
    if (!result || !shared || result.frames === 0 || result.bins === 0) return null;
    const span = Math.max(shared.hi - shared.lo, 1e-3);
    return buildHeatmapImage(result.frames, result.bins, shared.lo, span, (x, row) =>
      gridValue(result, x, row),
    );
  };
  const imageA = createMemo(() => imageOf(sides.resultA()));
  const imageB = createMemo(() => imageOf(sides.resultB()));

  const deltaImage = createMemo<HTMLCanvasElement | null>(() => {
    const d = diff();
    if (!d || d.times.length === 0 || d.bins === 0) return null;
    const limit = deltaLimit(d.values);
    return buildHeatmapImage(
      d.times.length,
      d.bins,
      -limit,
      2 * limit,
      (x, row) => d.values[x * d.bins + row],
      // The image's `t` is 0…1; the ramp takes a signed −1…+1 Δ.
      (t) => divergingColor(t * 2 - 1),
      // A frame with no B counterpart is a **null** column, never a zero Δ (M25.B).
      (x) => (d.columns[x] ? 255 : 0),
    );
  });

  /** Paint one grid over its own window, at its display shift (0 = anchored). */
  const paintGrid = (
    ctx: CanvasRenderingContext2D,
    box: PlotBox,
    at: Span,
    image: HTMLCanvasElement,
    result: GridResult,
    shift = 0,
  ) => {
    blitRange(ctx, box, at, image, {
      start: shift,
      end: shift + Math.max(result.duration, 1e-9),
    });
    drawBands(ctx, box, result);
  };

  const paintDelta = (
    ctx: CanvasRenderingContext2D,
    box: PlotBox,
    at: Span,
    d: MatrixDiffDto,
    image: HTMLCanvasElement,
  ) => {
    const covered = deltaSpan(d);
    if (!covered) return;
    // The core's frame times are already on the relative (owner) axis.
    blitRange(ctx, box, at, image, { start: covered.start, end: covered.end });
    if (sides.resultA()) drawBands(ctx, box, sides.resultA()!);
  };

  /** Band labels down the left edge (Hz for a spectrogram, the tool's band labels). */
  const drawBands = (ctx: CanvasRenderingContext2D, box: PlotBox, result: GridResult) => {
    if (result.bins === 0) return;
    const config = analyzerById(props.tool).view as MatrixViewConfig;
    ctx.save();
    ctx.font = "10px Inter, sans-serif";
    ctx.fillStyle = chartTheme().axis;
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
      const band = Math.min(result.bins - 1, Math.round(frac * (result.bins - 1)));
      const y = box.y + box.height - frac * box.height;
      const label = spectrogram()
        ? formatHz(isSpectrogramGrid(result) ? (result.freqs[band] ?? 0) : 0)
        : config.formatBand(band);
      ctx.fillText(label, box.x - 6, y);
    }
    ctx.restore();
  };

  return (
    <div class="analyzer-chart compare-chart" data-testid="compare.matrix">
      <div class="analyzer-readouts">
        <CompareDeltaReadouts stats={diff()?.stats ?? null} format={formatDelta} />
        <Readout
          label={t("matrix.grid")}
          value={diff() ? `${diff()!.times.length} × ${diff()!.bins}` : "—"}
        />
        <Readout label={t("series.pairs")} value={diff() ? `${diff()!.stats.matched}` : "—"} />
        <Show when={aligned()}>
          <div class="compare-segmented" data-testid="compare.matrix.mode">
            <For each={MODES}>
              {(item) => (
                <button
                  type="button"
                  class={`compare-segment ${mode() === item.id ? "on" : ""}`}
                  aria-pressed={mode() === item.id}
                  data-testid={`compare.matrix.mode.${item.id}`}
                  onClick={() => setMode(item.id)}
                >
                  {item.label}
                </button>
              )}
            </For>
          </div>
        </Show>
      </div>

      <CompareLegend
        delta={aligned()}
        aLabel={sides.a().project ?? t("legend.thisProject")}
        bLabel={sides.b().project ?? t("legend.reference")}
        note={t("matrix.legendNote")}
      />

      <Show when={aligned() && sides.resultA() && sides.resultB()}>
        <Show
          when={mode() === "delta" ? deltaImage() : mode() === "a" ? imageA() : imageB()}
          fallback={
            <div class="analyzer-empty">
              {mode() === "delta" ? t("matrix.noDelta") : t("matrix.noValues")}
            </div>
          }
        >
          <CompareCanvas
            span={span}
            live={props.live}
            time={props.time}
            paint={(ctx, box, at) => {
              const d = diff();
              const image =
                mode() === "delta" ? deltaImage() : mode() === "a" ? imageA() : imageB();
              if (!image) return;
              if (mode() === "delta" && d) paintDelta(ctx, box, at, d, image);
              else {
                const result = mode() === "a" ? sides.resultA() : sides.resultB();
                if (result) {
                  // A is anchored; B is shifted by the fine-tune δ.
                  const shift = mode() === "a" ? 0 : props.time.shiftB();
                  paintGrid(ctx, box, at, image, result, shift);
                }
              }
            }}
          />
        </Show>
        <Show when={mode() === "delta" && diff()}>
          <div class="compare-diverging-legend" data-testid="compare.matrix.legend">
            <span>−{formatLimit(deltaLimit(diff()!.values))}</span>
            <div
              class="compare-diverging-ramp"
              style={{
                background: `linear-gradient(90deg, ${chartTheme().compareA}, ${
                  chartTheme().spectroBackground
                }, ${chartTheme().compareB})`,
              }}
            />
            <span>+{formatLimit(deltaLimit(diff()!.values))}</span>
            <span class="compare-diverging-note">{t("matrix.bMinusA")}</span>
          </div>
        </Show>
      </Show>

      <Show when={!aligned()}>
        <div class="compare-side-by-side" data-testid="compare.matrix.side">
          <div class="compare-side-note">{t("matrix.gridsDiffer")}</div>
          <GridSide
            label="A"
            result={sides.resultA()}
            live={props.live}
            time={props.time}
            paintGrid={paintGrid}
            image={imageA()}
          />
          <GridSide
            label="B"
            result={sides.resultB()}
            live={props.live}
            time={props.time}
            paintGrid={paintGrid}
            image={imageB()}
          />
        </div>
      </Show>
    </div>
  );
}

/** One side's own heatmap, used when the grids differ (never interpolated). */
function GridSide(props: {
  label: string;
  result: GridResult | undefined;
  image: HTMLCanvasElement | null;
  live: CompareLiveHandle;
  time: CompareTime;
  paintGrid: (
    ctx: CanvasRenderingContext2D,
    box: PlotBox,
    at: Span,
    image: HTMLCanvasElement,
    result: GridResult,
    shift?: number,
  ) => void;
}) {
  const t = useNsT("compare");
  /** Each side's own plot starts at its window: the relative span is 0…duration. */
  const span = (): Span => ({ start: 0, end: props.result?.duration ?? 0 });
  return (
    <CompareSideFrame
      label={props.label}
      when={props.result && props.image}
      empty={t("matrix.noGrid")}
    >
      <CompareCanvas
        span={span}
        live={props.live}
        time={props.time}
        paint={(ctx, box, at) => {
          if (props.image && props.result) {
            props.paintGrid(ctx, box, at, props.image, props.result);
          }
        }}
      />
    </CompareSideFrame>
  );
}

function formatDelta(value: number | null | undefined): string {
  return value == null ? "—" : `${value >= 0 ? "+" : ""}${value.toFixed(2)}`;
}

function formatLimit(value: number): string {
  return value >= 10 ? value.toFixed(0) : value.toFixed(1);
}

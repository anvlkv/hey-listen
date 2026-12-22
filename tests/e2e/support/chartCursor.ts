/**
 * Chart cursor helpers (M50.E): hover a uPlot series chart at a source time derived
 * from the captured result's own time axis, and read the cursor's x readout.
 *
 * Gives a frontend-visible time-axis check: if the UI relabels or rebases the series
 * times, the tooltip's absolute source seconds disagree with the direct result/time axis.
 */
import { analyzerPanel } from "./selectors.ts";
import { count, textOf } from "./dom.ts";

/** Dispatch pointermove + mousemove at a fractional position over a uPlot `.u-over`. */
export async function hoverChartAtFraction(selector: string, fx: number, fy = 0.4): Promise<void> {
  await browser.execute(
    (sel: string, rx: number, ry: number) => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el) throw new Error(`hoverChartAtFraction: no element for ${sel}`);
      const rect = el.getBoundingClientRect();
      const x = rect.left + rect.width * rx;
      const y = rect.top + rect.height * ry;
      for (const type of ["pointermove", "mousemove"]) {
        el.dispatchEvent(
          new MouseEvent(type, {
            bubbles: true,
            cancelable: true,
            composed: true,
            clientX: x,
            clientY: y,
          }),
        );
      }
    },
    selector,
    fx,
    fy,
  );
  await browser.pause(150);
}

/** The `.u-over` plot box width in CSS px. */
export async function chartPlotWidth(id: string): Promise<number> {
  return (await browser.execute(
    (sel: string) => {
      return document.querySelector(sel)?.getBoundingClientRect().width ?? 0;
    },
    `${analyzerPanel(id)} .u-over`,
  )) as number;
}

/** The tooltip's x readout (`t 0.505 s`) parsed to seconds, or null when absent. */
export async function chartTooltipTime(): Promise<number | null> {
  const text = await textOf(".chart-tooltip-x");
  if (!text.trim()) return null;
  const match = text.match(/(-?\d+(?:\.\d+)?)\s*s/);
  return match ? Number(match[1]) : null;
}

export interface SeriesHoverResult {
  x: number;
  fraction: number;
  xMin: number;
  xMax: number;
  pixelResolution: number;
}

/**
 * Hover a series chart at `targetTime` on the time axis `times` (the captured result's
 * own `result.times`), returning the tooltip's displayed time and this chart's pixel
 * resolution. The caller compares the displayed time with the expected absolute source
 * time within `pixelResolution`.
 */
export async function hoverSeriesChartAtTime(
  id: string,
  targetTime: number,
  times: number[],
  fy = 0.4,
): Promise<{ time: number | null; hover: SeriesHoverResult }> {
  if (times.length < 2) throw new Error(`hoverSeriesChartAtTime: ${id} has fewer than 2 times`);
  const xMin = times[0];
  const xMax = times[times.length - 1];
  const span = Math.max(1e-9, xMax - xMin);
  const fraction = Math.min(1, Math.max(0, (targetTime - xMin) / span));
  const selector = `${analyzerPanel(id)} .u-over`;
  await browser.waitUntil(async () => (await count(selector)) > 0, {
    timeoutMsg: `the series chart "${id}" has no .u-over surface`,
  });
  const width = await chartPlotWidth(id);
  await hoverChartAtFraction(selector, fraction, fy);
  let time: number | null = null;
  await browser.waitUntil(
    async () => {
      time = await chartTooltipTime();
      return time != null;
    },
    { timeoutMsg: `the series chart "${id}" showed no cursor time readout` },
  );
  const x = xMin + fraction * span;
  return {
    time,
    hover: {
      x,
      fraction,
      xMin,
      xMax,
      pixelResolution: width > 0 ? span / width : Number.POSITIVE_INFINITY,
    },
  };
}

/**
 * Assert the chart cursor resolves `targetTime` (source seconds) within the chart's own
 * pixel resolution: two pixels over its time axis plus the tooltip's 3-decimal format.
 */
export async function assertChartHoverAtTime(
  id: string,
  targetTime: number,
  times: number[],
): Promise<void> {
  const hovered = await hoverSeriesChartAtTime(id, targetTime, times);
  if (hovered.time == null) throw new Error(`the "${id}" chart showed no cursor time`);
  const tolerance = 2 * hovered.hover.pixelResolution + 0.001;
  if (Math.abs(hovered.time - targetTime) > tolerance) {
    throw new Error(
      `"${id}" chart cursor at ${hovered.time} s != ${targetTime} s ` +
        `(tolerance ${tolerance} s = two chart pixels + tooltip rounding)`,
    );
  }
}

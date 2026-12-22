/**
 * Timeline E2E helpers (M8).
 *
 * The analysis-window handles (start / end), the whole-window move bar and the annotation
 * lane are drawn on the Timeline **canvas**, not the DOM, so they are addressed by
 * their known canvas position rather than a selector — which is why every suite that
 * moves the window shares this helper instead of copying the geometry. See
 */
import { SEL } from "./selectors.ts";

/** `PLOT_PAD` / `RULER_H` / `RAIL_W` — mirrors `src/components/timeline/constants.ts`. */
export const PLOT_PAD = 12;
export const RULER_H = 22;
export const RAIL_W = 48;
/** The move handle's hit band and a grab point clear of `HANDLE_HIT` (14 px). */
const MOVE_HIT = 18;
const MOVE_GRAB_INSET = 24;

/** What to grab on the Timeline canvas: an edge handle or the window's move bar. */
type TimelineGrab = "start" | "end" | "move";

/**
 * Drag one Timeline target by `dx` pixels, delivering the movement as `moves` pointer
 * moves inside **one** gesture. A handle is anchored at the plot's padded edge; the
 * move bar just inside the window's start edge, so the window must start at the plot's
 * left edge (pull the end in first to leave room). W3C pointer actions don't reliably
 * reach the system WebView, so the Pointer Events are dispatched directly — the app's
 * real handlers still run. It then waits for the window change to settle, because the
 * readout is asserted straight after in several suites.
 */
async function dragTimeline(grab: TimelineGrab, dx: number, moves: number): Promise<void> {
  await browser.execute(
    (
      sel: string,
      target: string,
      offset: number,
      steps: number,
      pad: number,
      ruler: number,
      hit: number,
      inset: number,
    ) => {
      const canvas = document.querySelector(sel) as HTMLCanvasElement | null;
      if (!canvas) throw new Error("dragTimeline: no timeline canvas");
      const rect = canvas.getBoundingClientRect();
      const x =
        target === "start"
          ? rect.left + pad
          : target === "end"
            ? rect.right - pad
            : rect.left + pad + inset;
      const y = target === "move" ? rect.top + ruler + hit / 2 : rect.top + rect.height / 2;
      const fire = (type: string, cx: number, buttons: number) =>
        canvas.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            composed: true,
            clientX: cx,
            clientY: y,
            pointerId: 1,
            pointerType: "mouse",
            isPrimary: true,
            buttons,
          }),
        );
      fire("pointerdown", x, 1);
      for (let i = 1; i <= steps; i++) fire("pointermove", x + (offset * i) / steps, 1);
      fire("pointerup", x + offset, 0);
    },
    SEL.timelineCanvas,
    grab,
    dx,
    moves,
    PLOT_PAD,
    RULER_H,
    MOVE_HIT,
    // `HANDLE_HIT` is 14 px, so grabbing 24 px in clears both edge handles.
    MOVE_GRAB_INSET,
  );
  await browser.pause(250);
}

/** Drag one of the Timeline's analysis-window handles (`start` / `end`) by `dx` px. */
export async function dragTimelineHandle(
  which: "start" | "end",
  dx: number,
  moves = 1,
): Promise<void> {
  await dragTimeline(which, dx, moves);
}

/** Drag the whole analysis window by its top move bar (keeping its width). */
export async function dragTimelineWindow(dx: number, moves = 1): Promise<void> {
  await dragTimeline("move", dx, moves);
}

/** The Timeline canvas' client box plus the plotted x range inside it. */
export interface TimelineGeometry {
  left: number;
  top: number;
  width: number;
  height: number;
  plotLeft: number;
  plotWidth: number;
}

/** Options for mapping a source time to a Timeline pointer position. */
export interface TimelinePointerOptions {
  duration: number;
  /** Lanes shown: 2+ draws the channel rail, narrowing the plot. */
  lanes?: number;
  /** Visible source-seconds range (defaults to the whole source). */
  viewStart?: number;
  viewEnd?: number;
}

/** Read the Timeline canvas' current client box (no element handles inside polls). */
export async function timelineCanvasRect(): Promise<{
  left: number;
  top: number;
  width: number;
  height: number;
}> {
  return (await browser.execute((sel: string) => {
    const canvas = document.querySelector(sel) as HTMLCanvasElement | null;
    if (!canvas) throw new Error("timelineCanvasRect: no timeline canvas");
    const rect = canvas.getBoundingClientRect();
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  }, SEL.timelineCanvas)) as { left: number; top: number; width: number; height: number };
}

/** Compute the plotted x range for a canvas box and lane count. */
export function timelineGeometry(
  rect: { left: number; top: number; width: number; height: number },
  lanes = 1,
): TimelineGeometry {
  const rail = lanes > 1 ? RAIL_W : 0;
  return {
    ...rect,
    plotLeft: PLOT_PAD + rail,
    plotWidth: Math.max(1, rect.width - PLOT_PAD * 2 - rail),
  };
}

/** The client x for a source time under the current view/geometry. */
export function timelineClientXForTime(
  geo: TimelineGeometry,
  time: number,
  opts: TimelinePointerOptions,
): number {
  const viewStart = opts.viewStart ?? 0;
  const viewEnd = opts.viewEnd ?? opts.duration;
  const span = Math.max(1e-9, viewEnd - viewStart);
  return geo.left + geo.plotLeft + ((time - viewStart) / span) * geo.plotWidth;
}

/** Resolve a source time to a client point on the Timeline canvas. */
export async function timelinePointForTime(
  time: number,
  opts: TimelinePointerOptions,
): Promise<{ x: number; y: number; geo: TimelineGeometry }> {
  const geo = timelineGeometry(await timelineCanvasRect(), opts.lanes ?? 1);
  return { x: timelineClientXForTime(geo, time, opts), y: geo.top + RULER_H / 2, geo };
}

/**
 * Seek the Timeline transport playhead at `time` with a ruler click (the app's real
 * pointerdown/pointerup path, dispatched in-page). The view must cover the whole source
 * for the geometry to be deterministic; callers reset it with `wholeSourceWindow`.
 */
export async function seekTimelineAtTime(
  time: number,
  opts: TimelinePointerOptions,
): Promise<void> {
  const point = await timelinePointForTime(time, opts);
  await browser.execute(
    (sel: string, clientX: number, clientY: number) => {
      const canvas = document.querySelector(sel) as HTMLCanvasElement | null;
      if (!canvas) throw new Error("seekTimelineAtTime: no timeline canvas");
      const at = {
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX,
        clientY,
        pointerId: 1,
        pointerType: "mouse",
        isPrimary: true,
      };
      canvas.dispatchEvent(new PointerEvent("pointerdown", { ...at, button: 0, buttons: 1 }));
      canvas.dispatchEvent(new PointerEvent("pointerup", { ...at, button: 0, buttons: 0 }));
    },
    SEL.timelineCanvas,
    point.x,
    point.y,
  );
}

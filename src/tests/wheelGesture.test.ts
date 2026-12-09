import { afterEach, expect, it, vi } from "vitest";
import {
  WHEEL_FALLBACK_MS,
  WHEEL_LINE_PX,
  WHEEL_PAGE_PX,
  WHEEL_ZOOM_CLAMP_PX,
  WHEEL_ZOOM_RATE,
  createWheelGesture,
  wheelIntent,
  wheelPixels,
  wheelZoomFactor,
  type WheelGesture,
} from "../lib/wheelGesture";

/**
 * Unit checks for the shared wheel/trackpad gesture math (`src/lib/wheelGesture.ts`),
 * runnable without a browser or Tauri:
 *
 * ```sh
 * npm run test:unit
 * ```
 *
 * Covers the pure half of the M23 contract: `deltaMode` is normalized to pixels, a plain
 * vertical wheel zooms (a mouse needs no modifier) while a horizontal-dominant gesture or
 * `Shift` + vertical pans, and the zoom factor is a clamped exponential rather than a
 * fixed step.
 */

it("normalizes every deltaMode to CSS pixels", () => {
  expect(wheelPixels({ deltaX: 3, deltaY: -4, deltaMode: 0 })).toEqual({ x: 3, y: -4 });
  expect(wheelPixels({ deltaX: 0, deltaY: 1, deltaMode: 1 })).toEqual({ x: 0, y: WHEEL_LINE_PX });
  expect(wheelPixels({ deltaX: 0, deltaY: 1, deltaMode: 2 })).toEqual({
    x: 0,
    y: WHEEL_PAGE_PX,
  });
});

it("zooms a vertical wheel and pans a horizontal or Shift gesture", () => {
  const vertical = { x: 0, y: -30 };
  const horizontal = { x: 40, y: -10 };
  // A plain vertical wheel zooms, so a mouse user needs no modifier.
  expect(wheelIntent(vertical, false, false)).toBe("zoom");
  // Shift + vertical pans (a trackpad's two-finger scroll).
  expect(wheelIntent(vertical, true, false)).toBe("pan");
  // A horizontal swipe is always a pan, even with Ctrl/⌘ held.
  expect(wheelIntent(horizontal, false, false)).toBe("pan");
  expect(wheelIntent(horizontal, false, true)).toBe("pan");
  // A pinch zooms, and wins over Shift so a 2-D chart keeps its frequency-axis zoom.
  expect(wheelIntent(vertical, false, true)).toBe("zoom");
  expect(wheelIntent(vertical, true, true)).toBe("zoom");
});

it("scales the zoom exponentially and clamps a runaway delta", () => {
  expect(wheelZoomFactor(0)).toBe(1);
  // A 100 px pinch zooms in by ~1.22×; scrolling the other way zooms out by the reciprocal.
  expect(wheelZoomFactor(100)).toBeCloseTo(Math.exp(100 * WHEEL_ZOOM_RATE), 10);
  expect(wheelZoomFactor(-100)).toBeCloseTo(1 / Math.exp(100 * WHEEL_ZOOM_RATE), 10);
  // Past the clamp, a bigger delta cannot zoom harder.
  expect(wheelZoomFactor(WHEEL_ZOOM_CLAMP_PX * 10)).toBe(wheelZoomFactor(WHEEL_ZOOM_CLAMP_PX));
  expect(wheelZoomFactor(-WHEEL_ZOOM_CLAMP_PX * 10)).toBe(wheelZoomFactor(-WHEEL_ZOOM_CLAMP_PX));
});

/** A minimal vertical `wheel` event for the stateful wrapper (plain object, no DOM). */
function wheelEvent(deltaY: number): WheelEvent {
  return {
    deltaX: 0,
    deltaY,
    deltaMode: 0,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    clientX: 10,
    clientY: 20,
    preventDefault() {},
  } as unknown as WheelEvent;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("lands a burst even when no frame ever comes (an occluded window)", () => {
  // WebKit suspends requestAnimationFrame for an occluded window (the norm under E2E/CI),
  // so the frame must not be the only flush: the timer lands the latest burst.
  vi.useFakeTimers();
  vi.stubGlobal("requestAnimationFrame", () => 1);
  const applied: WheelGesture[] = [];
  let now = 0;
  vi.stubGlobal("performance", { now: () => now });
  const gesture = createWheelGesture({ apply: (g) => applied.push(g) });

  gesture.wheel(wheelEvent(-30));
  expect(applied).toEqual([]);
  now += WHEEL_FALLBACK_MS;
  vi.advanceTimersByTime(WHEEL_FALLBACK_MS);
  expect(applied).toHaveLength(1);
  expect(applied[0]).toMatchObject({ kind: "zoom" });
});

it("flushes one frame's burst once, cancelling the fallback timer", () => {
  vi.useFakeTimers();
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    frames.push(cb);
    return frames.length;
  });
  const applied: WheelGesture[] = [];
  vi.stubGlobal("performance", { now: () => 0 });
  const gesture = createWheelGesture({ apply: (g) => applied.push(g) });

  gesture.wheel(wheelEvent(-10));
  gesture.wheel(wheelEvent(-10));
  // One frame per burst, not one per event.
  expect(frames).toHaveLength(1);
  frames.pop()!(0);
  expect(applied).toHaveLength(1);
  // The frame won; the fallback timer finds nothing left to land.
  vi.advanceTimersByTime(WHEEL_FALLBACK_MS);
  expect(applied).toHaveLength(1);
});

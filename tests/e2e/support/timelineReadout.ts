/**
 * Shared Timeline readout parsers + window/seek helpers (M50.E).
 *
 * The Timeline displays source seconds as `m:ss.ss` (10 ms display precision) in
 * `.timeline-readout` and `timeline.position`. This module is the one parser the new
 * correctness specs use — existing per-spec copies are left untouched.
 */
import { SEL } from "./selectors.ts";
import { click, count, textOf } from "./dom.ts";
import { timelineReadoutText } from "./source.ts";
import {
  clickMenuItem,
  closeWindowPopover,
  openTimelineMenu,
  setInputValue,
} from "./timelinePrecision.ts";

/** The Timeline's display resolution: `m:ss.ss` rounds to the nearest 10 ms. */
export const TIMELINE_READOUT_PRECISION = 0.01;

/** Every `m:ss.ss` clock value in a text, in seconds. */
export function parseClockTimes(text: string): number[] {
  const times: number[] = [];
  for (const match of text.matchAll(/(\d+):(\d{2}\.\d{2})/g)) {
    times.push(Number(match[1]) * 60 + Number(match[2]));
  }
  return times;
}

export interface TimelineReadout {
  /** The analysis window `[start, end]` in source seconds. */
  window: [number, number] | null;
  /** The window's displayed Δ duration, if present. */
  windowDuration: number | null;
  /** The transport playhead displayed after the window, if present. */
  position: number | null;
  /** The source duration shown after the playhead, if present. */
  sourceDuration: number | null;
}

/** Parse the full `.timeline-readout` text (`start – end Δ duration position / source`). */
export function parseTimelineReadout(text: string): TimelineReadout {
  const times = parseClockTimes(text);
  return {
    window: times.length >= 2 ? [times[0], times[1]] : null,
    windowDuration: times.length >= 3 ? times[2] : null,
    position: times.length >= 4 ? times[3] : null,
    sourceDuration: times.length >= 5 ? times[4] : null,
  };
}

/** Parse `timeline.position` (`position / sourceDuration`). */
export function parseTimelinePosition(text: string): {
  position: number | null;
  sourceDuration: number | null;
} {
  const times = parseClockTimes(text);
  return {
    position: times.length >= 1 ? times[0] : null,
    sourceDuration: times.length >= 2 ? times[1] : null,
  };
}

/** Read and parse `.timeline-readout`. */
export async function timelineReadout(): Promise<TimelineReadout> {
  return parseTimelineReadout(await timelineReadoutText());
}

/** Read and parse `timeline.position`. */
export async function timelinePosition(): Promise<{
  position: number | null;
  sourceDuration: number | null;
}> {
  return parseTimelinePosition(await textOf(SEL.timelinePosition));
}

/** The current source duration from the position readout. */
export async function timelineSourceDuration(): Promise<number> {
  const parsed = await timelinePosition();
  if (parsed.sourceDuration == null) throw new Error("the timeline shows no source duration");
  return parsed.sourceDuration;
}

/** Restore the whole-source analysis window through the Timeline context menu. */
export async function wholeSourceWindow(): Promise<void> {
  const duration = await timelineSourceDuration();
  await openTimelineMenu();
  await clickMenuItem(SEL.timelineMenuWhole);
  await browser.waitUntil(
    async () => {
      const span = (await timelineReadout()).window;
      return (
        span != null &&
        Math.abs(span[0]) <= TIMELINE_READOUT_PRECISION &&
        Math.abs(span[1] - duration) <= TIMELINE_READOUT_PRECISION
      );
    },
    { timeoutMsg: "the window did not return to the whole source" },
  );
}

/**
 * Set the analysis window through the numeric Window fields (Start then End), commit
 * each with Enter, dismiss the popover, and wait for the displayed window to agree.
 */
export async function setWindowThroughFields(start: number, end: number): Promise<void> {
  await click(SEL.timelineWindowEdit);
  await browser.waitUntil(async () => (await count(SEL.windowEnd)) > 0, {
    timeoutMsg: "the numeric window popover did not open",
  });
  await setInputValue(SEL.windowStart, String(start));
  await setInputValue(SEL.windowEnd, String(end));
  await closeWindowPopover();
  await browser.waitUntil(
    async () => {
      const span = (await timelineReadout()).window;
      return (
        span != null &&
        Math.abs(span[0] - start) <= TIMELINE_READOUT_PRECISION &&
        Math.abs(span[1] - end) <= TIMELINE_READOUT_PRECISION
      );
    },
    { timeoutMsg: `the window did not commit to ${start}–${end} s` },
  );
}

/** Assert the captured request window equals the Timeline's displayed window. */
export async function assertTimelineWindowMatchesRequest(request: {
  start: number;
  end: number;
}): Promise<void> {
  const span = (await timelineReadout()).window;
  if (span == null) throw new Error("the timeline shows no window readout");
  if (Math.abs(span[0] - request.start) > TIMELINE_READOUT_PRECISION) {
    throw new Error(
      `Timeline window start ${span[0]} != request.start ${request.start} ` +
        `(tolerance ${TIMELINE_READOUT_PRECISION} s display precision)`,
    );
  }
  if (Math.abs(span[1] - request.end) > TIMELINE_READOUT_PRECISION) {
    throw new Error(
      `Timeline window end ${span[1]} != request.end ${request.end} ` +
        `(tolerance ${TIMELINE_READOUT_PRECISION} s display precision)`,
    );
  }
}

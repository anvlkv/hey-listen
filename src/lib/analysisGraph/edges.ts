import type { Axis } from "../../bindings/Axis";
import type { Family } from "../../bindings/Family";
import type { ChartTheme } from "../themeFile";

/**
 * Analysis edge visuals (M48.E.5): **color = Family**, **pattern = Axis**.
 * Thickness is deliberately not a type channel (it already means data volume
 * everywhere). The legend is the same projection of these two maps.
 */

export const FAMILY_ORDER: Family[] = [
  "series",
  "spectrum",
  "spectrogram",
  "matrix",
  "events",
  "notes",
  "scalar",
];

export const AXIS_ORDER: Axis[] = [
  "time",
  "frequency",
  "band",
  "channel",
  "bin",
  "index",
  "scalar",
];

/** The stroke color for a result `Family` from the active chart palette. */
export function familyColor(family: Family | null | undefined, theme: ChartTheme): string {
  switch (family) {
    case "series":
      return theme.series;
    case "spectrum":
      return theme.seriesMax;
    case "spectrogram":
      return theme.overlayRolloff;
    case "matrix":
      return theme.compareDelta;
    case "events":
      return theme.markerBeat;
    case "notes":
      return theme.annotation;
    case "scalar":
      return theme.reference;
    default:
      return theme.axis;
  }
}

/** The SVG `stroke-dasharray` for a dimension `Axis` (solid for `time`). */
export function axisDash(axis: Axis | null | undefined): string | undefined {
  switch (axis) {
    case "time":
      return undefined;
    case "frequency":
      return "8 4";
    case "band":
      return "2 4";
    case "channel":
      return "10 4 2 4";
    case "bin":
      return "1 3";
    case "index":
      return "6 2";
    case "scalar":
      return "4 4";
    default:
      return undefined;
  }
}

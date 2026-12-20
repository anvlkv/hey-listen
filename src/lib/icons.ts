import type { AnalyzerView } from "../state/analyzer";
import type { AnalyzerSection } from "../state/analyzer/types";

/**
 * The icon registry — a curated subset of **Font Awesome 7 Free (Solid)**.
 *
 * The glyphs ship in one bundled OTF (`public/fonts/fontawesome/`); each entry here
 * is the icon's Unicode code point (hex, no `\`). [`Icon`](../components/Icon.tsx)
 * renders the character with the `.fa` font (see `src/icons.css`), so this map is the
 * single source of truth — the CSS only needs `content: attr(data-icon)`.
 *
 * Keep the set curated (only what the UI uses) so dead glyphs don't accumulate.
 * Font Awesome Free: fonts SIL OFL 1.1, icons CC BY 4.0, code MIT — see the About
 * dialog.
 */
export const ICON_GLYPHS = {
  // --- Toolbar / chrome -------------------------------------------------------
  sliders: "f1de",
  filter: "f0b0",
  plug: "f1e6",
  robot: "f544",
  comments: "f086",
  "clock-rotate-left": "f1da",
  "paper-plane": "f1d8",
  "circle-question": "f059",
  "circle-half-stroke": "f042",
  sun: "f185",
  moon: "f186",
  minus: "f068",
  plus: "2b",
  xmark: "f00d",
  // --- Source / transport -----------------------------------------------------
  "folder-open": "f07c",
  "wand-magic-sparkles": "e2ca",
  "arrows-rotate": "f021",
  "backward-fast": "f049",
  "record-vinyl": "f8d9",
  "circle-play": "f144",
  "circle-pause": "f28b",
  play: "f04b",
  pause: "f04c",
  stop: "f04d",
  loop: "f363",
  "volume-high": "f028",
  // --- Graph editors / charts -------------------------------------------------
  trash: "f1f8",
  "angle-down": "f107",
  "angle-left": "f104",
  "angle-right": "f105",
  "chevron-down": "f078",
  "chevron-up": "f077",
  // Timeline window: the numeric-edit trigger and its history pair (D-05). The history
  // arrows are deliberately *not* chevrons — the trigger is a chevron, so a row of three
  // chevrons read as one control.
  "pen-to-square": "f044",
  "arrow-left": "f060",
  "arrow-right": "f061",
  pencil: "f303",
  "arrows-left-right-to-line": "e4ba",
  "code-compare": "e13a",
  "arrow-up-right-from-square": "f08e",
  expand: "f065",
  "magnifying-glass": "f002",
  "magnifying-glass-plus": "f00e",
  "magnifying-glass-minus": "f010",
  crosshairs: "f05b",
  "diagram-project": "f542",
  // --- Theme actions ----------------------------------------------------------
  copy: "f0c5",
  check: "f00c",
  "annotation-sticky": "f249",
  "file-import": "f56f",
  "file-export": "f56e",
  // --- Attribution ------------------------------------------------------------
  "font-awesome": "f2b4",
  link: "f0c1",
  // --- Activity bar / sidebar sections -----------------------------------------
  clock: "f017",
  signal: "f012",
  music: "f001",
  drum: "f569",
  "ear-listen": "f2a2",
  // --- Chart types (see [`VIEW_ICONS`]) ---------------------------------------
  "chart-line": "f201",
  "chart-area": "f1fe",
  "wave-square": "f83e",
  "table-cells": "f00a",
  "table-list": "f00b",
} as const;

/** A registered icon name. */
export type IconName = keyof typeof ICON_GLYPHS;

/**
 * The chart-type icon for an analyzer, keyed by its **view kind** (`state/analyzer/`)
 * — a plain reflection of how the result is drawn, so two tools of the same chart
 * type share an icon.
 */
export const VIEW_ICONS: Record<AnalyzerView["kind"], IconName> = {
  /** Time-domain envelope. */
  waveform: "wave-square",
  /** A line/points track against time. */
  series: "chart-line",
  /** Magnitude against frequency (a line plot). */
  spectrum: "chart-line",
  /** A filled envelope with event markers. */
  rhythm: "chart-area",
  /** A frame × band heatmap (mel / MFCC / chroma / contrast). */
  matrix: "table-cells",
  /** A time × frequency heatmap. */
  spectrogram: "table-cells",
  /** A grid of numeric readouts, not a chart. */
  readouts: "table-list",
  /** A per-note table (M18). */
  noteMetrics: "table-list",
  /** Two spectra against a modulation-rate axis (M20). */
  modulation: "chart-line",
  /** A filled sone curve over time (M27). */
  loudness: "chart-area",
  /** A spectrum with threshold overlays (M30). */
  masking: "chart-line",
};

/** The icon for the graph editors (a Sidebar row). */
export const GRAPH_ICONS: Record<"filter" | "synth" | "analysis", IconName> = {
  filter: "filter",
  synth: "wand-magic-sparkles",
  analysis: "diagram-project",
};

/**
 * The icon for each Sidebar section, shown in the vertical activity bar. Keyed by the
 * generated `AnalyzerSection` so adding a section (e.g. `perception`) is a compile
 * error until an icon is chosen — the same guard `VIEW_ICONS` gives the view kinds.
 */
export const SECTION_ICONS: Record<AnalyzerSection, IconName> = {
  time: "clock",
  spectral: "signal",
  pitch: "music",
  rhythm: "drum",
  loudness: "volume-high",
  perception: "ear-listen",
};

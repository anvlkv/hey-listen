/**
 * The film's edit: scene boundaries, camera moves, the lower third and the timetable.
 *
 * Times are film seconds from story-assets/SCENARIO.md §6; frames are scene-local at
 * 30 fps. Camera `focus` is normalized app space (0-1), `scale` is the push-in amount.
 * Adjacent scenes repeat the outgoing value where the scenario asks for a continuous
 * dissolve (S2 -> S3, S10 -> S11); every other cut cross-dissolves over `CUT_FRAMES`,
 * so the montage moves like one continuous surface rather than a slideshow of states.
 */

import {dissolveSource} from "./manifest";

/** A logged interaction or a state the scene achieves, on the scene's own clock. */
export type Beat = {
  atSec: number;
  kind: "interaction" | "success";
  label: string;
};

export type SceneSpec = {
  id: string;
  fromSec: number;
  toSec: number;
  /** Shot shown after any outgoing dissolve. */
  shot: string;
  /** Seconds into the scene where the burst starts (after a dissolve). */
  burstOffsetSec?: number;
  /** Frame of `shot` held underneath while the scene fades in. */
  outgoing?: {shot: string; fadeFrames: number};
  scale: [frame: number, value: number][];
  focus: [frame: number, x: number, y: number][];
  cursor?: boolean;
  /** The landing section this beat belongs to — the lower third's kicker. */
  kicker: string;
  /** The one line the lower third explains. Omitted on the loop-closing beat, which is too
   * short to read and must return to frame 0's captionless frame. */
  caption?: string;
  /** The manual's chords that belong to this beat. */
  shortcuts?: string[];
  /** The recorded rect this beat is about: the spotlight's subject. */
  subject?: string;
  /** The scene's timetable: a click ripple per interaction, a pulse per success. */
  beats?: Beat[];
};

/** Length of the cross-dissolve into a scene whose pair is not theme-only. */
const CUT_FRAMES = 8;

const RAW_SCENES: SceneSpec[] = [
  {
    id: "S1",
    fromSec: 0,
    toSec: 3,
    shot: "01-timeline-zoom",
    kicker: "Sources",
    caption:
      "One recording, one window. The Timeline holds the whole track; the loop plays the part you framed.",
    shortcuts: ["Z", "0"],
    subject: "timeline.canvas",
    beats: [
      {atSec: 1.1, kind: "interaction", label: "zoom the Timeline"},
      {atSec: 2.5, kind: "success", label: "the loop is in view"},
    ],
    scale: [
      [0, 1],
      [6, 1.03],
      [40, 1.46],
      [58, 1.48],
      [76, 1.22],
      [90, 1.16],
    ],
    focus: [
      [0, 0.5, 0.478],
      [26, 0.5, 0.68],
      [58, 0.5, 0.75],
      [76, 0.47, 0.68],
      [90, 0.47, 0.64],
    ],
  },
  {
    id: "S2",
    fromSec: 3,
    toSec: 6.8,
    shot: "02-centroid-dark",
    kicker: "Analysis",
    caption:
      "The agent reads the spectral centroid and pins the loop where the music goes quiet — the quiet lulls are the seam.",
    shortcuts: ["N"],
    subject: "analyzer.spectralCentroid.canvas",
    beats: [{atSec: 0.8, kind: "interaction", label: "sweep the centroid"}],
    scale: [
      [0, 1.18],
      [10, 1.12],
      [70, 1.1],
      [114, 1.22],
    ],
    focus: [
      [0, 0.47, 0.66],
      [30, 0.45, 0.44],
      [114, 0.43, 0.4],
    ],
    cursor: true,
  },
  {
    id: "S3",
    fromSec: 6.8,
    toSec: 10.85,
    shot: "03-centroid-light",
    kicker: "Themes",
    caption:
      "The same chart in the light theme: the palette changes; the measurement does not.",
    shortcuts: ["E"],
    subject: "analyzer.spectralCentroid.canvas",
    beats: [{atSec: 1.5, kind: "success", label: "light theme"}],
    burstOffsetSec: 0.4,
    outgoing: {
      shot: dissolveSource("03-centroid-light") ?? "02-centroid-dark",
      fadeFrames: 12,
    },
    scale: [
      [0, 1.22],
      [14, 1.18],
      [60, 1.24],
      [122, 1.3],
    ],
    focus: [
      [0, 0.43, 0.4],
      [122, 0.45, 0.42],
    ],
    cursor: true,
  },
  {
    id: "S4",
    fromSec: 10.85,
    toSec: 13.6,
    shot: "04-centroid-dip-light",
    kicker: "Analysis",
    caption:
      "Then the plunge — the loop's darkest point, where the music drops to its lowest register.",
    shortcuts: ["N"],
    subject: "analyzer.spectralCentroid.canvas",
    beats: [{atSec: 1.3, kind: "interaction", label: "sweep the plunge"}],
    scale: [
      [0, 1.3],
      [12, 1.2],
      [82, 1.28],
    ],
    focus: [
      [0, 0.45, 0.42],
      [82, 0.47, 0.46],
    ],
    cursor: true,
  },
  {
    id: "S5",
    fromSec: 13.6,
    toSec: 16.2,
    shot: "05-chromagram-light",
    kicker: "Analysis",
    caption: "A chromagram checks the harmony across the seam, so the join never changes key.",
    subject: "analyzer.chromagram.canvas",
    beats: [{atSec: 0.9, kind: "interaction", label: "cross the chroma bands"}],
    scale: [
      [0, 1.28],
      [12, 1.18],
      [78, 1.3],
    ],
    focus: [
      [0, 0.47, 0.46],
      [78, 0.5, 0.5],
    ],
    cursor: true,
  },
  {
    id: "S6",
    fromSec: 16.2,
    toSec: 19.6,
    shot: "06-roughness-light",
    kicker: "Analysis",
    caption:
      "Roughness peaks at the most restless moment; hover opens the band-by-rate drill-down.",
    subject: "drilldown.card",
    beats: [
      {atSec: 1.5, kind: "interaction", label: "hover the drill-down"},
      {atSec: 1.9, kind: "success", label: "every band, every rate"},
    ],
    scale: [
      [0, 1.3],
      [24, 1.16],
      [60, 1.18],
      [92, 1.62],
      [102, 1.56],
    ],
    focus: [
      [0, 0.5, 0.5],
      [36, 0.55, 0.5],
      [92, 0.63, 0.5],
      [102, 0.63, 0.5],
    ],
    cursor: true,
  },
  {
    id: "S7",
    fromSec: 19.6,
    toSec: 23.6,
    shot: "07-compare-hover",
    kicker: "Compare",
    caption:
      "The loop against the rejected take: two projects, one analysis, one overlay.",
    subject: "compare.canvas",
    scale: [
      [0, 1.12],
      [24, 1.14],
      [120, 1.36],
    ],
    focus: [
      [0, 0.5, 0.5],
      [120, 0.52, 0.55],
    ],
    cursor: true,
  },
  {
    id: "S8",
    fromSec: 23.6,
    toSec: 26.1,
    shot: "08-filter-light",
    kicker: "Filter & synth",
    caption:
      "Shape it — the filter graph runs upstream of every analyzer, here bypassed.",
    subject: "graph.canvas",
    beats: [{atSec: 1.7, kind: "success", label: "graph imported"}],
    cursor: true,
    scale: [
      [0, 1.14],
      [75, 1.4],
    ],
    focus: [
      [0, 0.38, 0.4],
      [75, 0.6, 0.5],
    ],
  },
  {
    id: "S9",
    fromSec: 26.1,
    toSec: 28,
    shot: "09-export-dark",
    kicker: "Import & export",
    caption: "Take the data out: the analysis window as audio, JSON and CSV.",
    subject: "export.run",
    beats: [{atSec: 1.1, kind: "interaction", label: "export the window"}],
    cursor: true,
    outgoing: {
      shot: dissolveSource("09-export-dark") ?? "09-export-light",
      fadeFrames: 12,
    },
    scale: [
      [0, 1.1],
      [12, 1.06],
      [57, 1.1],
    ],
    focus: [
      [0, 0.15, 0.4],
      [57, 0.16, 0.42],
    ],
  },
  {
    id: "S10",
    fromSec: 28,
    toSec: 30,
    shot: "10-mcp-on",
    kicker: "Agents",
    caption:
      "Then let an agent drive it: MCP listens, and every tool is one call away.",
    subject: "mcp",
    beats: [
      {atSec: 1.47, kind: "interaction", label: "enable MCP"},
      {atSec: 1.9, kind: "success", label: "listening"},
    ],
    scale: [
      [0, 1.1],
      [22, 1.13],
      [34, 1.18],
      [60, 1.2],
    ],
    focus: [
      [0, 0.16, 0.42],
      [22, 0.5, 0.44],
      [40, 0.577, 0.36],
      [60, 0.577, 0.36],
    ],
    cursor: true,
  },
  {
    id: "S11",
    fromSec: 30,
    toSec: 31.2,
    shot: "11-return-dark",
    kicker: "Loop",
    outgoing: {shot: "10-mcp-on", fadeFrames: 12},
    scale: [
      [0, 1.2],
      [14, 1.04],
      [22, 1],
      [36, 1],
    ],
    focus: [
      [0, 0.577, 0.36],
      [14, 0.5, 0.478],
      [36, 0.5, 0.478],
    ],
  },
];

/**
 * Every non-opening scene cross-dissolves from the shot it follows, unless the capture
 * declared a theme-only pair. The overlap is short enough to keep the cut on its beat but
 * long enough that two different app states never pop.
 */
export const SCENES: SceneSpec[] = RAW_SCENES.map((scene, index) => {
  if (index === 0 || scene.outgoing) return scene;
  const previous = RAW_SCENES[index - 1];
  return {...scene, outgoing: {shot: previous.shot, fadeFrames: CUT_FRAMES}};
});

export type LogLine = {
  fromSec: number;
  toSec: number;
  kind: "call" | "thought";
  text: string;
};

/** SCENARIO.md §6.1, clamped so two lines never overlap. */
const RAW_LOG: LogLine[] = [
  {fromSec: 0.7, toSec: 2.1, kind: "call", text: "open_audio_file → Grieg…Praeludium.ogg"},
  {fromSec: 3.5, toSec: 4.9, kind: "call", text: "run_analysis spectralCentroid"},
  {fromSec: 5.9, toSec: 7.1, kind: "thought", text: "quiet runs mark the seam"},
  {fromSec: 7.3, toSec: 8.7, kind: "call", text: "annotate the bright phrase · the centroid rises"},
  {fromSec: 11.2, toSec: 12.6, kind: "call", text: "annotate the plunge · the centroid falls"},
  {fromSec: 13.9, toSec: 15.3, kind: "call", text: "chromagram · harmony across the seam"},
  {fromSec: 14.8, toSec: 16, kind: "call", text: "annotate the seam · chroma continuity"},
  {fromSec: 16.6, toSec: 18, kind: "call", text: "roughness · find the most restless moment"},
  {fromSec: 18.2, toSec: 19.4, kind: "thought", text: "drill-down · band × rate"},
  {fromSec: 19.9, toSec: 21.3, kind: "call", text: "open_project_window · the rejected take"},
  {fromSec: 21.5, toSec: 22.9, kind: "call", text: "compare_analysis spectralCentroid · Δ mean"},
  {fromSec: 23.9, toSec: 25.3, kind: "call", text: "set_filter_graph tone-stack.dot · bypassed"},
  {fromSec: 26.5, toSec: 27.9, kind: "call", text: "export_all · wav + json + csv"},
  {fromSec: 28.5, toSec: 29.9, kind: "call", text: "mcp → enabled · listening"},
];

export const LOG: LogLine[] = RAW_LOG.map((line, index) => {
  const next = RAW_LOG[index + 1];
  return next ? {...line, toSec: Math.min(line.toSec, next.fromSec - 0.1)} : line;
});

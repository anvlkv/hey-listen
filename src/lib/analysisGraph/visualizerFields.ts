import type { AnalysisParamDef } from "../../bindings/AnalysisParamDef";
import type { VisualizerKind } from "../../bindings/VisualizerKind";

/**
 * Visualizer sink axis-mapping choices (M48.E-d2a): the catalog's `xField` / `yField` /
 * `colorField` params are free-form nullable strings; the editor offers the sensible
 * dimension names for each renderer as a picker instead (an empty choice = the renderer's
 * own convention, i.e. `null`).
 */

/** The kind-string prefix shared by every visualizer sink (Rust `VIZ_PREFIX`). */
export const VISUALIZER_PREFIX = "viz:";

interface FieldChoices {
  x: string[];
  y: string[];
  color: string[];
}

/** Exhaustive over `VisualizerKind`, so adding a renderer is a compile error until listed. */
const FIELD_CHOICES: Record<VisualizerKind, FieldChoices> = {
  series: { x: ["time", "index"], y: ["value"], color: ["time", "index"] },
  spectrum: { x: ["frequency", "bin"], y: ["magnitude"], color: ["frequency", "bin"] },
  spectrogram: {
    x: ["time", "frame"],
    y: ["frequency", "bin"],
    color: ["magnitude", "value"],
  },
  matrix: {
    x: ["time", "frame", "index"],
    y: ["band", "bin"],
    color: ["value", "magnitude"],
  },
  events: { x: ["time"], y: ["value", "strength"], color: ["kind", "label"] },
  notes: { x: ["time"], y: ["pitch", "f0"], color: ["level", "rmsDb"] },
  modulation: { x: ["time", "index"], y: ["am", "fm", "value"], color: ["time"] },
  waveform: { x: ["time", "sample", "index"], y: ["amplitude", "value"], color: ["channel"] },
  scalar: { x: ["label"], y: ["value"], color: ["label"] },
};

/** The `VisualizerKind` of a `viz:<kind>` node, or `null` for any other kind. */
export function visualizerKindOf(kind: string): VisualizerKind | null {
  if (!kind.startsWith(VISUALIZER_PREFIX)) return null;
  const candidate = kind.slice(VISUALIZER_PREFIX.length);
  return candidate in FIELD_CHOICES ? (candidate as VisualizerKind) : null;
}

/** The picker choices for one visualizer field, or `null` when it is not an axis-mapping. */
export function visualizerFieldChoices(kind: string, key: string): string[] | null {
  const visualizer = visualizerKindOf(kind);
  if (!visualizer) return null;
  const choices = FIELD_CHOICES[visualizer];
  if (key === "xField") return choices.x;
  if (key === "yField") return choices.y;
  if (key === "colorField") return choices.color;
  return null;
}

/** The choices a parameter field should offer for `kind` (overrides free-text input). */
export function analysisParamChoices(kind: string, param: AnalysisParamDef): string[] | null {
  return visualizerFieldChoices(kind, param.key);
}

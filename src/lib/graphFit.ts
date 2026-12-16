import type { FitViewOptions } from "@dschz/solid-flow";

/**
 * Initial fit for every graph editor (filter, synth, analysis): zoomed out and leaving
 * room on the left for the palette, so the opening graph is never hidden behind it.
 */
export const GRAPH_FIT_OPTIONS: FitViewOptions = {
  padding: { top: "10%", right: "8%", bottom: "12%", left: "20%" },
  maxZoom: 0.8,
};

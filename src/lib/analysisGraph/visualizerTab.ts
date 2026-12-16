/**
 * Visualizer result tabs (M48.E-d2b): a computed visualizer sink renders in its own
 * transient Workbench tab, addressed as `visualizer:<sink-node-id>`.
 *
 * The sink node id is the same key the `run_analysis_graph` envelope's `visualizers`
 * map uses, so the tab (its panel id) and the result store (keyed by node id) agree
 * without a second table.
 */

const VISUALIZER_TAB_PREFIX = "visualizer:";

/** The Workbench panel id for a visualizer sink node. */
export function visualizerPanelId(nodeId: string): string {
  return `${VISUALIZER_TAB_PREFIX}${nodeId}`;
}

/** The sink node id a panel id names, or `null` for any other panel. */
export function parseVisualizerPanelId(panelId: string): string | null {
  if (!panelId.startsWith(VISUALIZER_TAB_PREFIX)) return null;
  const nodeId = panelId.slice(VISUALIZER_TAB_PREFIX.length);
  return nodeId ? nodeId : null;
}

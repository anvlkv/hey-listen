/**
 * Rhai code-editor tabs (M48.K): a `rhai` node's script is edited in a full Workbench tab
 * addressed as `rhai:<node-id>`, mirroring the visualizer tab's `visualizer:<node-id>`.
 */

const RHAI_TAB_PREFIX = "rhai:";

/** The Workbench panel id for a Rhai node's code tab. */
export function rhaiPanelId(nodeId: string): string {
  return `${RHAI_TAB_PREFIX}${nodeId}`;
}

/** The Rhai node id a panel id names, or `null` for any other panel. */
export function parseRhaiPanelId(panelId: string): string | null {
  if (!panelId.startsWith(RHAI_TAB_PREFIX)) return null;
  const nodeId = panelId.slice(RHAI_TAB_PREFIX.length);
  return nodeId ? nodeId : null;
}

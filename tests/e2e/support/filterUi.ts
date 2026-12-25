/**
 * Filter-graph E2E helpers (M50.E): apply one committed reference DOT fixture
 * (`tests/reference/filters/gain_half.dot`) through the real graph editor and assert
 * the request the UI sent to the core, then clear it back to the seed.
 */
import { count, waitFor } from "./dom.ts";
import { lastInvokeArgs, startInvokeCounts } from "./ipc.ts";
import {
  clearFilterGraph,
  ensureFilterEnabled,
  filterHint,
  importGraph,
  waitForHint,
} from "./graph.ts";
import { SEL } from "./selectors.ts";
import { closeTool, openTool } from "./tabs.ts";

interface GraphSpecLike {
  spec?: { nodes?: { kind?: string; params?: unknown[] }[] } | null;
}

function specNodeCount(args: Record<string, unknown> | null): number {
  const spec = (args as GraphSpecLike | null)?.spec;
  return spec && Array.isArray(spec.nodes) ? spec.nodes.length : 0;
}

/**
 * Import `path` into the filter editor, make sure the Filter switch is on, and return
 * the `set_filter_graph` arguments the UI sent. `nodes`/`links` are the fixture's
 * expected counts (asserted through the toolbar hint and the core spec).
 */
export async function applyFilterFixture(
  path: string,
  nodes: number,
  links: number,
): Promise<Record<string, unknown>> {
  await startInvokeCounts();
  await openTool("filter");
  await waitFor(async () => (await count(SEL.graphCanvas)) > 0, "the graph canvas did not render");
  await importGraph(path);
  await waitForHint(`${nodes} nodes`, "the imported filter graph never reached the editor");
  await waitFor(
    async () => (await filterHint()).includes(`${links} links`),
    "the imported filter graph lost its links",
  );
  await browser.pause(80);
  await ensureFilterEnabled();
  let args: Record<string, unknown> | null = null;
  await waitFor(async () => {
    args = await lastInvokeArgs("set_filter_graph");
    return specNodeCount(args) >= nodes;
  }, "the composed filter graph never reached the core");
  await waitFor(
    async () => (await count(SEL.graphError)) === 0,
    "the filter graph reported an error",
  );
  await closeTool("filter");
  return args as unknown as Record<string, unknown>;
}

/** Reset the filter graph to its identity seed (no invocation assertion; cleanup only). */
export async function resetFilterToSeed(): Promise<void> {
  await openTool("filter");
  await waitFor(async () => (await count(SEL.graphClear)) > 0, "the filter editor did not open");
  await clearFilterGraph();
  // Let the debounced `set_filter_graph` settle before another spec edits the graph.
  await browser.pause(400);
  await closeTool("filter");
}

/** Reset the filter graph to its identity seed and assert the core received `null`. */
export async function clearFilterFixture(): Promise<void> {
  await startInvokeCounts();
  await openTool("filter");
  await waitFor(async () => (await count(SEL.graphClear)) > 0, "the filter editor did not open");
  await clearFilterGraph();
  await waitFor(async () => {
    const args = await lastInvokeArgs("set_filter_graph");
    return args != null && (args as GraphSpecLike).spec == null;
  }, "the cleared filter graph never bypassed the core filter");
  await closeTool("filter");
}

/** Whether a captured `set_filter_graph` spec contains a node with `kind` and `gain`. */
export function filterSpecHasGain(
  args: Record<string, unknown>,
  kind: string,
  gain: number,
): boolean {
  const nodes = (args as GraphSpecLike).spec?.nodes ?? [];
  return nodes.some(
    (node) => node.kind === kind && (node.params ?? []).some((value) => Number(value) === gain),
  );
}

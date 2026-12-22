/**
 * Hero-film scenes that need more than one driver step (M35.A follow-ups).
 *
 * Kept out of the capture spec so the scenario reads as a sequence of shots and the
 * spec stays inside the 400-line ceiling.
 */
import { captureHeroShot, type HeroShot } from "./hero.ts";
import { analyzerPanel, SEL } from "./selectors.ts";
import { click, count, waitFor } from "./dom.ts";
import { openTool } from "./helpers.ts";
import { GRAPH_FIXTURES } from "./fixtures.ts";
import {
  collapseGraphPalette,
  filterSwitchOn,
  importGraph,
  toggleFilter,
  waitForHint,
} from "./graph.ts";

/** S8: the imported filter graph, bypassed, with its node palette collapsed. */
export async function captureHeroFilterShot(assetDir: string): Promise<HeroShot> {
  await openTool("filter");
  await waitFor(async () => (await count(SEL.graphCanvas)) > 0, "the graph canvas did not render");
  await importGraph(GRAPH_FIXTURES.filter);
  await waitForHint("10 nodes", "the tone-stack filter never imported");
  await click(SEL.graphLayout);
  await collapseGraphPalette();
  await browser.pause(700);
  // Composing a graph arms the Filter switch; keep it **bypassed** so the export and
  // the story stay the JSON's unfiltered signal.
  if (await filterSwitchOn()) await toggleFilter();
  await browser.pause(400);
  return captureHeroShot(assetDir, {
    id: "08-filter-light",
    theme: "light",
    note: "Filter graph: tone-stack.dot imported, bypassed.",
    seconds: 2.0,
    cursor: { selector: SEL.graphCanvas },
    extraRects: {
      "analyzer.filter": analyzerPanel("filter"),
      "sidebar.graph": SEL.sidebar,
    },
  });
}

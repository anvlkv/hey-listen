/**
 * Graph-layout helper shared by the manual captures.
 *
 * `autoLayout` fits on the next frame, before fresh node cards have measured, so a
 * single fit can pick the wrong zoom: run it twice, once the graph has settled.
 */
import { SEL } from "./selectors.ts";
import { click, count, waitFor } from "./dom.ts";

export async function settleGraphLayout(): Promise<void> {
  await waitFor(
    async () => (await count(SEL.graphLayout)) > 0,
    "the graph Layout button is missing",
  );
  await click(SEL.graphLayout);
  await browser.pause(700);
  await click(SEL.graphLayout);
  await browser.pause(700);
}

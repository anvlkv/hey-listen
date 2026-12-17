/**
 * S5. Analysis graphs (M48.G–M) — the tabbed palette, raw samples, result entries,
 * the export sink and the Rhai code tab with its console.
 *
 * Interaction runs through `browser.execute` by `data-testid` to avoid element-handle
 * stalls in WKWebView. Each test resets the analysis graph to its seed first via the
 * tab's Clear action so the tests do not depend on one another's graph state.
 */
import { analysisNodeKind, analysisPaletteTab, SEL, sidebarTool } from "../support/selectors.ts";
import {
  activateTab,
  click,
  count,
  mockReturn,
  openFixture,
  openTool,
  restoreMocks,
  textOf,
  waitFor,
  waitForApp,
} from "../support/helpers.ts";

/** Click one analysis-palette button whose text contains `text` (on the active tab). */
async function clickPaletteButton(text: string): Promise<void> {
  await browser.execute(
    (sel: string, want: string) => {
      const button = Array.from(document.querySelectorAll(sel)).find((element) =>
        (element.textContent ?? "").includes(want),
      ) as HTMLElement | undefined;
      if (!button) throw new Error(`no analysis palette button matching "${want}"`);
      button.click();
    },
    SEL.analysisPaletteBtn,
    text,
  );
}

/** The text content of every analysis-palette button. */
async function paletteLabels(): Promise<string[]> {
  return (await browser.execute(
    (sel: string) =>
      Array.from(document.querySelectorAll(sel)).map((element) => element.textContent ?? ""),
    SEL.analysisPaletteBtn,
  )) as string[];
}

/** Click the last element matching `selector` (e.g. the newest node's action). */
async function clickLast(selector: string): Promise<void> {
  await browser.execute((sel: string) => {
    const items = document.querySelectorAll(sel);
    const last = items[items.length - 1] as HTMLElement | undefined;
    if (!last) throw new Error(`no element matching ${sel}`);
    last.click();
  }, selector);
}

/** Reset the analysis graph to its seed and open the editor. */
async function openAnalysis(): Promise<void> {
  await openFixture("sine440");
  await openTool("analysis");
  await waitFor(async () => (await count(SEL.analysisNode)) > 0, "analysis graph did not open");
  await click(SEL.analysisClear);
}

describe("S5. Analysis graphs", () => {
  before(async () => {
    await waitForApp();
  });

  afterEach(async () => {
    await restoreMocks();
  });

  it("S5.1 — one palette with analyzer, code and results tabs", async () => {
    await openAnalysis();
    expect(await count(analysisPaletteTab("analyzers"))).toBe(1);
    expect(await count(analysisPaletteTab("code"))).toBe(1);
    expect(await count(analysisPaletteTab("results"))).toBe(1);

    await click(analysisPaletteTab("results"));
    const results = await paletteLabels();
    expect(results.some((text) => text.includes("Export to file"))).toBe(true);
    expect(results.some((text) => text.includes("Spectrum chart"))).toBe(true);
  });

  it("S5.2 — raw samples is available as an analyzer node", async () => {
    await openAnalysis();
    await click(analysisPaletteTab("analyzers"));
    await browser.execute((sel: string) => {
      const input = document.querySelector(sel) as HTMLInputElement | null;
      if (!input) return;
      input.value = "Raw samples";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, '[aria-label="Search nodes"]');
    await waitFor(
      async () =>
        (await browser.execute(
          (sel: string) =>
            Array.from(document.querySelectorAll(sel)).some((element) =>
              (element.textContent ?? "").includes("Raw samples"),
            ),
          SEL.analysisPaletteBtn,
        )) === true,
      "the Raw samples analyzer was not in the palette",
    );
    await clickPaletteButton("Raw samples");
    await waitFor(
      async () => (await count(analysisNodeKind("rawSamples"))) > 0,
      "the rawSamples node was not added",
    );
  });

  it("S5.3 — a result node joins the sidebar once the graph is no longer the default, and opens its chart", async () => {
    await openAnalysis();
    // The untouched default example hides the Results section.
    expect(await count(SEL.sidebarAnalysisResult)).toBe(0);
    // Adding a chart sink makes the graph the user's own.
    await click(analysisPaletteTab("results"));
    await clickPaletteButton("Spectrum chart");
    await waitFor(
      async () => (await count(SEL.sidebarAnalysisResult)) === 2,
      "the user's spectrum sinks did not appear in the sidebar",
    );
    expect(await count(SEL.analysisNodeOpenChart)).toBeGreaterThan(0);
    await click(SEL.sidebarAnalysisResult);
    await waitFor(
      async () =>
        (await browser.execute(
          () => document.querySelectorAll('[data-testid^="visualizer."]').length,
        )) > 0,
      "clicking the result entry did not open a chart tab",
    );
  });

  it("S5.4 — a Rhai node edits its script in a code tab and shows print output", async () => {
    await openAnalysis();
    await click(analysisPaletteTab("code"));
    await clickPaletteButton("Print a value");
    await waitFor(
      async () => (await count(SEL.analysisRhaiEdit)) === 2,
      "the Rhai node card did not show its Edit code button",
    );

    // The code tab holds the editor title, the console and its own Run button.
    await clickLast(SEL.analysisRhaiEdit);
    await waitFor(async () => (await count(SEL.rhaiTitle)) > 0, "the Rhai code tab did not open");
    expect(await count(SEL.rhaiConsole)).toBe(1);
    expect(await count(SEL.rhaiRun)).toBe(1);

    // Running from the code tab fills its console with the script's `print`.
    await click(SEL.rhaiRun);
    await waitFor(
      async () => (await textOf(SEL.rhaiConsole)).includes("hello from Rhai"),
      "the script's print output never reached the console",
    );
    // Switching back to the graph shows the same line on the node card.
    await activateTab("analysis");
    await waitFor(
      async () => (await textOf(SEL.analysisNodeConsole)).includes("hello from Rhai"),
      "the print output never reached the node card",
    );
  });

  it("S5.5 — the Rhai node card adds an input port", async () => {
    await openAnalysis();
    await click(analysisPaletteTab("code"));
    await clickPaletteButton("Rhai code");
    await waitFor(
      async () => (await count(SEL.analysisRhaiEdit)) > 0,
      "the Rhai node card did not appear",
    );
    const before = await count(SEL.analysisRhaiInput);
    await click(SEL.analysisRhaiAddInput);
    await waitFor(
      async () => (await count(SEL.analysisRhaiInput)) === before + 1,
      "the input port was not added",
    );
  });

  it("S5.6 — the code palette groups snippets by category", async () => {
    await openAnalysis();
    await click(analysisPaletteTab("code"));
    const labels = await paletteLabels();
    expect(labels.some((text) => text.includes("Moving average"))).toBe(true);
    expect(labels.some((text) => text.includes("Random value"))).toBe(true);
    // The analysis editor is a sidebar tool too.
    expect(await count(sidebarTool("analysis"))).toBe(1);
  });

  it("S5.7 — the Rhai node only shows a file field when file-backed", async () => {
    await openAnalysis();
    // The seeded Rhai node runs an inline script: no file field, just the file action.
    expect(await count(SEL.analysisRhaiScriptFile)).toBe(0);
    expect(await count(SEL.analysisRhaiPickFile)).toBe(1);
    await mockReturn("pick_rhai_script_file", "script.rhai");
    await clickLast(SEL.analysisRhaiPickFile);
    await waitFor(
      async () => (await count(SEL.analysisRhaiScriptFile)) === 1,
      "picking a script file did not show the file field",
    );
    await click(SEL.analysisRhaiClearFile);
    await waitFor(
      async () => (await count(SEL.analysisRhaiScriptFile)) === 0,
      "returning to an inline script did not hide the file field",
    );
  });

  it("S5.8 — running the default example lists its result and opens the chart", async () => {
    await openAnalysis();
    expect(await count(SEL.sidebarAnalysisResult)).toBe(0);
    await click(SEL.analysisRun);
    await waitFor(
      async () => (await count(SEL.sidebarAnalysisResult)) === 1,
      "running the default example did not add its result entry",
    );
    await click(SEL.sidebarAnalysisResult);
    await waitFor(
      async () =>
        (await browser.execute(
          () => document.querySelectorAll('[data-testid^="visualizer."] canvas').length > 0,
        )) === true,
      "the spectrum result did not render a chart",
    );
    const fallback = await browser.execute(() => {
      const root = document.querySelector('[data-testid^="visualizer."]');
      return {
        unavailable: !!root?.querySelector('[data-testid="visualizer.unavailable"]'),
        readouts: !!root?.querySelector(".readout-cards"),
      };
    });
    expect(fallback.unavailable).toBe(false);
    expect(fallback.readouts).toBe(false);
  });

  it("S5.9 — the Rhai node removes an output port", async () => {
    await openAnalysis();
    expect(await count(SEL.analysisRhaiOutput)).toBe(1);
    await click(SEL.analysisRhaiAddOutput);
    await waitFor(
      async () => (await count(SEL.analysisRhaiOutput)) === 2,
      "the output port was not added",
    );
    await clickLast(SEL.analysisRhaiRemoveOutput);
    await waitFor(
      async () => (await count(SEL.analysisRhaiOutput)) === 1,
      "the output port was not removed",
    );
  });

  it("S5.10 — a chart node renames inline by double-clicking its title", async () => {
    await openAnalysis();
    await browser.execute((sel: string) => {
      const title = document.querySelector(`${sel} .graph-node-title`) as HTMLElement | null;
      if (!title) throw new Error("no chart node title");
      title.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    }, analysisNodeKind("viz:spectrum"));
    await waitFor(
      async () => (await count(SEL.analysisNodeName)) === 1,
      "the rename field did not appear",
    );
    await browser.execute((sel: string) => {
      const input = document.querySelector(sel) as HTMLInputElement | null;
      if (!input) return;
      input.value = "Peak view";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }, SEL.analysisNodeName);
    await waitFor(
      async () => (await textOf(analysisNodeKind("viz:spectrum"))).includes("Peak view"),
      "the chart node title did not rename",
    );
  });
});

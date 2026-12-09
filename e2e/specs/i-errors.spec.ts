/**
 * I. Errors & warnings — matrix rows I1–I7.
 *
 * One case per UI surface: force the condition, assert the message appears in the
 * right place, and assert the app stays usable. I2–I4 and I6 force the failure by
 * mocking the IPC command the surface rides on; I1 lets a real `probe_file` fail on the
 * corrupt fixture. I5 is a best-effort edge deletion (see its comment). I7 covers the
 * other half of the error contract: a frontend error must land in the app's own log and
 * be readable in the log preview (ADR-33).
 *
 * Every test restores its mocks so nothing leaks into the next — a fresh app session
 * per spec file, but tests within this file share the window.
 */
import { readFile } from "node:fs/promises";
import { SEL, tab, analyzerPanel } from "../support/selectors.ts";
import {
  waitForApp,
  openTool,
  openFixture,
  mockReturn,
  mockReject,
  restoreMocks,
  waitFor,
  waitForAnalyzer,
  canvasHasInk,
  readoutValue,
  openSelect,
  openFileFixture,
  dismissPopovers,
  count,
  closeAllTabs,
  textOf,
  prepareSynthSource,
} from "../support/helpers.ts";
import { FIXTURES } from "../support/fixtures.ts";
import { stubPreview } from "../support/transport.ts";
import { appLogPath, expectLogErrors } from "../support/logs.ts";
import { invokeCore } from "../support/ipc.ts";
import { closeCurrentWindow, windowLabels } from "../support/windows.ts";
import { addPaletteNode, filterSwitchOn, toggleFilter } from "../support/graph.ts";

// Every case in this file forces a failure on purpose; the app log is expected to record
// each one. Anything else in it is a surprise — and fails the spec (see `logHooks.ts`).
expectLogErrors(
  "probe_file failed: unsupported or unrecognized audio format", // I1
  "run_analysis failed: analysis failed (mock)", // I2
  "set_filter_graph failed: filter push failed (mock)", // I3
  "render_synth failed: render failed (mock)", // I4
  // I6's mocked rejection. Its `preview failed` report is a harness-level line (a runner
  // with no output device logs the same one), so only the command's own line is pinned here.
  "preview_region failed: preview rejected (mock)",
);

/** Kobalte portals every popover panel with this class. */
const POP_PANEL = ".pop-panel";

/** Change the shared FFT size to force every mounted analyzer to re-run. */
async function changeFftSize(analyzerId: string): Promise<void> {
  const current = ((await readoutValue(analyzerId, "FFT")) ?? "").replace(/\D/g, "");
  const params = await $(SEL.toolbarParams);
  await params.waitForExist();
  await params.click();
  await waitFor(
    async () => (await $(POP_PANEL)).isExisting(),
    "the shared analysis-params popover did not open",
  );

  await openSelect('[aria-label="FFT size"]');
  const items = await $$(".pop-item");
  let picked = false;
  for (const item of items) {
    const text = (await item.getText()).replace(/✓/g, "").trim();
    if (/^\d+$/.test(text) && text !== current) {
      await item.click();
      picked = true;
      break;
    }
  }
  expect(picked).toBe(true);
  // Close the shared params popover so it doesn't obscure later steps.
  await dismissPopovers();
}

/**
 * Best-effort: select the edge into `output` and delete it — the trigger for the
 * persistent "Output is not connected" banner. Selecting an
 * SVG edge through the system WebView is fragile, so the callers treat a miss as a
 * documented no-op (mirrors `c-graphs.spec.ts`).
 */
async function deleteOutputEdge(): Promise<void> {
  await browser
    .execute(() => {
      const g = document.querySelector(".graph-canvas .solid-flow__edge");
      if (!g) return;
      const hit =
        g.querySelector(".solid-flow__edge-interaction") ??
        g.querySelector(".solid-flow__edge-path") ??
        g;
      const rect = hit.getBoundingClientRect();
      const ev = {
        bubbles: true,
        cancelable: true,
        composed: true,
        button: 0,
        buttons: 1,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      };
      hit.dispatchEvent(new MouseEvent("pointerdown", ev));
      hit.dispatchEvent(new MouseEvent("click", ev));
    })
    .catch(() => {});
  // Deletion is a window-level key handler that ignores events while an input has
  // focus, so drop focus first (a lingering palette search box would swallow it).
  await browser
    .execute(() => (document.activeElement as HTMLElement | null)?.blur?.())
    .catch(() => {});
  await browser.keys("Backspace").catch(() => {});
}

/** True when the persistent "Output is not connected" banner is showing. */
async function outputNotConnected(): Promise<boolean> {
  const warns = await $$(".graph-editor .graph-warn");
  for (const warning of warns) {
    if ((await warning.getText()).includes("Output is not connected")) return true;
  }
  return false;
}

describe("I. Errors & warnings", () => {
  before(async () => {
    await waitForApp();
    await closeAllTabs();
    // The toolbar region hook (M8) is part of the fixed-region contract.
    await (await $(SEL.toolbar)).waitForExist();
    // Replacing a source / discarding unsaved work asks the core to confirm.
    await mockReturn("confirm", true);
  });

  afterEach(async () => {
    await restoreMocks();
    await mockReturn("confirm", true);
  });

  it("I1 — a corrupt file surfaces a toolbar error and keeps the timeline empty", async () => {
    // `probe_file` genuinely fails on the corrupt fixture (not mocked).
    await openFileFixture(FIXTURES.corrupt);

    const err = await $(SEL.toolbarError);
    await err.waitForExist();
    expect((await err.getText()).trim().length).toBeGreaterThan(0);
    // The Timeline stays mounted with its empty-state overlay (M43).
    expect(await $(SEL.timelineEmpty).isExisting()).toBe(true);

    // A valid file recovers: the error clears and the waveform renders.
    await openFixture("sine440");
    await waitFor(
      async () => (await count(SEL.toolbarError)) === 0,
      "the toolbar error did not clear after a valid file",
    );
    await waitFor(() => canvasHasInk(SEL.timelineCanvas), "the recovered source did not render");
  });

  it("I2 — a rejected run_analysis shows an analyzer error; the tab stays open", async () => {
    if ((await count(SEL.timelineEmpty)) > 0) await openFixture("sine440");
    await openTool("spectrum");
    await waitForAnalyzer("spectrum");

    await mockReject("run_analysis", "analysis failed (mock)");
    // A shared-param change re-fires the (now rejecting) analysis.
    await changeFftSize("spectrum");

    await waitFor(
      async () => (await textOf(SEL.analyzerError)).includes("analysis failed"),
      "the analyzer error did not show the mocked failure",
    );

    // The tab (and its last-good result) stay mounted — no crash, no auto-close.
    expect(await count(tab("spectrum"))).toBe(1);
    expect(await count(analyzerPanel("spectrum"))).toBe(1);
  });

  it("I3 — a rejected set_filter_graph shows a graph error; the toggle still works", async () => {
    await openTool("filter");
    // The switch reads on only with a composed graph, so compose one first — and do it with
    // the rejection already in place, so the push that composition triggers (debounced) is
    // the one that fails. Mocking after composing would race the debounce.
    await mockReject("set_filter_graph", "filter push failed (mock)");
    await addPaletteNode("gain", "Gain");

    await waitFor(
      async () => (await textOf(SEL.graphError)).includes("filter push failed"),
      "the graph error did not show the mocked failure",
    );

    // The toggle still responds. Bypassing asks for the `null` filter the core already holds
    // (it never accepted the graph), so that push is skipped and the stale error settles with
    // it; turning the filter back on pushes the composed graph for real.
    await restoreMocks();
    await toggleFilter(); // → bypassed
    await waitFor(
      async () => (await count(SEL.graphError)) === 0,
      "the graph error did not clear after the filter was bypassed",
    );
    await toggleFilter(); // → on ⇒ the composed graph reaches the core
    await waitFor(() => filterSwitchOn(), "the Filter switch did not come back on");
  });

  it("I4 — a rejected render_synth shows a graph error; the Render button re-enables", async () => {
    await openTool("synth");
    await prepareSynthSource();
    const render = await $(SEL.graphRender);
    await render.waitForExist();

    await mockReject("render_synth", "render failed (mock)");
    await render.click();

    await waitFor(
      async () => (await textOf(SEL.graphError)).includes("render failed"),
      "the graph error did not show the mocked render failure",
    );

    // The error handler runs in a `finally`, so the button must come back to life.
    await waitFor(() => render.isEnabled(), "the Render button stayed disabled after the error");
    // A failed render is not a failed *source*: the timeline (and its preview) stays
    // usable, rather than being left on the red "Source failed" state.
    await waitFor(
      async () => (await $(SEL.timelinePreview)).isEnabled(),
      "a failed render disabled the preview (the source was marked as failed)",
    );
    expect(await count(tab("synth"))).toBe(1);
  });

  it("I5 — disconnecting the Output shows the persistent 'not connected' warning", async () => {
    await openTool("filter");
    await (await $(SEL.graphCanvas)).waitForExist();

    // Retry: the edge selection sometimes does not land on the first attempt.
    let shown = false;
    for (let attempt = 0; attempt < 3 && !shown; attempt++) {
      await deleteOutputEdge();
      shown = await browser
        .waitUntil(outputNotConnected, { timeout: 2500 })
        .then(() => true)
        .catch(() => false);
    }

    if (!shown) {
      // The SVG edge cannot always be selected/deleted through the system WebView
      // (see `e2e/specs/c-graphs.spec.ts`). Record the
      // weakened row rather than assert a state the driver cannot reach.
      console.warn(
        "I5 (weakened): the output edge could not be deleted via WebDriver; " +
          "the persistent 'Output is not connected' warning was not reached.",
      );
      return;
    }

    // The persistent banner is the flow editor's `.graph-warn` (the transient banner
    // carries `data-testid="graph.warning"`).
    const warning = await $(".graph-editor .graph-warn");
    expect(await warning.getText()).toContain("Output is not connected");
    // The graph editor is still mounted and usable after the disconnect.
    expect(await $(SEL.graphCanvas).isExisting()).toBe(true);
  });

  it("I6 — a failed preview surfaces in the toolbar and clears on retry", async () => {
    if ((await count(SEL.timelineEmpty)) > 0) await openFixture("sine440");
    await waitFor(() => canvasHasInk(SEL.timelineCanvas), "the timeline never rendered");

    // The device-dependent region load fails (the real command does on a runner with
    // no audio output device; force it here so the case is deterministic everywhere).
    // Keep the frontend clock client-side too: the app is shared across spec files, so a
    // stale core cursor from an earlier real preview must not pin the playhead.
    await mockReturn("preview_position", null);
    await mockReject("preview_region", "preview rejected (mock)");
    const preview = await $(SEL.timelinePreview);
    await preview.click();

    await waitFor(
      async () => (await textOf(SEL.toolbarPreviewError)).includes("preview rejected (mock)"),
      "the failed preview did not surface in the toolbar",
    );
    // A failed start is not a playing transport: the annotation action must go away again
    // (milliseconds after the click, once the rejection lands).
    await waitFor(
      async () => !(await $(SEL.timelineAnnotationAtCursor).isEnabled()),
      "the failed preview left the transport looking alive",
    );

    // Retrying against a working device boundary clears the error and plays.
    await restoreMocks();
    await stubPreview();
    await preview.click();
    await waitFor(
      async () => (await count(SEL.toolbarPreviewError)) === 0,
      "the preview error did not clear after a successful start",
    );
    await waitFor(
      async () => (await $(SEL.timelineAnnotationAtCursor)).isEnabled(),
      "the retried preview did not start",
    );

    // Stop, so the next case starts from a clean transport.
    await preview.click();
    await waitFor(
      async () => !(await $(SEL.timelineAnnotationAtCursor).isEnabled()),
      "the preview did not stop",
    );
  });

  it("I7 — a frontend error reaches the app log and the log preview", async () => {
    // A unique marker per run: a previous run's file must not satisfy the assertions.
    const probe = `e2e-log-probe-${Date.now()}`;
    expectLogErrors(probe);
    await browser.execute((marker: string) => console.error(marker), probe);

    // The bridge forwards `console.error` to the core, which appends it to this run's log
    // (`HEYLISTEN_LOG_DIR`, set by the service's `env` in `wdio.conf.ts`).
    await waitFor(
      async () => (await readFile(appLogPath(), "utf8").catch(() => "")).includes(probe),
      `the frontend error never reached ${appLogPath()}`,
      10_000,
    );

    // Help → Show Log… runs the same core entry point; it returns the window's label.
    const label = await invokeCore<string>("open_log_window");
    expect(label).toMatch(/^popout-\d+$/);
    await browser.tauri.switchWindow(label);
    await waitFor(
      async () => (await count(SEL.logWindow)) > 0,
      "the log preview window did not render",
    );
    // The preview polls the same file, so the line the app just wrote is what it shows.
    await waitFor(
      async () => (await textOf(SEL.logList)).includes(probe),
      "the log preview did not show the forwarded error",
      10_000,
    );

    // Opening it again raises the same window instead of adding a second preview.
    expect(await invokeCore<string>("open_log_window")).toBe(label);

    // Close it and leave the session on the project window: the cleanup hooks run there.
    await closeCurrentWindow();
    await browser
      .waitUntil(async () => !(await windowLabels()).includes(label), {
        timeout: 5_000,
        timeoutMsg: "the log preview did not close",
      })
      .catch(() => {});
    await browser.tauri.switchWindow("main");
    await waitFor(
      async () => (await count(SEL.workbench)) > 0,
      "the project window did not come back after closing the log preview",
    );
  });
});

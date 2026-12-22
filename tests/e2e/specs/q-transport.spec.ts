/**
 * Q. Preview transport (M14 follow-up).
 *
 * The Timeline's transport: the **varispeed slider** (a log scale with 1× at the centre),
 * the **playhead** drawn on the open charts while auditioning, the
 * **annotation-at-the-playhead** action, the Timeline's **scrollbar** when the view is
 * zoomed in, and the looped region **following the analysis window** when it is moved.
 *
 * Audio itself cannot be heard headlessly, and WebKit suspends `requestAnimationFrame`
 * (and throttles timers) for the window WebDriver drives, so the transport advances in
 * coarse steps here. What is asserted is therefore what the transport *drives* — the
 * slider's scale, the rule appearing on an open chart, the annotation landing at the
 * transport's position, and the scrollbar — not frame-by-frame smoothness.
 *
 * The runners have no audio output device, so the real `preview_region` rejects with
 * `NoDevice` (which correctly stops the preview). The transport's clock, the playhead it
 * publishes and the annotation time are all frontend-side, so the device boundary is stubbed
 * through the IPC seam (as the native dialogs are), leaving the UI path real.
 */
import { SEL, analyzerPanel } from "../support/selectors.ts";
import {
  canvasHasInk,
  closeAllTabs,
  closeTool,
  count,
  dragTimelineHandle,
  dragTimelineWindow,
  lastInvokeArgs,
  newEmptyProject,
  openFixture,
  openTool,
  restoreMocks,
  rowSignature,
  stableRowSignature,
  startInvokeCounts,
  takeInvokeCounts,
  waitFor,
  waitForAnalyzer,
  waitForApp,
  wheelOver,
} from "../support/helpers.ts";
import { stubPreview } from "../support/transport.ts";

const ROW = '[data-testid^="annotation.row."]';
const SPEED_VALUE = '[data-testid="timeline.speed.value"]';

/** The Timeline toolbar's window readout (e.g. `0:00.00 – 0:02.00 Δ …`). */
async function readout(): Promise<string> {
  return (await browser.execute(
    () => document.querySelector(".timeline-readout")?.textContent?.trim() ?? "",
  )) as string;
}

/** The `m:ss.ss – m:ss.ss` window from that readout, in seconds. */
function windowSeconds(text: string): [number, number] {
  const times: number[] = [];
  for (const match of text.matchAll(/(\d+):(\d{2}\.\d{2})/g)) {
    times.push(Number(match[1]) * 60 + Number(match[2]));
  }
  if (times.length < 2) throw new Error(`unexpected timeline readout: ${text}`);
  return [times[0], times[1]];
}

/** Set the transport speed with a keyboard gesture on the slider (its thumb moves focus). */
async function pressSpeedKey(key: string): Promise<void> {
  // The slider lives in the speed popover, so open its trigger when it is not mounted.
  if ((await count(".timeline-speed .gain-thumb")) === 0) {
    await (await $('[data-testid="timeline.speed.trigger"]')).click();
    await waitFor(
      async () => (await count(".timeline-speed .gain-thumb")) === 1,
      "the speed popover never opened",
    );
  }
  // Kobalte's range input is hidden; its thumb is the focusable control (as in A3).
  await (await $(".timeline-speed .gain-thumb")).click();
  await browser.keys(key);
  await browser.pause(120);
}

/** The transport's speed readout, e.g. `1×`. */
async function speedReadout(): Promise<string> {
  return (await $(SPEED_VALUE)).getText().then((text) => text.trim());
}

/**
 * `true` while the transport is playing. The annotation-at-the-playhead action is enabled only
 * then, so it doubles as the transport's state readout.
 */
async function transportPlaying(): Promise<boolean> {
  return (await $(SEL.timelineAnnotationAtCursor)).isEnabled();
}

/** Stop the transport if it is running, so each case starts from a known state. */
async function stopTransport(): Promise<void> {
  if (await transportPlaying()) await (await $(SEL.timelineStop)).click();
  await waitFor(async () => !(await transportPlaying()), "the transport never stopped");
}

/**
 * Start the transport and check that `chart` shows the playhead. The region load is
 * stubbed (see the file comment), so starting is deterministic and needs no retry.
 */
async function playheadOnChart(chart: string, idle: string): Promise<boolean> {
  if (!(await transportPlaying())) await (await $(SEL.timelinePreview)).click();
  // Let the transport report playing and paint once before comparing.
  await waitFor(async () => await transportPlaying(), "the transport never started");
  await browser.pause(500);
  return (await rowSignature(chart)) !== idle;
}

describe("Q. Preview transport", () => {
  before(async () => {
    await waitForApp();
    await closeAllTabs();
    // Keep the transport's client-side clock independent of the host's audio hardware.
    // The app is shared across spec files, so an earlier real preview can leave the core
    // with a cursor; stub `preview_position` too or it would pin the playhead (see the
    // helper).
    await stubPreview();
    // File → New is an event: wait for it to land, so the first fixture opens fresh.
    await newEmptyProject();
  });

  after(async () => {
    await restoreMocks();
  });

  it("Q1 — the speed slider is logarithmic, with 1× at the centre", async () => {
    await openFixture("sine440");
    await waitFor(() => canvasHasInk(SEL.timelineCanvas), "the timeline never rendered");

    // 1× is the centre of the track: 0.25× … 4× either side.
    expect(await speedReadout()).toBe("1×");

    // Ten steps out is 4^(0.10) ≈ 1.15× — a *linear* track would read 1.10×.
    for (let i = 0; i < 10; i++) await pressSpeedKey("ArrowRight");
    expect(await speedReadout()).toBe("1.15×");

    // Back to real time, so the rest of the suite previews at 1×.
    for (let i = 0; i < 10; i++) await pressSpeedKey("ArrowLeft");
    expect(await speedReadout()).toBe("1×");
  });

  it("Q2 — the playhead appears on a uPlot chart while previewing", async () => {
    await stopTransport();
    // Nothing is playing, so the annotation-at-the-playhead action is unavailable.
    expect(await transportPlaying()).toBe(false);

    await openTool("waveform");
    await waitForAnalyzer("waveform");
    const chart = `${analyzerPanel("waveform")} canvas`;

    // Starting the transport publishes its position, so the rule lands on the chart...
    const idle = await stableRowSignature(chart);
    expect(await playheadOnChart(chart, idle)).toBe(true);

    // ...and stopping keeps it (dimmed): the playhead is transport state now, so it
    // persists at the last position instead of being erased with the preview.
    await stopTransport();
    await waitFor(
      async () => (await rowSignature(chart)) !== idle,
      "the playhead was erased from the chart after the transport stopped",
    );
    await closeTool("waveform");
  });

  it("Q5 — the playhead appears on a canvas heatmap while previewing", async () => {
    await stopTransport();
    await openTool("spectrogram");
    await waitForAnalyzer("spectrogram");
    const chart = `${analyzerPanel("spectrogram")} canvas`;

    const idle = await stableRowSignature(chart);
    expect(await playheadOnChart(chart, idle)).toBe(true);
    // Stopping keeps the playhead (dimmed), not erases it.
    await stopTransport();
    await waitFor(
      async () => (await rowSignature(chart)) !== idle,
      "the playhead was erased from the heatmap after the transport stopped",
    );
    await closeTool("spectrogram");
  });

  it("Q3 — an annotation can be dropped at the playhead", async () => {
    await stopTransport();

    // Move the analysis window so it does *not* start at the source start: an annotation placed
    // at the transport's position must then land inside the window, not at 0.
    await dragTimelineHandle("start", 140);
    const moved = await readout();
    expect(moved.startsWith("0:00.00")).toBe(false);

    await (await $(SEL.timelinePreview)).click();
    await waitFor(async () => await transportPlaying(), "the transport never started the preview");
    await (await $(SEL.timelineAnnotationAtCursor)).click();
    await waitFor(async () => (await count(ROW)) === 1, "no annotation appeared at the playhead");

    // The transport's position is where the window starts, so the annotation is there — proof it
    // was placed at the playhead rather than at the source start.
    const meta = (await browser.execute(
      () => document.querySelector(".annotation-row-meta")?.textContent?.trim() ?? "",
    )) as string;
    expect(meta).toMatch(/[0-9]/);
    expect(meta).not.toContain("0.000 s");

    await stopTransport();
  });

  it("Q4 — the Timeline grows a scrollbar when zoomed in", async () => {
    // Zoom the *view* with a plain vertical wheel (a mouse needs no modifier) without
    // touching the analysis window. Re-dispatch it until the thumb appears: one synthetic
    // wheel can be swallowed while the WebView is busy, so a single dispatch is a race
    // rather than a gesture. The loop stops on the first thumb, so it cannot over-zoom the
    // view past what is asserted.
    await browser.waitUntil(
      async () => {
        await wheelOver(SEL.timelineCanvas, -240);
        return (await count(SEL.timelineScrollThumb)) > 0;
      },
      {
        timeout: 30_000,
        interval: 500,
        timeoutMsg: "the Timeline never showed a scroll thumb when zoomed in",
      },
    );
    expect(await count(SEL.timelineScroll)).toBe(1);
  });

  it("Q6 — moving the window reloads a playing preview onto the new window", async () => {
    await stopTransport();
    // Start from a clean timeline/view, then leave the window room to slide: a
    // full-width window has nowhere to move, so pull its end in first. Wait for the
    // reset: the menu event returns before the project is actually cleared.
    await newEmptyProject();
    await openFixture("sine440");
    await waitFor(() => canvasHasInk(SEL.timelineCanvas), "the timeline never rendered");
    await dragTimelineHandle("end", -160);
    const before = await readout();

    await (await $(SEL.timelinePreview)).click();
    await waitFor(async () => await transportPlaying(), "the transport never started the preview");

    // Count only what the move itself issues.
    await startInvokeCounts();
    await dragTimelineWindow(120, 12);

    // The region reload is debounced to the settle, so wait for it rather than assuming
    // the gesture's pause covered a throttled timer.
    await waitFor(
      async () => (await lastInvokeArgs("preview_region")) != null,
      "the transport never reloaded the preview after the window moved",
    );
    const counts = await takeInvokeCounts();
    const moved = await readout();
    expect(moved).not.toBe(before);

    // One reload for the whole gesture (not one per pointer move), carrying the *new*
    // window instead of the stale region the preview started on.
    expect(counts.preview_region ?? 0).toBe(1);
    const [startSecs, endSecs] = windowSeconds(moved);
    const args = await lastInvokeArgs("preview_region");
    expect(args?.start).toBeCloseTo(startSecs, 2);
    expect(args?.end).toBeCloseTo(endSecs, 2);

    await stopTransport();
  });
});

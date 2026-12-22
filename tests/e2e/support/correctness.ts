/**
 * Captured-request helpers (M50.E): the UI's `run_analysis` request and assertions on
 * its window, shared params and per-tool options.
 */
import { invokeCore, lastInvokeRequest } from "./ipc.ts";
import { manifestRequest, repr, type AnalysisRequestLike } from "./golden.ts";

export type { AnalysisRequestLike };

/** The latest `run_analysis` request the UI sent (without the non-serializable channel). */
export async function lastRunAnalysisRequest(): Promise<AnalysisRequestLike | null> {
  const request = await lastInvokeRequest("run_analysis");
  return (request as AnalysisRequestLike | null) ?? null;
}

/** Wait until the UI has sent a `run_analysis` request for `tool`. */
export async function waitForRunRequest(
  tool: string,
  timeout = 30_000,
): Promise<AnalysisRequestLike> {
  let request: AnalysisRequestLike | null = null;
  await browser.waitUntil(
    async () => {
      request = await lastRunAnalysisRequest();
      return request != null && request.tool === tool;
    },
    { timeout, timeoutMsg: `the UI never sent run_analysis for "${tool}"` },
  );
  return request as unknown as AnalysisRequestLike;
}

/** Call the real backend directly with the same request shape the UI sends. */
export async function directRunAnalysis<T = unknown>(
  request: AnalysisRequestLike,
): Promise<{ summary: unknown; result: T }> {
  return invokeCore<{ summary: unknown; result: T }>(
    "run_analysis",
    {
      request: {
        tool: request.tool,
        start: request.start,
        end: request.end,
        params: request.params,
        options: request.options,
        shape: request.shape ?? "full",
        requestId: request.requestId ?? 0,
      },
    },
    { progress: true },
  );
}

function assertNumberClose(actual: number, expected: number, atol: number, label: string): void {
  if (!(Math.abs(actual - expected) <= atol)) {
    throw new Error(`${label}: expected ${expected}, got ${actual} (tolerance ${atol})`);
  }
}

/** Assert a captured request's window equals the expected source-seconds interval. */
export function assertRequestWindow(
  request: AnalysisRequestLike,
  start: number,
  end: number,
  atol = 1e-6,
): void {
  assertNumberClose(request.start, start, atol, "request.start");
  assertNumberClose(request.end, end, atol, "request.end");
}

/** Assert each expected shared param is present with its expected value. */
export function assertRequestParams(
  request: AnalysisRequestLike,
  expected: Record<string, unknown>,
): void {
  for (const [key, want] of Object.entries(expected)) {
    if (!(key in request.params)) throw new Error(`request.params.${key} is absent`);
    const got = request.params[key];
    if (typeof want === "number" && typeof got === "number") {
      assertNumberClose(got, want, 1e-9, `request.params.${key}`);
    } else if (got !== want) {
      throw new Error(`request.params.${key}: expected ${repr(want)}, got ${repr(got)}`);
    }
  }
}

/** Assert each expected per-tool option is present with its expected value. */
export function assertRequestOptions(
  request: AnalysisRequestLike,
  expected: Record<string, unknown>,
): void {
  for (const [key, want] of Object.entries(expected)) {
    if (!(key in request.options)) throw new Error(`request.options.${key} is absent`);
    const got = request.options[key];
    if (typeof want === "number" && typeof got === "number") {
      assertNumberClose(got, want, 1e-6, `request.options.${key}`);
    } else if (got !== want) {
      throw new Error(`request.options.${key}: expected ${repr(want)}, got ${repr(got)}`);
    }
  }
}

/** Assert a captured request matches a manifest analysis's tool/window/params/options. */
export function assertRequestMatchesManifest(
  fixtureName: string,
  analysisId: string,
  request: AnalysisRequestLike,
  windowAtol = 1e-6,
): void {
  const expected = manifestRequest(fixtureName, analysisId);
  if (request.tool !== expected.tool) {
    throw new Error(`request.tool: expected ${expected.tool}, got ${request.tool}`);
  }
  assertRequestWindow(request, expected.start, expected.end, windowAtol);
  assertRequestParams(request, expected.params);
  assertRequestOptions(request, expected.options);
}

/** The independent first-sample rule: `ceil(start * sampleRate) / sampleRate`. */
export function firstSampleStart(start: number, sampleRate: number, fullFrames?: number): number {
  let first = Math.ceil(start * sampleRate);
  if (fullFrames != null) first = Math.max(0, Math.min(fullFrames, first));
  return first / sampleRate;
}

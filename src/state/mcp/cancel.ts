import { invoke } from "../../lib/ipc";
import { nextAnalysisRequestId } from "../analyzer/analysis";

/**
 * Cancellation for in-flight MCP tool calls (M49.F follow-up).
 *
 * The built-in agent's tools run in this window through `mcp:request`. Stopping an agent
 * run must abandon the tool call in progress — and any calls queued behind it — instead
 * of waiting for the core compute to finish. The core's `cancel_analysis` token stops the
 * analysis / graph / compare computation; this module coordinates the frontend side.
 */

let epoch = 0;
let active: AbortController | null = null;

/** The current cancellation epoch, captured when a request arrives. */
export function toolCallEpoch(): number {
  return epoch;
}

/** Whether a stop happened after a request was received. */
export function cancelledSince(receivedEpoch: number): boolean {
  return receivedEpoch !== epoch;
}

/** Mark a call as active and hand back its abort signal. */
export function beginToolCall(): AbortSignal {
  const controller = new AbortController();
  active = controller;
  return controller.signal;
}

/** Release the active call when it finishes (only if it is still the current one). */
export function endToolCall(signal: AbortSignal): void {
  if (active?.signal === signal) active = null;
}

/** Abandon the active tool call and every request queued before now (the stop button). */
export function cancelActiveToolCalls(): void {
  epoch += 1;
  active?.abort();
  active = null;
}

/**
 * A cancel token for one core analysis / graph / compare run, wired to a tool-call
 * signal: aborting the signal issues `cancel_analysis` with this request id. Call
 * `release` when the run settles.
 */
export function beginAnalysisRequest(signal?: AbortSignal): {
  requestId: number;
  release: () => void;
} {
  const requestId = nextAnalysisRequestId();
  const cancel = () => void invoke("cancel_analysis", { requestId }).catch(() => undefined);
  signal?.addEventListener("abort", cancel, { once: true });
  return {
    requestId,
    release: () => signal?.removeEventListener("abort", cancel),
  };
}

import type { Backend } from "../../bindings/Backend";

/**
 * Per-call context handed to a frontend MCP handler (M49.B).
 *
 * `backend` is fixed by the core when the run is constructed (the switch + follow
 * state); it is never a tool argument and never in a schema.
 */
export interface CallContext {
  /** The resolved project window label the call is routed to. */
  target?: string;
  backend: Backend;
  /** Aborted when the agent stop button abandons this call. */
  signal?: AbortSignal;
}

/**
 * Whether this call may follow the UI — focus and reveal tabs, raise windows, move the
 * visible viewport. `live-visible` follows; a silent-live call keeps its state side
 * effects and skips the focus-and-reveal ones. `detached` never reaches the window.
 */
export function followsView(backend: Backend): boolean {
  return backend === "live-visible";
}

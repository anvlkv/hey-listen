import type { Backend } from "../../bindings/Backend";
import { didYouMean } from "../../lib/nearest";
import type { Args } from "./args";
import { HANDLERS, type Handler } from "./handlers";

/**
 * MCP tool dispatch (M9).
 *
 * The Rust core owns the MCP server (protocol + transport; see
 * `src-tauri/src/mcp/`). For every `tools/call` it emits `mcp:request` to this
 * project window, which runs the tool here and answers through the `mcp_respond`
 * command. So the agent drives the **same** stores and commands the UI does — an
 * agent action is reflected in the live window, and the window's state is what the
 * agent observes.
 *
 * The tool catalog (names + schemas) lives in `src-tauri/src/mcp/tools/` and its ids
 * are the generated `McpTool` union; [`HANDLERS`] is a `Record` over that union, so the
 * catalog and the handlers cannot drift (M49.A).
 */

/** Lookup by the wire string (the table itself is typed by `McpTool`). */
const TABLE: Partial<Record<string, Handler>> = HANDLERS;

/**
 * Dispatch one tool by name. Throws (bubbled to the agent) on failure.
 *
 * `backend` is the execution backend the core named when it emitted the request (M49.B);
 * handlers gate their view-following side effects on it.
 */
export async function run(
  tool: string,
  args: Args,
  backend: Backend,
  target?: string,
  signal?: AbortSignal,
): Promise<unknown> {
  const handler = TABLE[tool];
  if (!handler) {
    throw new Error(`unknown tool: ${tool}${didYouMean(tool, Object.keys(HANDLERS))}`);
  }
  return handler(args, { backend, target, signal });
}

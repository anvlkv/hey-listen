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
 * are the generated `McpTool` union; `handlers.ts` is a `Record` over that union, so the
 * two cannot drift (M49.A).
 */
export { initMcp } from "./bridge";

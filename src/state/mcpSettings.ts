import { invoke } from "../lib/ipc";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { createSignal } from "solid-js";
import type { McpStatus } from "../bindings/McpStatus";
import type { CopiedSkills } from "../bindings/CopiedSkills";
import { activeTab, isAgentTab, showTab, sidebarOpen } from "./activityBar";

/**
 * MCP / AI-surface control (M9 follow-up, M49.F).
 *
 * The Rust core owns the MCP server, its port, and the persisted settings; this
 * module is a thin view over the `get_mcp_status` / `set_mcp_config` commands (which
 * are the only writer), plus a `writeText` helper for the copyable config snippet.
 * The plugin store has no cross-instance sync, so keeping the core authoritative —
 * and the popover a view — avoids diverging copies.
 *
 * The surface switch (Off / MCP / Agent) lives here as UI chrome: it is persisted in
 * localStorage, keeps the MCP server enabled exactly in MCP mode, and opens/leaves the
 * agent rails in Agent mode (the follow bit stays in each mode's own settings).
 */

/** The default port shown when nothing is configured (mirrors `mcp::DEFAULT_PORT`). */
export const DEFAULT_MCP_PORT = 47100;

/** Which console entry a config snippet points at. */
export type McpEntry = "bridge" | "cli";

/** Which AI surface the app is currently exposing. */
export type SurfaceMode = "off" | "mcp" | "agent";

const SURFACE_STORAGE_KEY = "hey-listen:surface";

function loadSurfaceMode(): SurfaceMode | null {
  try {
    const raw = localStorage.getItem(SURFACE_STORAGE_KEY);
    return raw === "off" || raw === "mcp" || raw === "agent" ? raw : null;
  } catch {
    return null;
  }
}

function saveSurfaceMode(mode: SurfaceMode) {
  try {
    localStorage.setItem(SURFACE_STORAGE_KEY, mode);
  } catch {
    // Not persisting is fine; the switch still works for this session.
  }
}

const [surfaceMode, setSurfaceModeSignal] = createSignal<SurfaceMode>(loadSurfaceMode() ?? "off");
const [mcpStatus, setMcpStatus] = createSignal<McpStatus | null>(null);
/** True while a `set_mcp_config` round-trip is in flight (disables the controls). */
const [mcpBusy, setMcpBusy] = createSignal(false);

export { mcpBusy, mcpStatus, surfaceMode };

/** Pull the current MCP status from the core. */
export async function refreshMcpStatus(): Promise<void> {
  try {
    setMcpStatus(await invoke<McpStatus>("get_mcp_status"));
  } catch (err) {
    console.error("could not read the MCP status", err);
  }
}

/** Toggle the server on/off, keeping the configured port and follow state. */
async function setMcpEnabled(enabled: boolean): Promise<void> {
  await applyMcpConfig({
    enabled,
    port: mcpStatus()?.port ?? DEFAULT_MCP_PORT,
    follow: mcpStatus()?.follow ?? true,
  });
}

/** Set the port, keeping the enabled state and follow state. */
export async function setMcpPort(port: number): Promise<void> {
  await applyMcpConfig({
    enabled: mcpStatus()?.enabled ?? false,
    port,
    follow: mcpStatus()?.follow ?? true,
  });
}

/**
 * Toggle whether an agent session follows this window. Off serves a detached headless
 * session that never touches the loaded project; on forwards each call to the window.
 */
export async function setMcpFollow(follow: boolean): Promise<void> {
  await applyMcpConfig({
    enabled: mcpStatus()?.enabled ?? false,
    port: mcpStatus()?.port ?? DEFAULT_MCP_PORT,
    follow,
  });
}

async function applyMcpConfig(config: {
  enabled: boolean;
  port: number;
  follow: boolean;
}): Promise<void> {
  setMcpBusy(true);
  try {
    setMcpStatus(await invoke<McpStatus>("set_mcp_config", { config }));
  } catch (err) {
    console.error("could not update the MCP config", err);
  } finally {
    setMcpBusy(false);
  }
}

/** Apply the server side of a surface mode (MCP on only in MCP mode). */
async function reconcileSurface(mode: SurfaceMode): Promise<void> {
  const enabled = mcpStatus()?.enabled ?? false;
  const wantEnabled = mode === "mcp";
  if (enabled !== wantEnabled) await setMcpEnabled(wantEnabled);
}

function enterAgentRails() {
  if (!isAgentTab(activeTab()) || !sidebarOpen()) showTab("chat");
}

/**
 * Restore the saved surface on startup. Without a saved choice, derive it from the
 * core's MCP state so an existing MCP user keeps their server running.
 */
export async function initSurface(): Promise<void> {
  await refreshMcpStatus();
  const stored = loadSurfaceMode();
  if (!stored) {
    const derived: SurfaceMode = mcpStatus()?.enabled ? "mcp" : "off";
    setSurfaceModeSignal(derived);
    saveSurfaceMode(derived);
    return;
  }
  setSurfaceModeSignal(stored);
  await reconcileSurface(stored);
  if (stored === "agent") enterAgentRails();
}

/** Switch the AI surface (Off / MCP / Agent), applying the server + sidebar state. */
export async function setSurfaceMode(mode: SurfaceMode): Promise<void> {
  setSurfaceModeSignal(mode);
  saveSurfaceMode(mode);
  if (mode === "agent") enterAgentRails();
  else if (isAgentTab(activeTab())) showTab("sources");
  await reconcileSurface(mode);
}

/** Write text to the system clipboard (via the plugin, not WKWebView's flaky API). */
export async function copyText(text: string): Promise<void> {
  await writeText(text);
}

/**
 * Pick a destination folder (native dialog) and copy the bundled agent skills into it.
 * Resolves to `null` when the picker is cancelled, and rejects when the copy fails.
 */
export async function installSkills(): Promise<CopiedSkills | null> {
  const destination = await invoke<string | null>("pick_directory", {
    title: "Install agent skills",
  });
  if (!destination) return null;
  return invoke<CopiedSkills>("copy_skills", { destination });
}

/** The endpoint shown in the status line, or `null` when not listening. */
export function mcpEndpoint(status: McpStatus): string | null {
  const port = mcpEffectivePort(status);
  return status.listening && port ? `127.0.0.1:${port}` : null;
}

/**
 * The port actually in effect: the **bound** port while listening (which can differ
 * from the configured one after a free-port fallback, or when the configured port is
 * `0`/auto), else the configured port, else the default.
 *
 * Both the status line and the port field read this, so the field never disagrees
 * with what is listening (e.g. configured `0` but bound `51640`).
 */
export function mcpEffectivePort(status: McpStatus): number {
  return status.boundPort ?? (status.port || DEFAULT_MCP_PORT);
}

/** A ready-to-paste MCP-client config snippet for one of the two console entries. */
export function mcpSnippet(status: McpStatus, entry: McpEntry): string {
  const command = (entry === "cli" ? status.cliBinary : status.bridgeBinary) ?? "";
  const args = entry === "cli" ? ["--mcp"] : [];
  return JSON.stringify({ mcpServers: { "hey-listen": { command, args } } }, null, 2);
}

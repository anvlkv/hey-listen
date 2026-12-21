import { createSignal } from "solid-js";
import type { CoopConfig } from "../bindings/CoopConfig";
import type { CoopStatus } from "../bindings/CoopStatus";
import { invoke } from "../lib/ipc";

/**
 * Co-op mode state (M49 follow-up): the dedicated single-tool MCP endpoint that lets an
 * external agent delegate tasks to the built-in agent. The Rust core owns the listener
 * and persistence; this module is a thin view over `get_coop_status` /
 * `set_coop_config`, plus the client config snippet.
 */

/** Mirrors `mcp::coop::DEFAULT_COOP_PORT`. */
const DEFAULT_COOP_PORT = 47101;

const [coopStatus, setCoopStatus] = createSignal<CoopStatus | null>(null);
const [coopBusy, setCoopBusy] = createSignal(false);

export { coopBusy, coopStatus };

/** Pull the current co-op status from the core. */
export async function refreshCoopStatus(): Promise<void> {
  try {
    setCoopStatus(await invoke<CoopStatus>("get_coop_status"));
  } catch (err) {
    console.error("could not read the co-op status", err);
  }
}

async function applyCoopConfig(config: CoopConfig): Promise<void> {
  setCoopBusy(true);
  try {
    setCoopStatus(await invoke<CoopStatus>("set_coop_config", { config }));
  } catch (err) {
    console.error("could not update the co-op config", err);
  } finally {
    setCoopBusy(false);
  }
}

/** Toggle the dedicated co-op endpoint, keeping the configured port. */
export async function setCoopEnabled(enabled: boolean): Promise<void> {
  await applyCoopConfig({ enabled, port: coopStatus()?.port ?? DEFAULT_COOP_PORT });
}

/** The endpoint shown in the status line, or `null` when not listening. */
export function coopEndpoint(status: CoopStatus): string | null {
  const port = status.boundPort ?? status.port;
  return status.listening && port ? `127.0.0.1:${port}` : null;
}

/** A ready-to-paste MCP-client config snippet for the co-op endpoint. */
export function coopSnippet(status: CoopStatus): string {
  const command = status.bridgeBinary ?? "";
  return JSON.stringify(
    { mcpServers: { "hey-listen-coop": { command, args: ["--coop"] } } },
    null,
    2,
  );
}

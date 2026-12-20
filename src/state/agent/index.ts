import type { UnlistenFn } from "@tauri-apps/api/event";
import { refreshAgentConfig } from "./config";
import { initAgentSessions, listenAgentEvents } from "./sessions";

export * from "./config";
export * from "./sessions";

/**
 * Initialise the agent UI state: subscribe to the event feed, read the config and
 * load the session list + active transcript. Returns the listener disposer.
 */
export async function initAgent(): Promise<UnlistenFn> {
  const listener = await listenAgentEvents();
  await Promise.all([refreshAgentConfig(), initAgentSessions()]);
  return listener;
}

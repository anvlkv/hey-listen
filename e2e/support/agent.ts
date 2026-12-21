/**
 * Built-in agent E2E helpers (M49): the AI surface popover, the agent config/session
 * commands, and driving the Chat composer. The surface switch helpers are shared with
 * `l-mcp-ui`, and `v-agent` drives the real loop over the `e2e-mock` sentinel model
 * (`src-tauri/src/agent/model.rs`).
 */
import type { AgentConfig } from "../../src/bindings/AgentConfig";
import type { AgentSession } from "../../src/bindings/AgentSession";
import type { AgentTranscriptItem } from "../../src/bindings/AgentTranscriptItem";
import type { SurfaceMode } from "../../src/state/mcpSettings";
import { SEL, agentChatEntryKind } from "./selectors.ts";
import { click, count, waitFor } from "./dom.ts";
import { invokeCore } from "./ipc.ts";
import { dismissPopovers } from "./popups.ts";

/** The `localStorage` key the agent sessions store persists the active id under (M49.F). */
const ACTIVE_STORAGE_KEY = "hey-listen:agent-active-session";

/** One rendered Chat transcript entry (its `data-kind` and text). */
export interface AgentEntry {
  kind: string;
  text: string;
}

/** Open the AI surface popover and wait for its panel. */
export async function openSurface(): Promise<void> {
  await dismissPopovers();
  await click(SEL.toolbarSurface);
  await waitFor(async () => (await count(".pop-panel")) > 0, "the surface popover did not open");
}

/** Select one surface mode (Off / MCP / Agent). */
export async function chooseSurfaceMode(mode: SurfaceMode): Promise<void> {
  await click(`[data-testid="surface.mode.${mode}"]`);
}

/** Read the persisted agent configuration. */
export async function getAgentConfig(): Promise<AgentConfig> {
  return invokeCore<AgentConfig>("get_agent_config");
}

/** Persist a full agent configuration (normalized by the core). */
export async function setAgentConfig(config: AgentConfig): Promise<AgentConfig> {
  return invokeCore<AgentConfig>("set_agent_config", { config });
}

/** Persist a patch onto the current configuration. */
async function patchAgentConfig(patch: Partial<AgentConfig>): Promise<AgentConfig> {
  const current = await getAgentConfig();
  return setAgentConfig({ ...current, ...patch });
}

/** Refresh the frontend settings from the core and read the model input's value. */
async function agentModelInputValue(): Promise<string | null> {
  return (await browser.execute((sel: string) => {
    const el = document.querySelector(sel) as HTMLInputElement | null;
    return el ? el.value : null;
  }, SEL.agentModel)) as string | null;
}

/**
 * Change the configured model and wait for the AI popover to re-read it from the core.
 * Used by the agent spec to switch the E2E mock sentinel between its scripts.
 */
export async function setAgentModel(model: string): Promise<void> {
  await patchAgentConfig({ model });
  await openSurface();
  await waitFor(
    async () => (await agentModelInputValue()) === model,
    `the agent settings did not show the model ${model}`,
  );
  await dismissPopovers();
}

/** Every persisted agent session, newest activity first. */
export async function listAgentSessions(): Promise<AgentSession[]> {
  return invokeCore<AgentSession[]>("agent_list_sessions");
}

/** One persisted session's display transcript (the reopen path's command). */
export async function sessionMessages(sessionId: string): Promise<AgentTranscriptItem[]> {
  return invokeCore<AgentTranscriptItem[]>("agent_session_messages", { sessionId });
}

/** Remove one session through the core. */
export async function deleteAgentSession(sessionId: string): Promise<void> {
  await invokeCore("agent_delete_session", { sessionId });
}

/** Show the Chat rail without collapsing it. */
async function showAgentChat(): Promise<void> {
  if ((await count(SEL.agentChat)) > 0) return;
  await click(SEL.activityChat);
  await waitFor(async () => (await count(SEL.agentChat)) > 0, "the Chat rail did not open");
}

/** Show the Sessions rail without collapsing it. */
export async function showAgentSessions(): Promise<void> {
  if ((await count(SEL.agentSessions)) > 0) return;
  await click(SEL.activitySessions);
  await waitFor(async () => (await count(SEL.agentSessions)) > 0, "the Sessions rail did not open");
}

/** The frontend's active session id (its persisted selection under `localStorage`). */
async function activeSessionId(): Promise<string | null> {
  return (await browser.execute((key: string) => localStorage.getItem(key), ACTIVE_STORAGE_KEY)) as
    string | null;
}

/** Start a new chat from the Chat header and wait until the UI has selected it. */
export async function newAgentChat(): Promise<string> {
  await showAgentChat();
  const before = new Set((await listAgentSessions()).map((session) => session.id));
  await click(SEL.agentNewSession);
  let created = "";
  await waitFor(async () => {
    created = (await listAgentSessions()).find((session) => !before.has(session.id))?.id ?? "";
    return created !== "";
  }, "a new agent session was not created");
  await waitFor(
    async () => (await activeSessionId()) === created && (await count(SEL.agentChatEmpty)) > 0,
    "the new chat did not become the active session",
  );
  return created;
}

/** Read the Chat transcript entries currently rendered. */
export async function agentEntries(): Promise<AgentEntry[]> {
  return (await browser.execute(
    (sel: string) =>
      Array.from(document.querySelectorAll(sel)).map((el) => ({
        kind: el.getAttribute("data-kind") ?? "",
        text: (el.textContent ?? "").trim(),
      })),
    SEL.agentChatEntry,
  )) as AgentEntry[];
}

/** Type into the agent composer and click Send (waiting for it to enable). */
export async function sendAgentMessage(text: string): Promise<void> {
  await browser.execute(
    (sel: string, value: string) => {
      const el = document.querySelector(sel) as HTMLTextAreaElement | null;
      if (!el) throw new Error(`no agent input for ${sel}`);
      el.focus();
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
      setter?.call(el, value);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    },
    SEL.agentChatInput,
    text,
  );
  await waitFor(
    async () =>
      (await browser.execute((sel: string) => {
        const el = document.querySelector(sel) as HTMLButtonElement | null;
        return !!el && !el.disabled;
      }, SEL.agentChatSend)) as boolean,
    "the agent send button did not enable",
  );
  await click(SEL.agentChatSend);
}

/** Wait until the active run has no running indicator or cancel button. */
export async function waitForAgentIdle(): Promise<void> {
  await waitFor(
    async () =>
      (await count(SEL.agentChatRunning)) === 0 && (await count(SEL.agentChatCancel)) === 0,
    "the agent run did not finish",
  );
}

/** Wait for the assistant answer in the transcript, then for the run to finish. */
export async function waitForAgentAnswer(answer: string): Promise<void> {
  await waitFor(async () => {
    const entries = await agentEntries();
    return entries.some((entry) => entry.kind === "assistant" && entry.text.includes(answer));
  }, "the agent answer did not appear in the transcript");
  await waitForAgentIdle();
}

/** A selector for a rendered tool row's successful result marker. */
export function agentToolOk(): string {
  return `${agentChatEntryKind("tool")} .agent-tool-status[data-ok="true"]`;
}

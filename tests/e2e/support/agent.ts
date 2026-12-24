/**
 * Built-in agent E2E helpers (M49): the AI surface popover, the agent config/session
 * commands, and driving the Chat composer. The surface switch helpers are shared with
 * `l-mcp-ui`, and `v-agent` drives the real loop over the `e2e-mock` sentinel model
 * (`src-tauri/src/agent/model.rs`).
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AgentConfig } from "../../../src/bindings/AgentConfig";
import type { AgentSession } from "../../../src/bindings/AgentSession";
import type { AgentTranscriptItem } from "../../../src/bindings/AgentTranscriptItem";
import type { SurfaceMode } from "../../../src/state/mcpSettings";
import { SEL, agentChatEntryKind, agentSessionDeleteRow, agentSessionRow } from "./selectors.ts";
import { click, count, waitFor } from "./dom.ts";
import { invokeCore } from "./ipc.ts";
import { dismissPopovers } from "./popups.ts";

/** The `localStorage` key the agent sessions store persists the active id under (M49.F). */
const ACTIVE_STORAGE_KEY = "hey-listen:agent-active-session";

/** The `localStorage` key the AI surface switch persists its mode under (M49.F). */
const SURFACE_STORAGE_KEY = "hey-listen:surface";

/** The E2E-only sentinel model served by the `e2e` Cargo feature (`agent/model.rs`). */
export const AGENT_MOCK_MODEL = "e2e-mock";

/**
 * The capture-friendly alias of the same scripted model (`agent/model.rs`), so screenshots
 * show a plausible local model instead of the sentinel id.
 */
export const AGENT_CAPTURE_MODEL = "deepseek-r1:8b";

/** The workspace the capture scenes point the agent at (a real folder in the repo). */
const CAPTURE_WORKSPACE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "video",
  "story-assets",
);

/** The prompt that drives the mock's scripted state + centroid + answer run. */
export const AGENT_MOCK_PROMPT = "Where is the loop brightest, and where does it go dark?";

/** The final answer the mock model streams after its tool calls. */
export const AGENT_MOCK_ANSWER =
  "The loop is brightest around 59.2 s: the spectral centroid peaks at about 2022 Hz there, " +
  "and falls to about 112 Hz near 63.9 s — the darkest point. I measured spectralCentroid " +
  "over the 52.0–83.2 s window; the chart is above and the project is unchanged.";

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
  const selector = `[data-testid="surface.mode.${mode}"]`;
  // The mode buttons are disabled while a `set_mcp_config` round-trip is in flight and a
  // click on a disabled button is dropped; wait until it accepts the click.
  await waitFor(async () => {
    const disabled = (await browser.execute((sel: string) => {
      const el = document.querySelector(sel) as HTMLButtonElement | null;
      return el ? el.disabled : true;
    }, selector)) as boolean;
    return !disabled;
  }, `the surface mode "${mode}" stayed disabled`);
  await click(selector);
}

/** The persisted AI surface mode (`off` when none was stored). */
async function getSurfaceMode(): Promise<SurfaceMode> {
  const mode = (await browser.execute((key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }, SURFACE_STORAGE_KEY)) as string | null;
  return mode === "mcp" || mode === "agent" ? mode : "off";
}

/** Read the persisted agent configuration. */
export async function getAgentConfig(): Promise<AgentConfig> {
  return invokeCore<AgentConfig>("get_agent_config");
}

/** Persist a full agent configuration (normalized by the core). */
export async function setAgentConfig(config: AgentConfig): Promise<AgentConfig> {
  return invokeCore<AgentConfig>("set_agent_config", { config });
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

/** Show the Chat rail without collapsing it, and leave history if it is open. */
export async function showAgentChat(): Promise<void> {
  if ((await count(SEL.agentChat)) === 0) {
    await click(SEL.activityChat);
    await waitFor(async () => (await count(SEL.agentChat)) > 0, "the Chat rail did not open");
  }
  if ((await count(SEL.agentHistory)) > 0) {
    await click(SEL.agentHistoryToggle);
    await waitFor(async () => (await count(SEL.agentHistory)) === 0, "history did not close");
  }
}

/** Open History from the back button in front of the Chat title. */
export async function showAgentHistory(): Promise<void> {
  if ((await count(SEL.agentHistory)) > 0) return;
  await showAgentChat();
  await click(SEL.agentHistoryToggle);
  await waitFor(async () => (await count(SEL.agentHistory)) > 0, "history did not open");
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

/** Wait until the Chat composer is enabled (the frontend has read a configured model). */
export async function waitForAgentComposer(): Promise<void> {
  await waitFor(
    async () =>
      (await browser.execute((sel: string) => {
        const el = document.querySelector(sel) as HTMLTextAreaElement | null;
        return !!el && !el.disabled;
      }, SEL.agentChatInput)) as boolean,
    "the agent composer stayed disabled with the mock model configured",
  );
}

/** The caller's agent config, surface mode and sessions; used to restore after a capture. */
export interface MockAgentState {
  config: AgentConfig;
  surfaceMode: SurfaceMode;
  sessionIds: string[];
}

/**
 * Configure the E2E mock model and switch the AI surface to Agent mode (opening Chat).
 * Returns the state to hand to [`stopMockAgent`]; cleans up itself if setup fails.
 */
export async function startMockAgent(): Promise<MockAgentState> {
  const state: MockAgentState = {
    config: await getAgentConfig(),
    surfaceMode: await getSurfaceMode(),
    sessionIds: [],
  };
  try {
    await setAgentConfig({
      ...state.config,
      provider: "ollama",
      model: AGENT_CAPTURE_MODEL,
      baseUrl: null,
      workspace: CAPTURE_WORKSPACE,
      follow: true,
      thinking: "off",
    });
    await openSurface();
    await chooseSurfaceMode("agent");
    await dismissPopovers();
    await showAgentChat();
    await waitForAgentComposer();
  } catch (err) {
    await stopMockAgent(state);
    throw err;
  }
  return state;
}

/** Delete every session currently stored (used by a capture to start from clean history). */
export async function clearAllAgentSessions(): Promise<void> {
  for (const session of await listAgentSessions()) {
    await deleteAgentSession(session.id).catch(() => {});
  }
}

/** Cancel and delete the given sessions, preferring their History row when it is listed. */
export async function deleteAgentSessions(ids: string[]): Promise<void> {
  for (const id of ids) {
    await invokeCore("agent_cancel", { sessionId: id }).catch(() => {});
  }
  await showAgentHistory().catch(() => {});
  for (const id of [...ids]) {
    if ((await count(agentSessionRow(id))) > 0) {
      await click(agentSessionDeleteRow(id)).catch(() => {});
      await waitFor(
        async () => (await count(agentSessionRow(id))) === 0,
        `the session ${id} was not removed from History`,
        5000,
      ).catch(async () => {
        await deleteAgentSession(id).catch(() => {});
      });
    } else {
      await deleteAgentSession(id).catch(() => {});
    }
  }
}

/** Delete the sessions a capture created, then restore the original config and surface mode. */
export async function stopMockAgent(state: MockAgentState): Promise<void> {
  if (state.sessionIds.length > 0) {
    await showAgentChat().catch(() => {});
    await deleteAgentSessions(state.sessionIds);
    state.sessionIds.length = 0;
    await showAgentChat().catch(() => {});
  }
  await setAgentConfig(state.config).catch(() => {});
  await openSurface().catch(() => {});
  await chooseSurfaceMode(state.surfaceMode).catch(() => {});
  await dismissPopovers().catch(() => {});
}

/** Start a fresh chat, send the prompt (the mock question by default), wait for the answer. */
export async function runMockAgentChat(
  state: MockAgentState,
  prompt: string = AGENT_MOCK_PROMPT,
): Promise<string> {
  const sessionId = await newAgentChat();
  state.sessionIds.push(sessionId);
  await sendAgentMessage(prompt);
  await waitForAgentAnswer(AGENT_MOCK_ANSWER);
  return sessionId;
}

import { createSignal, untrack } from "solid-js";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { errorMessage, invoke } from "../../lib/ipc";
import { cancelActiveToolCalls } from "../mcp/cancel";
import {
  chatFromTranscript,
  reduceAgentEvent,
  titleFromMessage,
  type AgentChatItem,
} from "../../lib/agentChat";
import type { AgentEvent } from "../../bindings/AgentEvent";
import type { AgentSession } from "../../bindings/AgentSession";
import type { AgentTranscriptItem } from "../../bindings/AgentTranscriptItem";
import type { AgentUsage } from "../../bindings/AgentUsage";

/**
 * The global agent sessions store (M49.F): session list, active conversation,
 * streaming transcript, running state, and the `agent:event` feed.
 *
 * Sessions are app-global, not per-project. The active id is remembered across reloads;
 * chats are cached per session so switching is instant and a background run keeps
 * streaming into its own transcript.
 */

const ACTIVE_STORAGE_KEY = "hey-listen:agent-active-session";
const EVENT_NAME = "agent:event";

export const [agentSessions, setAgentSessions] = createSignal<AgentSession[]>([]);
export const [agentActiveId, setAgentActiveIdSignal] = createSignal<string | null>(loadActiveId());
export const [agentChats, setAgentChatsSignal] = createSignal<Record<string, AgentChatItem[]>>({});
/** The session with a run in flight (at most one, enforced by the core). */
export const [agentRunningId, setAgentRunningId] = createSignal<string | null>(null);
/** Live token accounting for the run in flight, before it is persisted on `done`. */
export const [agentRunUsage, setAgentRunUsage] = createSignal<Record<string, AgentUsage>>({});
export const [agentSessionsError, setAgentSessionsError] = createSignal<string | null>(null);

/** Messages typed while a run is in flight, sent once the active run finishes (FIFO). */
const queuedSends: { sessionId: string; message: string }[] = [];

function loadActiveId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function persistActiveId(id: string | null) {
  try {
    if (id) localStorage.setItem(ACTIVE_STORAGE_KEY, id);
    else localStorage.removeItem(ACTIVE_STORAGE_KEY);
  } catch {
    // Not persisting is fine; the selection still works for this session.
  }
}

function setActiveId(id: string | null) {
  setAgentActiveIdSignal(id);
  persistActiveId(id);
}

/** Replace one loaded chat's entries; never fabricate a partial transcript. */
function updateChat(id: string, update: (items: AgentChatItem[]) => AgentChatItem[]) {
  setAgentChatsSignal((chats) => {
    if (!(id in chats)) return chats;
    return { ...chats, [id]: update(chats[id]) };
  });
}

/** Load a session's persisted transcript into the cache when it is not loaded yet. */
export async function loadAgentChat(id: string, force = false): Promise<void> {
  if (!force && id in agentChats()) return;
  try {
    const transcript = await invoke<AgentTranscriptItem[]>("agent_session_messages", {
      sessionId: id,
    });
    setAgentChatsSignal((chats) => ({ ...chats, [id]: chatFromTranscript(transcript) }));
    setAgentSessionsError(null);
  } catch (err) {
    setAgentSessionsError(errorMessage(err));
  }
}

/** Refresh the session list, keeping the active selection valid. */
export async function refreshAgentSessions(): Promise<void> {
  try {
    const sessions = await invoke<AgentSession[]>("agent_list_sessions");
    setAgentSessions(sessions);
    setAgentSessionsError(null);
    const active = agentActiveId();
    if (active && !sessions.some((session) => session.id === active)) {
      setActiveId(sessions[0]?.id ?? null);
    }
  } catch (err) {
    setAgentSessionsError(errorMessage(err));
  }
}

/** Select a session and make sure its transcript is loaded. */
export async function selectAgentSession(id: string): Promise<void> {
  setActiveId(id);
  await loadAgentChat(id);
}

/** Create an empty global session, select it, and return it. */
export async function newAgentSession(): Promise<AgentSession | null> {
  try {
    const session = await invoke<AgentSession>("agent_new_session");
    setAgentSessions((sessions) => [session, ...sessions]);
    setAgentChatsSignal((chats) => ({ ...chats, [session.id]: [] }));
    setActiveId(session.id);
    setAgentSessionsError(null);
    return session;
  } catch (err) {
    setAgentSessionsError(errorMessage(err));
    return null;
  }
}

/** Delete a session; when it was active, select the next one (or none). */
export async function deleteAgentSession(id: string): Promise<void> {
  try {
    await invoke<void>("agent_delete_session", { sessionId: id });
    const remaining = agentSessions().filter((session) => session.id !== id);
    setAgentSessions(remaining);
    setAgentSessionsError(null);
    setAgentChatsSignal((chats) => {
      const next = { ...chats };
      delete next[id];
      return next;
    });
    for (let i = queuedSends.length - 1; i >= 0; i -= 1) {
      if (queuedSends[i].sessionId === id) queuedSends.splice(i, 1);
    }
    setAgentRunUsage((usage) => {
      const next = { ...usage };
      delete next[id];
      return next;
    });
    if (agentActiveId() === id) {
      const nextId = remaining[0]?.id ?? null;
      setActiveId(nextId);
      if (nextId) await loadAgentChat(nextId);
    }
  } catch (err) {
    setAgentSessionsError(errorMessage(err));
  }
}

/** Send a user message to the active session (creating one on the first turn).
 *
 * A message sent while a run is in flight is recorded in the transcript right away and
 * queued; it is sent once the active run finishes (the core allows one run at a time).
 */
export async function sendAgentMessage(raw: string): Promise<void> {
  const message = raw.trim();
  if (!message) return;
  let sessionId = agentActiveId();
  if (!sessionId) {
    const created = await newAgentSession();
    if (!created) return;
    sessionId = created.id;
  }
  await loadAgentChat(sessionId);
  if (!(sessionId in agentChats())) {
    setAgentChatsSignal((chats) => ({ ...chats, [sessionId]: [] }));
  }
  updateChat(sessionId, (items) => [...items, { kind: "user", text: message }]);
  setAgentSessions((sessions) =>
    sessions.map((session) =>
      session.id === sessionId && !session.title
        ? { ...session, title: titleFromMessage(message), updatedMs: Date.now() }
        : session,
    ),
  );
  setAgentRunUsage((usage) => {
    const next = { ...usage };
    delete next[sessionId];
    return next;
  });
  if (agentRunningId() !== null) {
    queuedSends.push({ sessionId, message });
    return;
  }
  await startAgentRun(sessionId, message);
}

/** Send one message to the core; the run itself streams back via `agent:event`. */
async function startAgentRun(sessionId: string, message: string): Promise<void> {
  setAgentRunningId(sessionId);
  try {
    await invoke<void>("agent_send", { sessionId, message });
  } catch (err) {
    setAgentRunningId((current) => (current === sessionId ? null : current));
    updateChat(sessionId, (items) => [...items, { kind: "error", message: errorMessage(err) }]);
    drainQueuedSends();
  }
}

/** Start the next queued message when no run is active. */
function drainQueuedSends(): void {
  if (agentRunningId() !== null) return;
  const next = queuedSends.shift();
  if (next) void startAgentRun(next.sessionId, next.message);
}

/** Stop the active run: abort the stream, the in-flight tool call, and its core compute. */
export async function cancelAgentRun(): Promise<void> {
  const sessionId = agentRunningId();
  if (!sessionId) return;
  cancelActiveToolCalls();
  try {
    const running = await invoke<boolean>("agent_cancel", { sessionId });
    if (!running) {
      setAgentRunningId((current) => (current === sessionId ? null : current));
      drainQueuedSends();
    }
  } catch (err) {
    console.error("could not cancel the agent run", err);
  }
}

function clearRunUsage(sessionId: string) {
  setAgentRunUsage((usage) => {
    const next = { ...usage };
    delete next[sessionId];
    return next;
  });
}

/** Apply one streamed event to the in-memory session state. */
export function handleAgentEvent(event: AgentEvent): void {
  const { sessionId } = event;
  const kind = event.event;
  if (kind.type === "started") {
    setAgentRunningId(sessionId);
    // A co-op delegation starts a new session in the core; load it into the cache and
    // select it so the user can watch the delegated run stream in Chat.
    if (event.origin === "coop" && !(sessionId in agentChats())) {
      setAgentChatsSignal((chats) => (sessionId in chats ? chats : { ...chats, [sessionId]: [] }));
      setActiveId(sessionId);
      void refreshAgentSessions();
    }
    return;
  }
  if (kind.type === "usage") {
    setAgentRunUsage((usage) => ({ ...usage, [sessionId]: kind.usage }));
    return;
  }
  updateChat(sessionId, (items) => reduceAgentEvent(items, kind));
  if (kind.type === "done" || kind.type === "error") {
    setAgentRunningId((current) => (current === sessionId ? null : current));
    clearRunUsage(sessionId);
    void refreshAgentSessions();
    drainQueuedSends();
  }
}

/** Register the global `agent:event` listener; returns its unlisten handle. */
export function listenAgentEvents(): Promise<UnlistenFn> {
  return listen<AgentEvent>(EVENT_NAME, (event) => untrack(() => handleAgentEvent(event.payload)));
}

/** Load the initial session list and the active session's transcript. */
export async function initAgentSessions(): Promise<void> {
  await refreshAgentSessions();
  const sessions = agentSessions();
  const active = agentActiveId();
  if (!active && sessions.length > 0) {
    setActiveId(sessions[0].id);
  }
  if (agentActiveId()) await loadAgentChat(agentActiveId()!);
}

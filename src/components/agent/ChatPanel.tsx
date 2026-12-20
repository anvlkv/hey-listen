import { createEffect, createMemo, createSignal, For, on, Show } from "solid-js";
import Button from "../Button";
import Icon from "../Icon";
import Tooltip from "../Tooltip";
import ChatEntry from "./ChatEntry";
import { useNsT } from "../../lib/i18nT";
import { showTab } from "../../state/activityBar";
import {
  agentActiveId,
  agentChats,
  agentConfig,
  agentRunningId,
  agentRunUsage,
  agentSessions,
  agentSessionsError,
  cancelAgentRun,
  newAgentSession,
  sendAgentMessage,
} from "../../state/agent";

/**
 * The **Chat** sidebar (M49.F): the active session's streaming transcript with its
 * tool calls, usage summary, and composer. Shown in the Sidebar when Agent mode is on
 * and the Chat activity tab is selected.
 */
export default function ChatPanel() {
  const t = useNsT("projects");
  const [draft, setDraft] = createSignal("");
  const [autoScroll, setAutoScroll] = createSignal(true);
  let scrollEl!: HTMLDivElement;
  let inputEl!: HTMLTextAreaElement;

  const activeSession = createMemo(
    () => agentSessions().find((session) => session.id === agentActiveId()) ?? null,
  );
  const entries = createMemo(() => {
    const id = agentActiveId();
    return id ? (agentChats()[id] ?? []) : [];
  });
  const isRunning = () => agentRunningId() === agentActiveId() && agentRunningId() !== null;
  const anyRunning = () => agentRunningId() !== null;
  const configured = () => !!agentConfig()?.model;
  const usage = () => {
    const id = agentActiveId();
    return (id ? agentRunUsage()[id] : undefined) ?? activeSession()?.usage ?? null;
  };
  const canSend = () => draft().trim().length > 0 && !anyRunning() && configured();

  // A newly selected conversation starts following its tail again.
  createEffect(on(agentActiveId, () => setAutoScroll(true)));

  // Follow the stream while the user is at the bottom; scrolling up releases it.
  createEffect(() => {
    const list = entries();
    if (!scrollEl || !autoScroll()) return;
    // Read the last entry so streaming text changes also retrigger the effect.
    const last = list[list.length - 1];
    void last;
    requestAnimationFrame(() => {
      if (scrollEl && autoScroll()) scrollEl.scrollTop = scrollEl.scrollHeight;
    });
  });

  function onScroll() {
    const el = scrollEl;
    if (!el) return;
    setAutoScroll(el.scrollHeight - el.scrollTop - el.clientHeight < 32);
  }

  function resizeInput() {
    if (!inputEl) return;
    inputEl.style.height = "auto";
    inputEl.style.height = `${Math.min(140, inputEl.scrollHeight)}px`;
  }

  async function send() {
    if (!canSend()) return;
    const message = draft().trim();
    setDraft("");
    queueMicrotask(resizeInput);
    await sendAgentMessage(message);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <div class="agent-chat" data-testid="agent.chat">
      <div class="agent-header">
        <span class="agent-title" data-testid="agent.chat.title">
          {activeSession()?.title || t("agent.untitled")}
        </span>
        <Show when={isRunning()}>
          <span class="agent-running" data-testid="agent.chat.running">
            {t("agent.working")}
          </span>
        </Show>
        <div class="agent-header-actions">
          <Tooltip label={t("agent.newSession")}>
            <Button
              class="annotation-icon"
              data-testid="agent.newSession"
              aria-label={t("agent.newSessionAria")}
              onClick={() => void newAgentSession()}
            >
              <Icon name="plus" />
            </Button>
          </Tooltip>
          <Tooltip label={t("agent.sessions")}>
            <Button
              class="annotation-icon"
              data-testid="agent.openSessions"
              aria-label={t("agent.sessions")}
              onClick={() => showTab("sessions")}
            >
              <Icon name="clock-rotate-left" />
            </Button>
          </Tooltip>
        </div>
      </div>

      <Show when={agentSessionsError()}>
        <div class="agent-error" data-testid="agent.chat.error">
          {agentSessionsError()}
        </div>
      </Show>

      <div
        class="agent-chat-scroll"
        data-testid="agent.chat.transcript"
        ref={(node) => (scrollEl = node)}
        onScroll={onScroll}
      >
        <Show
          when={entries().length > 0}
          fallback={
            <div class="agent-empty" data-testid="agent.chat.empty">
              <Show when={configured()} fallback={<p>{t("agent.notConfigured")}</p>}>
                <div class="agent-empty-title">{t("agent.emptyTitle")}</div>
                <p>{t("agent.emptyHint")}</p>
              </Show>
            </div>
          }
        >
          <div class="agent-chat-entries" role="log" aria-label={t("agent.transcript")}>
            <For each={entries()}>{(item) => <ChatEntry item={item} />}</For>
          </div>
        </Show>
      </div>

      <Show when={usage()}>
        {(value) => (
          <div class="agent-usage" data-testid="agent.chat.usage">
            <span>
              {t("agent.tokens")}: {value().totalTokens.toLocaleString()}
            </span>
            <span>
              {t("agent.toolCalls")}: {value().toolCalls}
            </span>
            <span>
              {t("agent.requests")}: {value().requests}
            </span>
          </div>
        )}
      </Show>

      <div class="agent-composer">
        <textarea
          ref={(node) => (inputEl = node)}
          class="agent-input"
          data-testid="agent.chat.input"
          rows={1}
          placeholder={t("agent.inputPlaceholder")}
          aria-label={t("agent.inputPlaceholder")}
          value={draft()}
          disabled={!configured()}
          onInput={(event) => {
            setDraft(event.currentTarget.value);
            resizeInput();
          }}
          onKeyDown={onKeyDown}
        />
        <Show
          when={isRunning()}
          fallback={
            <Button
              class="toolbar-btn icon-label"
              data-testid="agent.chat.send"
              aria-label={t("agent.sendAria")}
              disabled={!canSend()}
              onClick={() => void send()}
            >
              <Icon name="paper-plane" />
              {t("agent.send")}
            </Button>
          }
        >
          <Button
            class="toolbar-btn icon-label"
            data-testid="agent.chat.cancel"
            aria-label={t("agent.cancelAria")}
            onClick={() => void cancelAgentRun()}
          >
            <Icon name="stop" />
            {t("agent.cancel")}
          </Button>
        </Show>
      </div>
    </div>
  );
}

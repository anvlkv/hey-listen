import { createEffect, createMemo, createSignal, For, on, Show } from "solid-js";
import Button from "../Button";
import Icon from "../Icon";
import SelectField from "../SelectField";
import Tooltip from "../Tooltip";
import ChatEntry from "./ChatEntry";
import ChatHistory from "./ChatHistory";
import type { AgentThinking } from "../../bindings/AgentThinking";
import { thinkingLabelKey } from "../../lib/agent";
import { formatCompactCount } from "../../lib/format";
import { useNsT } from "../../lib/i18nT";
import {
  agentActiveId,
  agentChats,
  agentConfig,
  agentModels,
  agentModelsLoading,
  agentRunningId,
  agentRunUsage,
  agentSessions,
  agentSessionsError,
  cancelAgentRun,
  loadAgentModels,
  newAgentSession,
  sendAgentMessage,
  updateAgentConfig,
} from "../../state/agent";

/**
 * The **Chat** sidebar (M49.F, refined follow-up): the active session's streaming
 * transcript, usage/context summary, history view (back button before the title), and a
 * composer whose bottom bar carries compact model + thinking pickers.
 */
export default function ChatPanel() {
  const t = useNsT("projects");
  const [draft, setDraft] = createSignal("");
  const [autoScroll, setAutoScroll] = createSignal(true);
  const [history, setHistory] = createSignal(false);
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
  const config = () => agentConfig();
  const configured = () => !!config()?.model;
  const usage = () => {
    const id = agentActiveId();
    return (id ? agentRunUsage()[id] : undefined) ?? activeSession()?.usage ?? null;
  };
  const canSend = () => draft().trim().length > 0 && !anyRunning() && configured();

  const modelOptions = createMemo(() => {
    const list = agentModels()?.models ?? [];
    const options = list.map((model) => ({ value: model.id, label: model.name || model.id }));
    const current = config()?.model ?? "";
    if (current && !options.some((option) => option.value === current)) {
      options.unshift({ value: current, label: current });
    }
    if (!current) options.unshift({ value: "", label: t("agent.modelPlaceholder") });
    return options;
  });
  const thinkingOptions = createMemo(() =>
    (config()?.thinkingOptions ?? []).map((value) => ({
      value,
      label: t(thinkingLabelKey(value)),
    })),
  );
  const contextLabel = () => {
    const context = usage()?.contextTokens ?? 0;
    const window = config()?.contextWindow ?? null;
    if (window && window > 0) {
      const remaining = Math.max(0, window - context);
      return t("agent.contextLeft", { value: formatCompactCount(remaining) });
    }
    return formatCompactCount(context);
  };

  // A newly selected conversation starts following its tail again.
  createEffect(on(agentActiveId, () => setAutoScroll(true)));

  // Fetch the model list as soon as a model is configured, so the picker opens with
  // its options ready (an in-flight list update on open would re-render the listbox).
  createEffect(() => {
    if (configured() && !agentModels() && !agentModelsLoading()) void loadAgentModels();
  });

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

  function startNewChat() {
    setHistory(false);
    void newAgentSession();
  }

  function openModelList() {
    if (!agentModels() && !agentModelsLoading()) void loadAgentModels();
  }

  function pickModel(model: string) {
    if (model && model !== config()?.model) void updateAgentConfig({ model });
  }

  function pickThinking(thinking: AgentThinking) {
    if (thinking !== config()?.thinking) void updateAgentConfig({ thinking });
  }

  return (
    <div class="agent-chat" data-testid="agent.chat">
      <div class="agent-header">
        <Tooltip label={history() ? t("agent.backToChat") : t("agent.history")}>
          <Button
            class="annotation-icon"
            data-testid="agent.history.toggle"
            aria-label={history() ? t("agent.backToChat") : t("agent.history")}
            onClick={() => setHistory((open) => !open)}
          >
            <Icon name="angle-left" />
          </Button>
        </Tooltip>
        <span class="agent-title" data-testid="agent.chat.title">
          {history() ? t("agent.history") : activeSession()?.title || t("agent.untitled")}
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
              onClick={startNewChat}
            >
              <Icon name="plus" />
            </Button>
          </Tooltip>
        </div>
      </div>

      <Show when={agentSessionsError()}>
        <div class="agent-error" data-testid="agent.chat.error">
          {agentSessionsError()}
        </div>
      </Show>

      <Show
        when={history()}
        fallback={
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
        }
      >
        <ChatHistory onOpen={() => setHistory(false)} />
      </Show>

      <Show when={!history()}>
        <Show when={usage()}>
          {(value) => (
            <div class="agent-usage" data-testid="agent.chat.usage">
              <span data-testid="agent.chat.context">
                {t("agent.context")}: {contextLabel()}
              </span>
              <span>
                {t("agent.tokens")}: {formatCompactCount(value().totalTokens)}
              </span>
              <span>
                {t("agent.toolCalls")}: {formatCompactCount(value().toolCalls)}
              </span>
              <span>
                {t("agent.requests")}: {formatCompactCount(value().requests)}
              </span>
            </div>
          )}
        </Show>

        <div class="agent-composer">
          <div class="agent-composer-box">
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
            <div class="agent-composer-bar">
              <SelectField
                class="agent-select agent-select-model"
                triggerClass="agent-select-trigger"
                options={modelOptions()}
                value={config()?.model ?? ""}
                onChange={pickModel}
                ariaLabel={t("agent.model")}
                testId="agent.chat.model"
                onOpen={openModelList}
              />
              <Show when={thinkingOptions().length > 0}>
                <SelectField
                  class="agent-select agent-select-thinking"
                  triggerClass="agent-select-trigger"
                  options={thinkingOptions()}
                  value={config()?.thinking ?? "off"}
                  onChange={pickThinking}
                  ariaLabel={t("agent.thinking")}
                  testId="agent.chat.thinking"
                />
              </Show>
              <div class="agent-composer-spacer" />
              <Show
                when={isRunning()}
                fallback={
                  <Button
                    class="agent-send"
                    data-testid="agent.chat.send"
                    aria-label={t("agent.sendAria")}
                    disabled={!canSend()}
                    onClick={() => void send()}
                  >
                    <Icon name="paper-plane" />
                  </Button>
                }
              >
                <Button
                  class="agent-send agent-send-stop"
                  data-testid="agent.chat.cancel"
                  aria-label={t("agent.cancelAria")}
                  onClick={() => void cancelAgentRun()}
                >
                  <Icon name="stop" />
                </Button>
              </Show>
            </div>
          </div>
        </div>
      </Show>
    </div>
  );
}

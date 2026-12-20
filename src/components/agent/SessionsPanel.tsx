import { For, Show } from "solid-js";
import Button from "../Button";
import Icon from "../Icon";
import ScrollArea from "../ScrollArea";
import Tooltip from "../Tooltip";
import { useNsT } from "../../lib/i18nT";
import { showTab } from "../../state/activityBar";
import {
  agentActiveId,
  agentRunningId,
  agentSessions,
  agentSessionsError,
  deleteAgentSession,
  newAgentSession,
  selectAgentSession,
} from "../../state/agent";

/** A compact timestamp for the session list. */
function formatUpdated(ms: number): string {
  if (!ms) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));
}

/**
 * The **Sessions** sidebar (M49.F): the global conversation list, newest activity
 * first. Selecting a row opens its transcript in Chat; the row's delete action removes
 * the session and its history (disabled while that session is running).
 */
export default function SessionsPanel() {
  const t = useNsT("projects");

  async function open(id: string) {
    await selectAgentSession(id);
    showTab("chat");
  }

  return (
    <div class="agent-sessions" data-testid="agent.sessions">
      <div class="agent-header">
        <span class="agent-title">{t("agent.sessions")}</span>
        <span class="annotations-count" data-testid="agent.sessions.count">
          {agentSessions().length}
        </span>
        <div class="agent-header-actions">
          <Tooltip label={t("agent.newSession")}>
            <Button
              class="annotation-icon"
              data-testid="agent.sessions.new"
              aria-label={t("agent.newSessionAria")}
              onClick={() => void newAgentSession()}
            >
              <Icon name="plus" />
            </Button>
          </Tooltip>
        </div>
      </div>

      <Show when={agentSessionsError()}>
        <div class="agent-error" data-testid="agent.sessions.error">
          {agentSessionsError()}
        </div>
      </Show>

      <Show
        when={agentSessions().length > 0}
        fallback={
          <div class="agent-empty" data-testid="agent.sessions.empty">
            {t("agent.noSessions")}
          </div>
        }
      >
        <ScrollArea class="agent-sessions-scroll">
          <div class="agent-session-rows">
            <For each={agentSessions()}>
              {(session) => (
                <div
                  class="agent-session"
                  classList={{ "agent-session-active": agentActiveId() === session.id }}
                  data-testid="agent.session"
                  data-session-id={session.id}
                >
                  <button
                    type="button"
                    class="agent-session-main"
                    onClick={() => void open(session.id)}
                  >
                    <span class="agent-session-title">{session.title || t("agent.untitled")}</span>
                    <span class="agent-session-meta">
                      <Show when={agentRunningId() === session.id}>
                        <span class="agent-session-running">{t("agent.working")}</span>
                      </Show>
                      <span>{formatUpdated(session.updatedMs)}</span>
                      <span>{t("agent.messageCount", { count: session.messageCount })}</span>
                      <span>{t("agent.tokenCount", { count: session.usage.totalTokens })}</span>
                    </span>
                  </button>
                  <Tooltip label={t("agent.deleteSession")}>
                    <Button
                      class="annotation-icon agent-session-delete"
                      data-testid="agent.session.delete"
                      aria-label={t("agent.deleteSessionAria", {
                        title: session.title || t("agent.untitled"),
                      })}
                      disabled={agentRunningId() === session.id}
                      onClick={() => void deleteAgentSession(session.id)}
                    >
                      <Icon name="trash" />
                    </Button>
                  </Tooltip>
                </div>
              )}
            </For>
          </div>
        </ScrollArea>
      </Show>
    </div>
  );
}

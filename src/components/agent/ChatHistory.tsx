import { For, Show } from "solid-js";
import Button from "../Button";
import Icon from "../Icon";
import ScrollArea from "../ScrollArea";
import Tooltip from "../Tooltip";
import { formatCompactCount } from "../../lib/format";
import { useNsT } from "../../lib/i18nT";
import {
  agentActiveId,
  agentRunningId,
  agentSessions,
  agentSessionsError,
  deleteAgentSession,
  selectAgentSession,
} from "../../state/agent";

/** A compact timestamp for a history row. */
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
 * The Chat sidebar's **History** view (M49 follow-up): the global conversation list,
 * newest activity first, reached by the back button in front of the chat title. Each
 * row carries the focused Hey Listen project (name + path) it last ran against.
 */
export default function ChatHistory(props: { onOpen: () => void }) {
  const t = useNsT("projects");

  async function open(id: string) {
    await selectAgentSession(id);
    props.onOpen();
  }

  return (
    <div class="agent-sessions" data-testid="agent.history">
      <Show when={agentSessionsError()}>
        <div class="agent-error" data-testid="agent.history.error">
          {agentSessionsError()}
        </div>
      </Show>

      <Show
        when={agentSessions().length > 0}
        fallback={
          <div class="agent-empty" data-testid="agent.history.empty">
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
                    <Show when={session.projectName || session.projectPath}>
                      <span class="agent-session-project" data-testid="agent.session.project">
                        <span class="agent-session-project-name">
                          {session.projectName || t("agent.untitledProject")}
                        </span>
                        <Show when={session.projectPath}>
                          <span class="agent-session-project-path" title={session.projectPath!}>
                            {session.projectPath}
                          </span>
                        </Show>
                      </span>
                    </Show>
                    <span class="agent-session-meta">
                      <Show when={agentRunningId() === session.id}>
                        <span class="agent-session-running">{t("agent.working")}</span>
                      </Show>
                      <span>{formatUpdated(session.updatedMs)}</span>
                      <span>{t("agent.messageCount", { count: session.messageCount })}</span>
                      <span>
                        {t("agent.tokenCount", {
                          count: session.usage.totalTokens,
                          value: formatCompactCount(session.usage.totalTokens),
                        })}
                      </span>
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

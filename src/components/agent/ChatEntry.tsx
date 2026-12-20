import { Match, Show, Switch } from "solid-js";
import Icon from "../Icon";
import { compactJson, type AgentChatItem } from "../../lib/agentChat";
import { useNsT } from "../../lib/i18nT";

/** One tool call row: name, compact arguments, and a collapsible result. */
function ToolEntry(props: { item: Extract<AgentChatItem, { kind: "tool" }> }) {
  const t = useNsT("projects");
  const args = () => compactJson(props.item.arguments);
  const result = () => props.item.result;
  return (
    <div
      class="agent-tool"
      classList={{
        "agent-tool-ok": result()?.ok === true,
        "agent-tool-error": result()?.ok === false,
      }}
    >
      <div class="agent-tool-head">
        <Icon name="plug" class="agent-tool-icon" />
        <span class="agent-tool-name">{props.item.tool}</span>
        <Show
          when={result()}
          fallback={
            <span class="agent-tool-pending" aria-label={t("agent.working")}>
              …
            </span>
          }
        >
          {(value) => (
            <span class="agent-tool-status" data-ok={value().ok ? "true" : "false"}>
              <Icon name={value().ok ? "check" : "xmark"} />
            </span>
          )}
        </Show>
      </div>
      <Show when={args()}>
        <div class="agent-tool-args">{args()}</div>
      </Show>
      <Show when={result()?.text}>
        <details class="agent-tool-result">
          <summary>{t("agent.result")}</summary>
          <pre>{result()!.text}</pre>
        </details>
      </Show>
    </div>
  );
}

/**
 * One Chat sidebar entry (M49.F): user/assistant bubbles, reasoning, tool rows,
 * errors, and the cancellation notice.
 */
export default function ChatEntry(props: { item: AgentChatItem }) {
  const t = useNsT("projects");
  const user = () => (props.item.kind === "user" ? props.item : null);
  const assistant = () => (props.item.kind === "assistant" ? props.item : null);
  const reasoning = () => (props.item.kind === "reasoning" ? props.item : null);
  const tool = () => (props.item.kind === "tool" ? props.item : null);
  const error = () => (props.item.kind === "error" ? props.item : null);
  const cancelled = () => props.item.kind === "cancelled";

  return (
    <Switch>
      <Match when={user()}>
        {(entry) => (
          <div
            class="agent-entry agent-msg agent-msg-user"
            data-testid="agent.chat.entry"
            data-kind="user"
          >
            <div class="agent-msg-text">{entry().text}</div>
          </div>
        )}
      </Match>
      <Match when={assistant()}>
        {(entry) => (
          <div
            class="agent-entry agent-msg agent-msg-assistant"
            data-testid="agent.chat.entry"
            data-kind="assistant"
          >
            <div class="agent-msg-text">{entry().text}</div>
          </div>
        )}
      </Match>
      <Match when={reasoning()}>
        {(entry) => (
          <details
            class="agent-entry agent-reasoning"
            data-testid="agent.chat.entry"
            data-kind="reasoning"
          >
            <summary>{t("agent.reasoning")}</summary>
            <div class="agent-reasoning-body">{entry().text}</div>
          </details>
        )}
      </Match>
      <Match when={tool()}>
        {(entry) => (
          <div class="agent-entry" data-testid="agent.chat.entry" data-kind="tool">
            <ToolEntry item={entry()} />
          </div>
        )}
      </Match>
      <Match when={error()}>
        {(entry) => (
          <div class="agent-entry agent-msg-error" data-testid="agent.chat.entry" data-kind="error">
            {entry().message}
          </div>
        )}
      </Match>
      <Match when={cancelled()}>
        <div class="agent-entry agent-notice" data-testid="agent.chat.entry" data-kind="cancelled">
          {t("agent.stopped")}
        </div>
      </Match>
    </Switch>
  );
}

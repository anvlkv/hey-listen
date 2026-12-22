import { Match, Show, Switch } from "solid-js";
import Icon from "../Icon";
import VisualizerBody from "../analyzer/VisualizerBody";
import { compactJson, parseAnalyzerChart, type AgentChatItem } from "../../lib/agentChat";
import { useNsT } from "../../lib/i18nT";

/** One compact tool-call row: name + inline arguments + status; result on expand. */
function ToolEntry(props: { item: Extract<AgentChatItem, { kind: "tool" }> }) {
  const t = useNsT("projects");
  const args = () => compactJson(props.item.arguments);
  const result = () => props.item.result;
  const chart = () => {
    const text = result()?.text;
    return props.item.tool === "run_analysis" && text ? parseAnalyzerChart(text) : null;
  };
  return (
    <div
      class="agent-tool"
      classList={{
        "agent-tool-ok": result()?.ok === true,
        "agent-tool-error": result()?.ok === false,
      }}
    >
      <details class="agent-tool-details">
        <summary class="agent-tool-row">
          <Icon name="plug" class="agent-tool-icon" />
          <span class="agent-tool-name">{props.item.tool}</span>
          <Show when={args()}>
            <span class="agent-tool-args">{args()}</span>
          </Show>
          <Show
            when={result()}
            fallback={
              <span class="agent-tool-pending" aria-label={t("agent.working")}>
                …
              </span>
            }
          >
            {(value) => (
              <span
                class="agent-tool-status"
                data-ok={value().ok ? "true" : "false"}
                aria-label={value().ok ? t("agent.ok") : t("agent.failed")}
              >
                <Icon name={value().ok ? "check" : "xmark"} />
              </span>
            )}
          </Show>
        </summary>
        <Show when={result()?.text}>
          <pre class="agent-tool-result">{result()!.text}</pre>
        </Show>
      </details>
      <Show when={chart()}>
        {(entry) => (
          <div class="agent-analyzer" data-testid="agent.analyzer.viz" data-tool={entry().tool}>
            <div
              class="agent-analyzer-chart"
              classList={{ "is-scalar": entry().kind === "scalar" }}
            >
              <VisualizerBody value={entry().value} kind={entry().kind} thumbnail />
            </div>
            <Show when={entry().summary}>
              <span class="agent-analyzer-summary">{entry().summary}</span>
            </Show>
          </div>
        )}
      </Show>
    </div>
  );
}

/**
 * One Chat sidebar entry (M49.F): borderless left/right messages, compact collapsible
 * reasoning, compact tool rows (with an inline spectrum plot when the tool returned
 * data), errors, and the cancellation notice.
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

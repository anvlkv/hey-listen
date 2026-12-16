import { createEffect, createSignal, Show } from "solid-js";
import { Switch } from "@kobalte/core/switch";
import Button from "./Button";
import Hint from "./Hint";
import Icon from "./Icon";
import Popover from "./Popover";
import Tooltip from "./Tooltip";
import { errorMessage } from "../lib/ipc";
import { useNsT } from "../lib/i18nT";
import {
  DEFAULT_MCP_PORT,
  copyText,
  installSkills,
  mcpBusy,
  mcpEffectivePort,
  mcpEndpoint,
  mcpSnippet,
  mcpStatus,
  refreshMcpStatus,
  setMcpEnabled,
  setMcpFollow,
  setMcpPort,
  type McpEntry,
} from "../state/mcpSettings";

/**
 * The Toolbar **MCP** popover: the in-app control surface for the MCP server.
 *
 * Toggle it on/off (default off), pick the loopback port, decide whether an agent
 * session follows this window or runs detached, watch a live status line, and copy a
 * ready-to-paste config snippet for an MCP client. The core owns the state
 * (`src/state/mcpSettings.ts`); this is just a view.
 */
export default function McpPopover() {
  const t = useNsT("projects");
  // The port field is edited locally and committed on blur / Enter, so typing does
  // not rebind the server on every keystroke.
  const [portDraft, setPortDraft] = createSignal("");
  const [entry, setEntry] = createSignal<McpEntry>("bridge");
  const [copied, setCopied] = createSignal(false);
  const [skillsBusy, setSkillsBusy] = createSignal(false);
  const [skillsDone, setSkillsDone] = createSignal<{ skills: number; destination: string } | null>(
    null,
  );
  const [skillsError, setSkillsError] = createSignal<string | null>(null);
  let copiedTimer: number | undefined;
  let portInput!: HTMLInputElement;

  const status = () => mcpStatus();
  // The port in effect, so the field agrees with the status line: while listening
  // that is the *bound* port (the configured one may be 0/auto or have fallen back).
  const port = () => {
    const current = status();
    return current ? mcpEffectivePort(current) : DEFAULT_MCP_PORT;
  };
  const endpoint = () => {
    const current = status();
    return current ? mcpEndpoint(current) : null;
  };

  // Keep the port field in step with the core unless the user is editing it.
  createEffect(() => {
    const current = status();
    if (!current) return;
    if (document.activeElement !== portInput) setPortDraft(String(mcpEffectivePort(current)));
  });

  function open() {
    void refreshMcpStatus();
    setPortDraft(String(port()));
  }

  async function commitPort(raw: string) {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 65535) {
      setPortDraft(String(port())); // reject and restore
      return;
    }
    setPortDraft(String(parsed));
    if (parsed !== port()) await setMcpPort(parsed);
  }

  async function copy() {
    const current = status();
    if (!current) return;
    try {
      await copyText(mcpSnippet(current, entry()));
      setCopied(true);
      if (copiedTimer != null) clearTimeout(copiedTimer);
      copiedTimer = window.setTimeout(() => setCopied(false), 1400);
    } catch (err) {
      console.error("could not copy the MCP config", err);
    }
  }

  async function install() {
    setSkillsBusy(true);
    setSkillsError(null);
    setSkillsDone(null);
    try {
      const result = await installSkills();
      if (!result) return; // picker cancelled
      setSkillsDone({ skills: result.skills, destination: result.destination });
    } catch (err) {
      setSkillsError(errorMessage(err));
    } finally {
      setSkillsBusy(false);
    }
  }

  return (
    <Popover
      label={t("mcp.label")}
      title={t("mcp.title")}
      icon="plug"
      testid="toolbar.mcp"
      onOpen={open}
    >
      <div class="params-form mcp-panel">
        <div class="params-heading">{t("mcp.server")}</div>

        <div class="params-field">
          <span class="params-label">{t("mcp.enabled")}</span>
          <Tooltip label={t("mcp.enabledHint")}>
            <Switch
              class="toolbar-switch"
              checked={status()?.enabled ?? false}
              disabled={mcpBusy()}
              onChange={(enabled) => void setMcpEnabled(enabled)}
            >
              <Switch.Input class="toolbar-switch-input" data-testid="mcp.enabled" />
              <Switch.Control class="toolbar-switch-control">
                <Switch.Thumb class="toolbar-switch-thumb" />
              </Switch.Control>
            </Switch>
          </Tooltip>
        </div>

        <div class="params-field">
          <span class="params-label">{t("mcp.follow")}</span>
          <Tooltip label={t("mcp.followHint")}>
            <Switch
              class="toolbar-switch"
              checked={status()?.follow ?? true}
              disabled={mcpBusy()}
              onChange={(follow) => void setMcpFollow(follow)}
            >
              <Switch.Input class="toolbar-switch-input" data-testid="mcp.follow" />
              <Switch.Control class="toolbar-switch-control">
                <Switch.Thumb class="toolbar-switch-thumb" />
              </Switch.Control>
            </Switch>
          </Tooltip>
        </div>

        <div class="params-field">
          <span class="params-label">{t("mcp.port")}</span>
          <input
            ref={(node) => (portInput = node)}
            class="mcp-port"
            type="number"
            min="1"
            max="65535"
            data-testid="mcp.port"
            value={portDraft()}
            disabled={mcpBusy()}
            onInput={(event) => setPortDraft(event.currentTarget.value)}
            onBlur={(event) => void commitPort(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
          />
        </div>

        <div class="mcp-status" data-testid="mcp.status">
          <span
            class="mcp-dot"
            classList={{ "mcp-dot-on": endpoint() != null }}
            aria-hidden="true"
          />
          <Show
            when={endpoint()}
            fallback={<span>{status()?.enabled ? t("mcp.notListening") : t("mcp.off")}</span>}
          >
            {(value) => <span>{t("mcp.listening", { endpoint: value() })}</span>}
          </Show>
        </div>

        <Show when={status()?.warning}>
          <div class="mcp-note" data-testid="mcp.warning">
            {status()!.warning}
          </div>
        </Show>
        <Show when={status()?.error}>
          <div class="mcp-error" data-testid="mcp.error">
            {status()!.error}
          </div>
        </Show>

        <div class="params-heading">{t("mcp.clientConfig")}</div>
        <div class="mcp-entry">
          <Button
            class="toolbar-btn"
            aria-pressed={entry() === "bridge"}
            data-testid="mcp.entry.bridge"
            onClick={() => setEntry("bridge")}
          >
            heylisten-mcp
          </Button>
          <Button
            class="toolbar-btn"
            aria-pressed={entry() === "cli"}
            data-testid="mcp.entry.cli"
            onClick={() => setEntry("cli")}
          >
            hey-listen-cli
          </Button>
        </div>
        <pre class="mcp-snippet" data-testid="mcp.snippet">
          {status() ? mcpSnippet(status()!, entry()) : ""}
        </pre>
        <Button
          class="toolbar-btn icon-label"
          disabled={!status()}
          onClick={() => void copy()}
          data-testid="mcp.copy"
        >
          <Icon name={copied() ? "check" : "copy"} />
          {copied() ? t("mcp.copied") : t("mcp.copy")}
        </Button>
        <Button
          class="toolbar-btn icon-label"
          disabled={skillsBusy()}
          onClick={() => void install()}
          data-testid="mcp.installSkills"
        >
          <Icon name="folder-open" />
          {t("mcp.installSkills")}
        </Button>
        <Show when={skillsError()}>
          <div class="mcp-error" data-testid="mcp.skills.error">
            {t("mcp.skillsFailed", { message: skillsError()! })}
          </div>
        </Show>
        <Show when={skillsDone()}>
          {(done) => (
            <div class="mcp-note" data-testid="mcp.skills.done">
              {t("mcp.skillsInstalled", {
                skills: done().skills,
                destination: done().destination,
              })}
            </div>
          )}
        </Show>
        <Hint>{entry() === "bridge" ? t("mcp.hintBridge") : t("mcp.hintHeadless")}</Hint>
      </div>
    </Popover>
  );
}

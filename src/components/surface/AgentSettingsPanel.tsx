import { Switch } from "@kobalte/core/switch";
import { createEffect, createMemo, createSignal, on, Show } from "solid-js";
import Button from "../Button";
import Hint from "../Hint";
import SelectField from "../SelectField";
import Tooltip from "../Tooltip";
import CopyButton from "./CopyButton";
import { AGENT_PROVIDERS, providerLabel } from "../../lib/agent";
import type { AgentProvider } from "../../bindings/AgentProvider";
import { errorMessage, invoke } from "../../lib/ipc";
import { useNsT } from "../../lib/i18nT";
import {
  agentConfig,
  agentConfigError,
  agentKeys,
  agentModels,
  agentModelsError,
  agentModelsLoading,
  clearAgentKey,
  loadAgentModels,
  saveAgentKey,
  updateAgentConfig,
} from "../../state/agent";
import { coopBusy, coopEndpoint, coopSnippet, coopStatus, setCoopEnabled } from "../../state/coop";

/**
 * The **Agent** pane of the AI surface popover (M49.F): provider, model, optional
 * endpoint, write-only API key, workspace sandbox folder, and follow. Every control
 * auto-saves through `set_agent_config`; the key is saved separately and never read
 * back (only whether one exists).
 */
export default function AgentSettingsPanel() {
  const t = useNsT("projects");
  const [modelDraft, setModelDraft] = createSignal("");
  const [urlDraft, setUrlDraft] = createSignal("");
  const [keyDraft, setKeyDraft] = createSignal("");
  const [keyBusy, setKeyBusy] = createSignal(false);
  const [keyError, setKeyError] = createSignal<string | null>(null);
  const [workspaceBusy, setWorkspaceBusy] = createSignal(false);

  const config = () => agentConfig();
  const provider = () => config()?.provider ?? "openai";
  const hasKey = () => agentKeys()[provider()] ?? false;
  const models = () => agentModels();
  const manualModel = () =>
    !models() || models()!.manual || models()!.models.length === 0 || agentModelsError() != null;

  createEffect(
    on(
      () => config()?.model ?? "",
      (value) => setModelDraft(value),
    ),
  );
  createEffect(
    on(
      () => config()?.baseUrl ?? "",
      (value) => setUrlDraft(value),
    ),
  );

  const providerOptions = createMemo(() =>
    AGENT_PROVIDERS.map((value) => ({ value, label: providerLabel(value) })),
  );
  const modelOptions = createMemo(() => {
    const list = models()?.models ?? [];
    const options = list.map((model) => ({ value: model.id, label: model.name || model.id }));
    const current = config()?.model;
    if (current && !options.some((option) => option.value === current)) {
      options.unshift({ value: current, label: current });
    }
    if (!current) {
      options.unshift({ value: "", label: t("agent.modelPlaceholder") });
    }
    return options;
  });

  function commitDraft(field: "model" | "baseUrl", raw: string) {
    const value = raw.trim();
    const current = field === "model" ? (config()?.model ?? "") : (config()?.baseUrl ?? "");
    if (value === current) return;
    if (field === "model") {
      void updateAgentConfig({ model: value });
    } else {
      void updateAgentConfig({ baseUrl: value || null });
    }
  }

  function changeProvider(next: AgentProvider) {
    if (next === provider()) return;
    setKeyError(null);
    setKeyDraft("");
    void updateAgentConfig({ provider: next, model: "" });
  }

  async function saveKey() {
    const key = keyDraft().trim();
    if (!key) return;
    setKeyBusy(true);
    setKeyError(null);
    try {
      await saveAgentKey(provider(), key);
      setKeyDraft("");
      void loadAgentModels();
    } catch (err) {
      setKeyError(errorMessage(err));
    } finally {
      setKeyBusy(false);
    }
  }

  async function clearKey() {
    setKeyBusy(true);
    setKeyError(null);
    try {
      await clearAgentKey(provider());
      setKeyDraft("");
    } catch (err) {
      setKeyError(errorMessage(err));
    } finally {
      setKeyBusy(false);
    }
  }

  async function pickWorkspace() {
    setWorkspaceBusy(true);
    try {
      const path = await invoke<string | null>("pick_directory", {
        title: t("agent.workspacePickTitle"),
      });
      if (path) await updateAgentConfig({ workspace: path });
    } catch (err) {
      console.error("could not choose the agent workspace", err);
    } finally {
      setWorkspaceBusy(false);
    }
  }

  return (
    <div class="params-form surface-panel agent-settings">
      <div class="params-heading">{t("agent.settings")}</div>

      <div class="params-field">
        <span class="params-label">{t("agent.provider")}</span>
        <SelectField
          options={providerOptions()}
          value={provider()}
          onChange={changeProvider}
          ariaLabel={t("agent.provider")}
          testId="agent.provider"
        />
      </div>

      <div class="params-field">
        <span class="params-label">{t("agent.model")}</span>
        <Show
          when={!manualModel()}
          fallback={
            <input
              class="surface-input"
              data-testid="agent.model"
              placeholder={t("agent.modelPlaceholder")}
              value={modelDraft()}
              onInput={(event) => setModelDraft(event.currentTarget.value)}
              onBlur={(event) => commitDraft("model", event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
            />
          }
        >
          <SelectField
            options={modelOptions()}
            value={config()?.model ?? ""}
            onChange={(value) => void updateAgentConfig({ model: value })}
            ariaLabel={t("agent.model")}
            testId="agent.model.select"
          />
        </Show>
      </div>

      <div class="surface-row">
        <Button
          class="toolbar-btn"
          data-testid="agent.models.refresh"
          disabled={agentModelsLoading() || !config()}
          onClick={() => void loadAgentModels()}
        >
          {agentModelsLoading() ? t("agent.modelsLoading") : t("agent.modelsLoad")}
        </Button>
        <Show when={config()?.audioInput}>
          <span class="agent-cap" data-testid="agent.cap.audioInput">
            {t("agent.audioInput")}
          </span>
        </Show>
        <Show when={config()?.audioOutput}>
          <span class="agent-cap" data-testid="agent.cap.audioOutput">
            {t("agent.audioOutput")}
          </span>
        </Show>
      </div>
      <Show when={agentModelsError()}>
        <div class="mcp-error">{t("agent.modelsFailed", { message: agentModelsError()! })}</div>
      </Show>

      <div class="params-field">
        <span class="params-label">{t("agent.baseUrl")}</span>
        <input
          class="surface-input"
          data-testid="agent.baseUrl"
          placeholder={t("agent.baseUrlPlaceholder")}
          value={urlDraft()}
          onInput={(event) => setUrlDraft(event.currentTarget.value)}
          onBlur={(event) => commitDraft("baseUrl", event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      </div>

      <div class="params-field">
        <span class="params-label">{t("agent.apiKey")}</span>
        <input
          class="surface-input"
          type="password"

          data-testid="agent.apiKey"
          placeholder={t("agent.apiKeyPlaceholder")}
          value={keyDraft()}
          disabled={keyBusy()}
          onInput={(event) => setKeyDraft(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void saveKey();
          }}
        />
      </div>
      <div class="surface-row">
        <Button
          class="toolbar-btn"
          data-testid="agent.apiKey.save"
          disabled={keyBusy() || keyDraft().trim().length === 0}
          onClick={() => void saveKey()}
        >
          {t("agent.apiKeySave")}
        </Button>
        <Show when={hasKey()}>
          <Button
            class="toolbar-btn"
            data-testid="agent.apiKey.clear"
            disabled={keyBusy()}
            onClick={() => void clearKey()}
          >
            {t("agent.apiKeyClear")}
          </Button>
        </Show>
        <span class="params-dim" data-testid="agent.apiKey.status">
          {hasKey() ? t("agent.apiKeySaved") : t("agent.apiKeyMissing")}
        </span>
      </div>
      <Show when={keyError()}>
        <div class="mcp-error">{t("agent.apiKeyFailed", { message: keyError()! })}</div>
      </Show>

      <div class="params-field">
        <span class="params-label">{t("surface.follow")}</span>
        <Tooltip label={t("surface.followHint")}>
          <Switch
            class="toolbar-switch"
            checked={config()?.follow ?? true}
            onChange={(follow) => void updateAgentConfig({ follow })}
          >
            <Switch.Input class="toolbar-switch-input" data-testid="agent.follow" />
            <Switch.Control class="toolbar-switch-control">
              <Switch.Thumb class="toolbar-switch-thumb" />
            </Switch.Control>
          </Switch>
        </Tooltip>
      </div>

      <div class="params-heading">{t("agent.coop")}</div>
      <div class="params-field">
        <span class="params-label">{t("agent.coopToggle")}</span>
        <Tooltip label={t("agent.coopHint")}>
          <Switch
            class="toolbar-switch"
            checked={coopStatus()?.enabled ?? false}
            disabled={coopBusy()}
            onChange={(enabled) => void setCoopEnabled(enabled)}
          >
            <Switch.Input class="toolbar-switch-input" data-testid="agent.coop" />
            <Switch.Control class="toolbar-switch-control">
              <Switch.Thumb class="toolbar-switch-thumb" />
            </Switch.Control>
          </Switch>
        </Tooltip>
      </div>
      <Hint>{t("agent.coopHint")}</Hint>
      <div class="mcp-status" data-testid="agent.coop.status">
        <span
          class="mcp-dot"
          classList={{
            "mcp-dot-on": coopStatus() != null && coopEndpoint(coopStatus()!) != null,
          }}
          aria-hidden="true"
        />
        <Show
          when={coopStatus() ? coopEndpoint(coopStatus()!) : null}
          fallback={
            <span>{coopStatus()?.enabled ? t("agent.coopNotListening") : t("agent.coopOff")}</span>
          }
        >
          {(value) => <span>{t("agent.coopListening", { endpoint: value() })}</span>}
        </Show>
      </div>
      <Show when={coopStatus()?.warning}>
        <div class="mcp-note" data-testid="agent.coop.warning">
          {coopStatus()!.warning}
        </div>
      </Show>
      <Show when={coopStatus()?.error}>
        <div class="mcp-error" data-testid="agent.coop.error">
          {coopStatus()!.error}
        </div>
      </Show>
      <Show when={coopStatus()?.enabled && coopStatus()}>
        <div class="params-heading">{t("agent.coopClientConfig")}</div>
        <pre class="mcp-snippet" data-testid="agent.coop.snippet">
          {coopSnippet(coopStatus()!)}
        </pre>
        <CopyButton
          text={coopSnippet(coopStatus()!)}
          label={t("agent.coopCopy")}
          copiedLabel={t("agent.coopCopied")}
          testId="agent.coop.copy"
        />
        <Hint>{t("agent.coopBridgeHint")}</Hint>
      </Show>

      <div class="params-heading">{t("agent.workspace")}</div>
      <div class="agent-workspace-path" data-testid="agent.workspace">
        {config()?.workspace ?? t("agent.workspaceNone")}
      </div>
      <div class="surface-row">
        <Button
          class="toolbar-btn"
          data-testid="agent.workspace.pick"
          disabled={workspaceBusy()}
          onClick={() => void pickWorkspace()}
        >
          {t("agent.workspacePick")}
        </Button>
        <Show when={config()?.workspace}>
          <Button
            class="toolbar-btn"
            data-testid="agent.workspace.clear"
            onClick={() => void updateAgentConfig({ workspace: null })}
          >
            {t("agent.workspaceClear")}
          </Button>
        </Show>
      </div>
      <Hint>{t("agent.workspaceHint")}</Hint>
      <Show when={agentConfigError()}>
        <div class="mcp-error">{t("agent.configFailed", { message: agentConfigError()! })}</div>
      </Show>
    </div>
  );
}

import { For, Match, Switch } from "solid-js";
import Hint from "./Hint";
import Popover from "./Popover";
import AgentSettingsPanel from "./surface/AgentSettingsPanel";
import McpPanel from "./surface/McpPanel";
import { useNsT } from "../lib/i18nT";
import {
  mcpBusy,
  refreshMcpStatus,
  setSurfaceMode,
  surfaceMode,
  type SurfaceMode,
} from "../state/mcpSettings";
import { refreshAgentConfig } from "../state/agent";
import { refreshCoopStatus } from "../state/coop";

const MODES: readonly SurfaceMode[] = ["off", "mcp", "agent"];

/**
 * The Toolbar **AI** popover (M49.F): one three-state surface switch replacing the old
 * MCP on/off popover.
 *
 * - **Off** — no AI surface is active.
 * - **MCP** — serves the tool catalog on the loopback port (port, follow, snippet).
 * - **Agent** — shows the Chat + Sessions rails and configures the built-in agent.
 *
 * Follow is folded into each on-state's own panel; the switch owns only the surface.
 */
export default function SurfacePopover() {
  const t = useNsT("projects");

  const modeLabel = (mode: SurfaceMode) =>
    mode === "off" ? t("surface.off") : mode === "mcp" ? t("surface.mcp") : t("surface.agent");

  function choose(mode: SurfaceMode) {
    if (mode !== surfaceMode()) void setSurfaceMode(mode);
  }

  function open() {
    void refreshMcpStatus();
    void refreshCoopStatus();
    void refreshAgentConfig();
  }

  return (
    <Popover
      label={t("surface.label")}
      title={t("surface.title")}
      icon="robot"
      testid="toolbar.surface"
      onOpen={open}
    >
      <div class="surface-popover">
        <div class="params-heading">{t("surface.heading")}</div>
        <div class="surface-modes" role="group" aria-label={t("surface.heading")}>
          <For each={MODES}>
            {(mode) => (
              <button
                type="button"
                class="surface-mode"
                classList={{ "surface-mode-active": surfaceMode() === mode }}
                aria-pressed={surfaceMode() === mode}
                data-testid={`surface.mode.${mode}`}
                disabled={mcpBusy()}
                onClick={() => choose(mode)}
              >
                {modeLabel(mode)}
              </button>
            )}
          </For>
        </div>
        <Switch>
          <Match when={surfaceMode() === "off"}>
            <Hint>{t("surface.offHint")}</Hint>
          </Match>
          <Match when={surfaceMode() === "mcp"}>
            <McpPanel />
          </Match>
          <Match when={surfaceMode() === "agent"}>
            <AgentSettingsPanel />
          </Match>
        </Switch>
      </div>
    </Popover>
  );
}

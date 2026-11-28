import { Slider } from "@kobalte/core/slider";
import { Meter } from "@kobalte/core/meter";
import { createEffect, on, onCleanup, onMount, Show } from "solid-js";
import { useTranslation } from "solid-i18next";
import Button from "./Button";
import Combobox from "./Combobox";
import Icon from "./Icon";
import Popover from "./Popover";
import SegmentedMeter from "./SegmentedMeter";
import Tooltip from "./Tooltip";
import SharedParamsForm from "./analyzer/SharedParamsForm";
import AppearancePopover from "./toolbar/AppearancePopover";
import McpPopover from "./McpPopover";
import {
  applyOutputGain,
  initOutputMeter,
  outputDeviceId,
  outputDevices,
  outputGain,
  outputLevel,
  refreshOutputDevices,
  setOutputDeviceId,
} from "../state/output";
import { previewError } from "../audio/preview";
import {
  adjacentProjects,
  projectError,
  projectName,
  projectPath,
  projectStatus,
  refreshAdjacentProjects,
  upgradedFrom,
} from "../state/project";
import { annotations } from "../state/annotations";
import { annotationsPanelOpen, toggleAnnotationsPanel } from "../state/settings";
import { error, status } from "../state/source";
import { stepProject } from "../state/menu";
import { refreshMcpStatus } from "../state/mcpSettings";
import { meterDbLabel, meterPercent } from "../lib/format";

const DEVICE_DEFAULT_SUFFIX = " (default)";

/**
 * App toolbar (no title/branding — the native title bar carries the app name).
 *
 * Holds app-level status and the current **project name** (the New / Open / Save
 * actions live in the native **File** menu — see `src-tauri/src/menu.rs`), plus the
 * preview output (gain + device), which drives the core (ADR-9). The filter bypass
 * toggle lives in the Timeline toolbar; the audio source
 * picker lives in the bottom-left Source region.
 *
 * The **shared analysis params** (ADR-6) live here too, in an "Analysis params"
 * popover: they are global and synced across every analyzer, so they belong in the
 * app chrome rather than in each tool's params popover. See
 */
export default function Toolbar() {
  const [t] = useTranslation();
  onMount(() => {
    void refreshMcpStatus();
  });
  // The previous/next arrows follow the project's folder: a load, a save-as or a step
  // re-reads the neighbour list (unsaved projects have none).
  createEffect(on(projectPath, (path) => void refreshAdjacentProjects(path)));
  // Poll the preview output level for the meter; stop when the toolbar unmounts.
  onCleanup(initOutputMeter());

  const deviceOptions = () =>
    outputDevices().map((device) => ({
      value: device.id,
      label: device.isDefault ? `${device.name}${DEVICE_DEFAULT_SUFFIX}` : device.name,
    }));

  const projectStatusKey = () =>
    projectStatus() === "idle" ? null : `toolbar.${projectStatus()}Project`;
  const sourceStatusKey = () =>
    status() === "probing" || status() === "decoding" ? `status.${status()}` : null;

  return (
    <header class="app-toolbar" data-testid="region.toolbar">
      <span class="toolbar-project">
        <Tooltip label={t("toolbar.previousProjectHint")}>
          <Button
            class="toolbar-btn toolbar-step"
            data-testid="toolbar.project.previous"
            aria-label={t("toolbar.previousProject")}
            disabled={!adjacentProjects().previous}
            onClick={() => void stepProject(-1)}
          >
            <Icon name="angle-left" />
          </Button>
        </Tooltip>
        <span class="toolbar-name" data-testid="toolbar.project.name" title={projectName()}>
          {projectName()}
        </span>
        <Tooltip label={t("toolbar.nextProjectHint")}>
          <Button
            class="toolbar-btn toolbar-step"
            data-testid="toolbar.project.next"
            aria-label={t("toolbar.nextProject")}
            disabled={!adjacentProjects().next}
            onClick={() => void stepProject(1)}
          >
            <Icon name="angle-right" />
          </Button>
        </Tooltip>
      </span>

      <Show when={projectStatusKey()}>{(key) => <span class="app-status">{t(key())}</span>}</Show>
      <Show when={upgradedFrom() !== null}>
        <span
          class="app-status"
          data-testid="toolbar.project.upgraded"
          title={t("toolbar.upgradedHint")}
        >
          {t("toolbar.upgradedFrom", { version: upgradedFrom() })}
        </span>
      </Show>
      <Show when={sourceStatusKey()}>{(key) => <span class="app-status">{t(key())}</span>}</Show>

      <div class="toolbar-spacer" />

      <div class="toolbar-controls">
        <Popover
          label={t("toolbar.analysisParams")}
          title={t("toolbar.analysisParamsTitle")}
          icon="sliders"
          testid="toolbar.params"
        >
          <SharedParamsForm />
        </Popover>

        <span class="toolbar-divider" aria-hidden="true" />

        <Tooltip label={t("toolbar.outputGain")}>
          <div class="toolbar-group">
            <span class="toolbar-label">{t("toolbar.output")}</span>
            <Slider
              class="toolbar-slider"
              value={[outputGain()]}
              onChange={(values) => applyOutputGain(values[0])}
              minValue={0}
              maxValue={2}
              step={0.05}
              aria-label={t("toolbar.outputGain")}
            >
              <Slider.Track class="gain-track">
                <Slider.Fill class="gain-fill" />
                <Slider.Thumb class="gain-thumb" aria-label={t("toolbar.outputGain")}>
                  <Slider.Input
                    class="gain-input"
                    data-testid="toolbar.output.gain"
                    aria-label={t("toolbar.outputGain")}
                  />
                </Slider.Thumb>
              </Slider.Track>
            </Slider>
            <span class="toolbar-readout">{Math.round(outputGain() * 100)}%</span>
          </div>
        </Tooltip>

        <Tooltip label={t("toolbar.outputLevel")}>
          <div class="toolbar-group">
            <span class="toolbar-label">{t("toolbar.level")}</span>
            <Meter
              class="toolbar-meter"
              data-testid="toolbar.output.meter"
              value={meterPercent(outputLevel())}
              minValue={0}
              maxValue={100}
              getValueLabel={() => meterDbLabel(outputLevel())}
              aria-label={t("toolbar.outputLevel")}
            >
              <Meter.Track class="toolbar-meter-track">
                <SegmentedMeter value={meterPercent(outputLevel())} segments={12} />
              </Meter.Track>
            </Meter>
            <span class="toolbar-readout toolbar-meter-readout">{meterDbLabel(outputLevel())}</span>
          </div>
        </Tooltip>

        <div class="toolbar-field">
          <Combobox
            options={deviceOptions()}
            value={outputDeviceId()}
            onChange={setOutputDeviceId}
            emptyLabel={t("toolbar.systemDefault")}
            label={t("toolbar.outputDevice")}
            // Not enumerated at launch: cpal's device listing creates a HAL AudioUnit
            // per device, which makes macOS ask for microphone/audio-capture access.
            // The list is only needed once the user picks a device. See
            onOpen={() => void refreshOutputDevices()}
          />
        </div>

        <span class="toolbar-divider" aria-hidden="true" />

        <AppearancePopover />

        <McpPopover />

        <span class="toolbar-divider" aria-hidden="true" />
        <Tooltip label={t("toolbar.annotations")}>
          <Button
            class="toolbar-btn toolbar-btn-annotations"
            data-testid="toolbar.annotations"
            aria-label={t("toolbar.toggleAnnotations")}
            aria-pressed={annotationsPanelOpen()}
            onClick={toggleAnnotationsPanel}
          >
            <Icon name="annotation-sticky" />
            <Show when={!annotationsPanelOpen() && annotations().length > 0}>
              <span class="annotations-count-chip" data-testid="toolbar.annotations.count">
                {annotations().length}
              </span>
            </Show>
          </Button>
        </Tooltip>
      </div>

      <Show when={previewError()}>
        <span
          class="app-status app-status-error"
          data-testid="toolbar.preview.error"
          title={previewError() ?? undefined}
        >
          {previewError()}
        </span>
      </Show>
      <Show when={error()}>
        <span
          class="app-status app-status-error"
          data-testid="toolbar.error"
          title={error() ?? undefined}
        >
          {error()}
        </span>
      </Show>
      <Show when={projectError()}>
        <span
          class="app-status app-status-error"
          data-testid="toolbar.project.error"
          title={projectError() ?? undefined}
        >
          {projectError()}
        </span>
      </Show>
    </header>
  );
}

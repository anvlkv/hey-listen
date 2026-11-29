import { onMount, Show } from "solid-js";
import { Switch } from "@kobalte/core/switch";
import Button from "../Button";
import SelectField from "../SelectField";
import Tooltip from "../Tooltip";
import type { AudioExportChannels } from "../../bindings/AudioExportChannels";
import type { AudioExportDepth } from "../../bindings/AudioExportDepth";
import type { AudioExportFormat } from "../../bindings/AudioExportFormat";
import { meterDbLabel } from "../../lib/format";
import { useNsT } from "../../lib/i18nT";
import {
  CHANNEL_MODES,
  DEPTH_LABELS,
  FORMAT_LABELS,
  blockedReason,
  defaultExportFilter,
  depthsFor,
  exportApplyFilter,
  exportAudio,
  exportChannel,
  exportChannelChoices,
  exportChannels,
  exportDepth,
  exportError,
  exportFormat,
  exportLaneCount,
  exportedAudio,
  exporting,
  filteringExport,
  setExportApplyFilter,
  setExportChannel,
  setExportChannels,
  setExportDepth,
  setExportFormat,
} from "../../state/exportAudio";
import { filterComposed } from "../../state/graph";
import { source } from "../../state/source";
import { windowEnd, windowStart } from "../../state/timeline";

/**
 * Export rail (M43): writes the analysis window of the project source as an audio file.
 *
 * Range, format, depth, channel shaping and the optional filter are explicit choices.
 * The **Apply the filter graph** switch is independent of the app's filter switch, and
 * sends the composed graph even while a frontend debounce is pending. Nothing here
 * changes the source, the filter switch or the analysis window.
 */

const FORMAT_OPTIONS = (["wav", "flac", "aiff"] as AudioExportFormat[]).map((value) => ({
  value,
  label: FORMAT_LABELS[value],
}));

/** The catalogue key for a channel mode (the label is prose, the id is not). */
const CHANNEL_KEY: Record<AudioExportChannels, string> = {
  all: "export.allChannels",
  mono: "export.mono",
  single: "export.single",
};

export default function AudioExportPanel() {
  const t = useNsT("projects");
  const errors = useNsT("errors");
  // Opening the rail seeds the filter switch from the app's current filter state; the
  // user can then flip it without touching the app's own switch.
  onMount(() => setExportApplyFilter(defaultExportFilter()));

  const depthOptions = () =>
    depthsFor(exportFormat()).map((value: AudioExportDepth) => ({
      value,
      label: DEPTH_LABELS[value],
    }));

  const duration = () => `${Math.max(0, windowEnd() - windowStart()).toFixed(2)} s`;
  const disabled = () => blockedReason() != null;

  return (
    <div class="app-source" data-testid="region.export">
      <div class="src-heading">{t("export.heading")}</div>
      <span class="src-hero-hint">{t("export.hero")}</span>

      <div class="export-field">
        <span class="src-label">{t("export.range")}</span>
        <span class="src-readout" data-testid="export.range">
          {windowStart().toFixed(2)} – {windowEnd().toFixed(2)} s ({duration()})
        </span>
      </div>

      <div class="export-field">
        <span class="src-label">{t("export.format")}</span>
        <SelectField
          options={FORMAT_OPTIONS}
          value={exportFormat()}
          onChange={setExportFormat}
          ariaLabel={t("export.formatAria")}
          testId="export.format"
          disabled={disabled()}
        />
      </div>

      <div class="export-field">
        <span class="src-label">{t("export.depth")}</span>
        <SelectField
          options={depthOptions()}
          value={exportDepth()}
          onChange={setExportDepth}
          ariaLabel={t("export.depthAria")}
          testId="export.depth"
          disabled={disabled()}
        />
      </div>

      <div class="export-field">
        <span class="src-label">{t("export.channels")}</span>
        <SelectField
          options={CHANNEL_MODES.map((value) => ({
            value,
            label: t(CHANNEL_KEY[value]),
          }))}
          value={exportChannels()}
          onChange={setExportChannels}
          ariaLabel={t("export.channelsAria")}
          testId="export.channels"
          disabled={disabled()}
        />
      </div>

      <Show when={exportChannels() === "single"}>
        <div class="export-field">
          <span class="src-label">{t("export.channel")}</span>
          <SelectField
            options={exportChannelChoices()}
            value={exportChannel()}
            onChange={setExportChannel}
            ariaLabel={t("export.channelAria")}
            testId="export.channel"
            disabled={disabled()}
          />
        </div>
      </Show>

      <Tooltip
        label={filterComposed() ? t("export.applyFilterHint") : t("export.composeFilterHint")}
      >
        <Switch
          class="toolbar-switch"
          checked={exportApplyFilter()}
          disabled={disabled() || !filterComposed()}
          onChange={(enabled) => setExportApplyFilter(enabled)}
        >
          <Switch.Label class="toolbar-label">{t("export.applyFilter")}</Switch.Label>
          <Switch.Input class="toolbar-switch-input" data-testid="export.filter" />
          <Switch.Control class="toolbar-switch-control">
            <Switch.Thumb class="toolbar-switch-thumb" />
          </Switch.Control>
        </Switch>
      </Tooltip>

      <Show when={filteringExport()}>
        <span class="src-readout">{t("export.outputChannels", { count: exportLaneCount() })}</span>
      </Show>

      <Button
        class="src-button"
        data-testid="export.run"
        disabled={disabled() || exporting()}
        onClick={() => void exportAudio()}
      >
        {exporting() ? t("export.exporting") : t("export.run")}
      </Button>

      <Show when={blockedReason()}>
        {(reason) => (
          <span class="src-readout" data-testid="export.reason">
            {errors(reason())}
          </span>
        )}
      </Show>

      <Show when={exportedAudio()}>
        {(file) => (
          <div class="source-summary" data-testid="export.result">
            <span class="source-name">{file().path}</span>
            <span class="source-meta">
              {FORMAT_LABELS[file().format]} · {DEPTH_LABELS[file().depth]} · {file().channels} ch ·{" "}
              {file().sampleRate} Hz · {file().duration.toFixed(2)} s
            </span>
            <span class="source-meta">
              {t("export.peak", { value: meterDbLabel(file().peak) })}
              {file().clipping ? ` · ${t("export.clipped")}` : ""}
            </span>
          </div>
        )}
      </Show>

      <Show when={exportError()}>
        {(message) => (
          <div class="src-error" data-testid="export.error" title={message()}>
            {message()}
          </div>
        )}
      </Show>

      <Show when={source() == null}>
        <span class="src-hero-hint">{t("export.openFirst")}</span>
      </Show>
    </div>
  );
}

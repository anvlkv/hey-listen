import { Show } from "solid-js";
import Button from "../Button";
import Combobox from "../Combobox";
import Icon from "../Icon";
import Tooltip from "../Tooltip";
import { useNsT } from "../../lib/i18nT";
import {
  choice,
  deviceId,
  devices,
  mixMicDeviceId,
  mixSystemDeviceId,
  processes,
  recording,
  refreshProcesses,
  setDeviceId,
  setMixMicDeviceId,
  setMixSystemDeviceId,
  setTargetPid,
  targetPid,
} from "../../state/capture";

interface DeviceLike {
  id: string;
  name: string;
}

const micDevices = () => devices().filter((d) => d.sourceKind === "mic" && !d.isLoopback);
const systemDevices = () => devices().filter((d) => d.sourceKind === "system" || d.isLoopback);

const toOptions = (list: DeviceLike[]) =>
  list.map((device) => ({ value: device.id, label: device.name }));

function deviceOptions() {
  return toOptions(choice() === "mic" ? micDevices() : systemDevices());
}

function processOptions() {
  return processes().map((proc) => ({
    value: String(proc.pid),
    label: proc.isOutputActive ? `${proc.name} ●` : proc.name,
  }));
}

/** The device / application / mix inputs for live kinds. */
export default function LiveSourceInputs() {
  const t = useNsT("projects");
  return (
    <>
      <Show when={choice() === "mic" || choice() === "system"}>
        <div class="src-field">
          <span class="src-label">{t("live.device")}</span>
          <Combobox
            options={deviceOptions()}
            value={deviceId()}
            onChange={setDeviceId}
            emptyLabel={t("live.systemDefault")}
            label={t("live.device")}
            disabled={recording()}
          />
        </div>
      </Show>

      <Show when={choice() === "process"}>
        <div class="src-stack">
          <span class="src-label">{t("live.application")}</span>
          <Combobox
            options={processOptions()}
            value={targetPid() == null ? null : String(targetPid())}
            onChange={(value) => setTargetPid(value == null ? null : Number(value))}
            placeholder={t("live.chooseApp")}
            label={t("live.application")}
            disabled={recording()}
          />
          <Tooltip label={t("live.refreshApps")}>
            <Button
              class="src-mini icon-btn"
              aria-label={t("live.refreshAppsAria")}
              onClick={() => void refreshProcesses()}
            >
              <Icon name="arrows-rotate" />
            </Button>
          </Tooltip>
        </div>
      </Show>

      <Show when={choice() === "mix"}>
        <div class="src-stack">
          <Combobox
            options={toOptions(micDevices())}
            value={mixMicDeviceId()}
            onChange={setMixMicDeviceId}
            emptyLabel={t("live.micDefault")}
            label={t("live.micDevice")}
            disabled={recording()}
          />
          <Combobox
            options={toOptions(systemDevices())}
            value={mixSystemDeviceId()}
            onChange={setMixSystemDeviceId}
            emptyLabel={t("live.systemDefaultDevice")}
            label={t("live.systemDevice")}
            disabled={recording()}
          />
        </div>
      </Show>
    </>
  );
}

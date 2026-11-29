import { Meter } from "@kobalte/core/meter";
import { NumberField } from "@kobalte/core/number-field";
import { Slider } from "@kobalte/core/slider";
import { Show } from "solid-js";
import Button from "../Button";
import Icon from "../Icon";
import SegmentedMeter from "../SegmentedMeter";
import Tooltip from "../Tooltip";
import type { NumberDrag } from "../../lib/dragNumber";
import { useNsT } from "../../lib/i18nT";
import { formatClock, meterDbLabel, meterPercent } from "../../lib/format";
import {
  applyGain,
  cancelCountdown,
  countdown,
  elapsed,
  gain,
  level,
  monitoring,
  paused,
  recording,
  setStartDelay,
  setTargetDuration,
  startCapture,
  startDelay,
  stopCapture,
  targetDuration,
  togglePause,
} from "../../state/capture";

function positive(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : fallback;
}

function readout() {
  const target = targetDuration();
  return target > 0 ? `${formatClock(elapsed())} / ${formatClock(target)}` : formatClock(elapsed());
}

/** Gain, level meter, timing, and record/stop controls for live kinds. */
export default function LiveControls(props: { startDrag: NumberDrag; stopDrag: NumberDrag }) {
  const t = useNsT("projects");
  return (
    <>
      <Slider
        class="src-field"
        value={[gain()]}
        onChange={(values) => void applyGain(values[0])}
        minValue={0}
        maxValue={4}
        step={0.05}
        aria-label={t("live.inputGain")}
      >
        <Slider.Label class="src-label">{t("live.gain")}</Slider.Label>
        <Slider.Track class="gain-track">
          <Slider.Fill class="gain-fill" />
          <Slider.Thumb class="gain-thumb" aria-label={t("live.inputGain")}>
            <Slider.Input class="gain-input" aria-label={t("live.inputGain")} />
          </Slider.Thumb>
        </Slider.Track>
        <span class="src-readout">{Math.round(gain() * 100)}%</span>
      </Slider>

      <Tooltip label={monitoring() ? t("live.levelLive") : t("live.levelPlain")}>
        <Meter
          class="src-field"
          value={meterPercent(level())}
          minValue={0}
          maxValue={100}
          getValueLabel={() => meterDbLabel(level())}
        >
          <Meter.Label class="src-label">{t("live.level")}</Meter.Label>
          <Meter.Track class="src-meter">
            <SegmentedMeter value={meterPercent(level())} segments={18} />
          </Meter.Track>
          <span class="src-readout">{meterDbLabel(level())}</span>
        </Meter>
      </Tooltip>

      <Show when={!recording()}>
        <div class="src-field src-timing">
          <Tooltip label={t("live.startHint")}>
            <NumberField
              class="src-numfield"
              value={startDelay()}
              onChange={(value) => setStartDelay(positive(value, 0))}
              minValue={0}
              step={1}
              format={false}
            >
              <NumberField.Label class="src-label">{t("live.startIn")}</NumberField.Label>
              <NumberField.Input
                class={`src-num num-drag${props.startDrag.dragging() ? " num-dragging" : ""}`}
                {...props.startDrag.handlers}
              />
            </NumberField>
          </Tooltip>
          <span class="src-unit">s</span>

          <Tooltip label={t("live.stopHint")}>
            <NumberField
              class="src-numfield"
              value={targetDuration()}
              onChange={(value) => setTargetDuration(positive(value, 0))}
              minValue={0}
              step={1}
              format={false}
            >
              <NumberField.Label class="src-label">{t("live.stopAfter")}</NumberField.Label>
              <NumberField.Input
                class={`src-num num-drag${props.stopDrag.dragging() ? " num-dragging" : ""}`}
                placeholder="0"
                {...props.stopDrag.handlers}
              />
            </NumberField>
          </Tooltip>
          <span class="src-unit">s</span>
        </div>
      </Show>

      <div class="src-actions">
        <Show when={countdown() != null}>
          <Button class="src-button" onClick={cancelCountdown}>
            {t("live.cancel", { seconds: countdown() })}
          </Button>
        </Show>
        <Show when={countdown() == null && !recording()}>
          <Tooltip label={t("live.record")}>
            <Button
              class="src-button src-record icon-btn"
              data-testid="source.record"
              aria-label={t("live.record")}
              onClick={() => void startCapture()}
            >
              <Icon name="record-vinyl" />
            </Button>
          </Tooltip>
        </Show>
        <Show when={recording()}>
          <Tooltip label={paused() ? t("live.resume") : t("live.pause")}>
            <Button
              class="src-button icon-btn"
              data-testid="source.pause"
              aria-label={paused() ? t("live.resumeAria") : t("live.pauseAria")}
              onClick={() => void togglePause()}
            >
              <Icon name={paused() ? "circle-play" : "circle-pause"} />
            </Button>
          </Tooltip>
          <span class="src-readout">{readout()}</span>
          <Tooltip label={t("live.stop")}>
            <Button
              class="src-button src-stop icon-btn"
              data-testid="source.stop"
              aria-label={t("live.stopAria")}
              onClick={() => void stopCapture()}
            >
              <Icon name="stop" />
            </Button>
          </Tooltip>
        </Show>
      </div>
    </>
  );
}

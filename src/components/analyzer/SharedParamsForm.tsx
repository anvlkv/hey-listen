import { NumberField } from "@kobalte/core/number-field";
import { Switch } from "@kobalte/core/switch";
import { useAnalyzerT } from "../../lib/analyzerText";
import Hint from "../Hint";
import SelectField from "../SelectField";
import Tooltip from "../Tooltip";
import SharedModelParams from "./SharedModelParams";
import { createNumberDrag } from "../../lib/dragNumber";
import {
  ANALYSIS_RATES,
  FFT_SIZES,
  HOP_OPTIONS,
  WINDOW_FNS,
  fftSize,
  freqMaxHz,
  freqMinHz,
  hop,
  randomizedOverlap,
  resampleTo,
  setFftSize,
  setFreqMaxHz,
  setFreqMinHz,
  setHop,
  setRandomizedOverlap,
  setResampleTo,
  setWindowFn,
  windowFn,
} from "../../state/analysis";

/**
 * The **shared** analysis params (ADR-6), rendered from the main **Toolbar** (via a
 * popover). Editing any control updates the one frontend store, so every open tool
 * re-runs with the same conditioning. Per-tool params are appended by the tool.
 *
 */
export default function SharedParamsForm() {
  const t = useAnalyzerT();
  const fftOptions = FFT_SIZES.map((size) => ({ value: size, label: `${size}` }));
  // Kobalte's Select drops an option whose raw value is `null`, so the "source rate"
  // option carries a string sentinel and maps back to `null` on change.
  const sourceRate = "source";
  const hopOptions = () =>
    HOP_OPTIONS.map((option) => ({
      value: option.value,
      label: t(`shared.hopOptions.${option.key}.label`),
    }));
  const windowOptions = () =>
    WINDOW_FNS.map((option) => ({
      value: option.value,
      label: t(`shared.windowFns.${option.key}.label`),
    }));
  const rateOptions = () =>
    ANALYSIS_RATES.map((option) => ({
      value: option.value == null ? sourceRate : String(option.value),
      label: t(`shared.rates.${option.key}.label`),
    }));
  const rateValue = () => {
    const value = resampleTo();
    return value == null ? sourceRate : String(value);
  };

  // "When to use which" help for the current choice, surfaced as each field's
  // tooltip. The per-option copy lives in the `analyzers` catalogue.
  const fftHelp = () => t(`shared.fftHelp.${fftSize()}`);
  const hopHelp = () => {
    const option = HOP_OPTIONS.find((entry) => entry.value === hop());
    return option ? t(`shared.hopOptions.${option.key}.help`) : undefined;
  };
  const windowHelp = () => {
    const option = WINDOW_FNS.find((entry) => entry.value === windowFn());
    return option ? t(`shared.windowFns.${option.key}.help`) : undefined;
  };
  const rateHelp = () => {
    const option = ANALYSIS_RATES.find((entry) => entry.value === resampleTo());
    return option ? t(`shared.rates.${option.key}.help`) : undefined;
  };

  // The frequency-range fields also accept drag-to-adjust (M7).
  const freqMinDrag = createNumberDrag({
    value: freqMinHz,
    onInput: (value) => setFreqMinHz(Math.max(0, Math.round(value))),
    step: 50,
    min: 0,
  });
  const freqMaxDrag = createNumberDrag({
    value: freqMaxHz,
    onInput: (value) => setFreqMaxHz(Math.max(0, Math.round(value))),
    step: 50,
    min: 0,
  });

  return (
    <div class="params-form">
      <div class="params-heading">
        {t("shared.heading")} <span class="params-dim">{t("shared.synced")}</span>
      </div>

      <Tooltip label={fftHelp()}>
        <label class="params-field">
          <span class="params-label">{t("shared.fftSize")}</span>
          <SelectField
            options={fftOptions}
            value={fftSize()}
            onChange={setFftSize}
            label={t("shared.fftSize")}
          />
        </label>
      </Tooltip>

      <Tooltip label={hopHelp()}>
        <label class="params-field">
          <span class="params-label">{t("shared.hop")}</span>
          <SelectField
            options={hopOptions()}
            value={hop()}
            onChange={setHop}
            label={t("shared.hop")}
          />
        </label>
      </Tooltip>

      <Tooltip label={windowHelp()}>
        <label class="params-field">
          <span class="params-label">{t("shared.window")}</span>
          <SelectField
            options={windowOptions()}
            value={windowFn()}
            onChange={setWindowFn}
            label={t("shared.windowLabel")}
          />
        </label>
      </Tooltip>

      <Tooltip label={rateHelp()}>
        <label class="params-field">
          <span class="params-label">{t("shared.analysisRate")}</span>
          <SelectField
            options={rateOptions()}
            value={rateValue()}
            onChange={(value) => setResampleTo(value === sourceRate ? null : Number(value))}
            label={t("shared.analysisRateLabel")}
          />
        </label>
      </Tooltip>

      <div class="params-field">
        <span class="params-label">{t("shared.randomized")}</span>
        <Tooltip label={t("shared.randomizedHelp")}>
          <Switch
            class="params-switch"
            checked={randomizedOverlap()}
            onChange={setRandomizedOverlap}
          >
            <Switch.Input class="params-switch-input" />
            <Switch.Control class="params-switch-control">
              <Switch.Thumb class="params-switch-thumb" />
            </Switch.Control>
          </Switch>
        </Tooltip>
      </div>

      <Tooltip label={t("shared.frequencyRangeHelp")}>
        <div class="params-field params-range">
          <span class="params-label">{t("shared.frequencyRange")}</span>
          <div class="params-range-inputs">
            <NumberField
              class="params-num"
              value={freqMinHz()}
              onChange={(value) => setFreqMinHz(nonNegative(value, 0))}
              minValue={0}
              step={50}
              format={false}
            >
              <NumberField.Input
                class={`src-num num-drag${freqMinDrag.dragging() ? " num-dragging" : ""}`}
                aria-label={t("shared.minFreq")}
                {...freqMinDrag.handlers}
              />
            </NumberField>
            <span class="params-dim">–</span>
            <NumberField
              class="params-num"
              value={freqMaxHz()}
              onChange={(value) => setFreqMaxHz(nonNegative(value, 0))}
              minValue={0}
              step={50}
              format={false}
            >
              <NumberField.Input
                class={`src-num num-drag${freqMaxDrag.dragging() ? " num-dragging" : ""}`}
                placeholder={t("shared.nyquist")}
                aria-label={t("shared.maxFreq")}
                {...freqMaxDrag.handlers}
              />
            </NumberField>
            <span class="params-dim">Hz</span>
          </div>
        </div>
      </Tooltip>

      <SharedModelParams />

      <Hint>{t("shared.hint")}</Hint>
    </div>
  );
}

function nonNegative(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : fallback;
}

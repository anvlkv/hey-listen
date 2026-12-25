import { NumberField } from "@kobalte/core/number-field";
import { Switch as KSwitch } from "@kobalte/core/switch";
import { For, Match, Show, Switch, untrack } from "solid-js";
import { useAnalyzerT } from "../../lib/analyzerText";
import SelectField from "../SelectField";
import Tooltip from "../Tooltip";
import { createNumberDrag } from "../../lib/dragNumber";
import {
  analyzerById,
  setToolOption,
  toolOptions,
  type AnalyzerId,
  type ToolParamField,
} from "../../state/analyzer";
import { optionHelp, optionLabel } from "../../state/analyzer/optionMeta";

/**
 * Per-tool params (not shared), rendered in the analyzer's params popover below the
 * shared params form. The fields come from the tool's registry entry, so a new tool
 * only declares its params — no bespoke form component.
 *
 */
export default function ToolParamsForm(props: { id: AnalyzerId }) {
  const t = useAnalyzerT();
  const fields = () => analyzerById(props.id).params ?? [];

  /** A field's label: engine options from Rust, view-only options from the catalogue. */
  const labelOf = (field: ToolParamField) =>
    field.target === "view"
      ? t(`params.${props.id}.${field.key}.label`, { defaultValue: field.label })
      : optionLabel(props.id, field.key, field.label);

  /** A field's help line, resolved the same way (view-only copy lives in the catalogue). */
  const helpOf = (field: ToolParamField) =>
    field.target === "view"
      ? t(`params.${props.id}.${field.key}.help`, { defaultValue: field.title ?? field.label })
      : optionHelp(props.id, field.key, field.title ?? field.label);

  /** Select choices: catalogue copy where it exists, the descriptor's label otherwise. */
  const optionsOf = (field: ToolParamField) =>
    (field.options ?? []).map((option) => ({
      value: option.value,
      label: t(`params.${props.id}.${field.key}.options.${option.value}`, {
        defaultValue: option.label,
      }),
    }));

  return (
    <Show when={fields().length > 0}>
      <div class="params-form params-tool">
        <div class="params-heading">
          {t("tab.toolParams")} <span class="params-dim">{t("tab.toolParamsOnly")}</span>
        </div>
        <For each={fields()}>
          {(field) => (
            <Switch
              fallback={
                <NumericParam
                  id={props.id}
                  field={field}
                  label={labelOf(field)}
                  help={helpOf(field)}
                />
              }
            >
              <Match when={field.kind === "select"}>
                {/* A `div`, not a `label`: a `<label>` wrapping the Kobalte trigger re-activates
                    it on every click, opening then immediately closing the listbox. */}
                <Tooltip label={helpOf(field)}>
                  <div class="params-field" data-testid={`toolparam.${props.id}.${field.key}`}>
                    <span class="params-label">{labelOf(field)}</span>
                    <SelectField
                      options={optionsOf(field)}
                      value={toolOptions[props.id][field.key]}
                      onChange={(value) => setToolOption(props.id, field.key, value)}
                      label={labelOf(field)}
                    />
                  </div>
                </Tooltip>
              </Match>
              <Match when={field.kind === "toggle"}>
                <ToggleParam
                  id={props.id}
                  field={field}
                  label={labelOf(field)}
                  help={helpOf(field)}
                />
              </Match>
            </Switch>
          )}
        </For>
      </div>
    </Show>
  );
}

/**
 * An on/off tool param, rendered as a switch (0/1 crossing IPC unchanged).
 *
 * The row is a **`div`**, not a `label`, and that is load-bearing: Kobalte's
 * `Switch.Control` is a `div` with its own `onClick` → `toggle()`, and the `Switch.Input`
 * it hides is a real checkbox. A wrapping `label` activates that checkbox too, so a click
 * on the switch fired **both** toggles and cancelled itself out — the visible track never
 * responded. The working "Randomized overlap" row in `SharedParamsForm` is a `div` for the
 * same reason. The accessible name comes from the input's `aria-label`.
 */
function ToggleParam(props: {
  id: AnalyzerId;
  field: ToolParamField;
  label: string;
  help: string;
}) {
  const on = () => toolOptions[props.id][props.field.key] !== 0;
  return (
    <div class="params-field" data-testid={`toolparam.${props.id}.${props.field.key}`}>
      <span class="params-label">{props.label}</span>
      <Tooltip label={props.help}>
        <KSwitch
          class="params-switch"
          checked={on()}
          onChange={(checked) => setToolOption(props.id, props.field.key, checked ? 1 : 0)}
        >
          <KSwitch.Input class="params-switch-input" aria-label={props.label} />
          <KSwitch.Control class="params-switch-control">
            <KSwitch.Thumb class="params-switch-thumb" />
          </KSwitch.Control>
        </KSwitch>
      </Tooltip>
    </div>
  );
}

/** A numeric tool param, draggable up/down as well as typed (M7). */
function NumericParam(props: {
  id: AnalyzerId;
  field: ToolParamField;
  label: string;
  help: string;
}) {
  const drag = createNumberDrag({
    value: () => toolOptions[props.id][props.field.key],
    onInput: (value) =>
      setToolOption(props.id, props.field.key, clampNumber(value, props.field.value, props.field)),
    step: untrack(() => props.field.step ?? 1),
    min: untrack(() => props.field.min),
    max: untrack(() => props.field.max),
  });

  return (
    <Tooltip label={props.help}>
      <label
        class="params-field params-field-num"
        data-testid={`toolparam.${props.id}.${props.field.key}`}
      >
        <span class="params-label">{props.label}</span>
        <div class="params-range-inputs">
          <NumberField
            class="params-num"
            value={toolOptions[props.id][props.field.key]}
            onChange={(value) =>
              setToolOption(
                props.id,
                props.field.key,
                clampNumber(value, props.field.value, props.field),
              )
            }
            minValue={props.field.min}
            maxValue={props.field.max}
            step={props.field.step}
            format={false}
          >
            <NumberField.Input
              class={`src-num num-drag${drag.dragging() ? " num-dragging" : ""}`}
              aria-label={props.label}
              {...drag.handlers}
            />
          </NumberField>
          <Show when={props.field.suffix}>
            <span class="params-dim">{props.field.suffix}</span>
          </Show>
        </div>
      </label>
    </Tooltip>
  );
}

function clampNumber(
  raw: string | number,
  fallback: number,
  field: { min?: number; max?: number },
): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  const min = field.min ?? -Infinity;
  const max = field.max ?? Infinity;
  return Math.min(max, Math.max(min, parsed));
}

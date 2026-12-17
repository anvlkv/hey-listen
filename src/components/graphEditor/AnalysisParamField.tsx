import { Match, Show, Switch } from "solid-js";
import type { AnalysisParamDef } from "../../bindings/AnalysisParamDef";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import SelectField, { type SelectOption } from "../SelectField";

function numberText(value: JsonValue): string {
  return typeof value === "number" ? String(value) : "";
}

function stringText(value: JsonValue): string {
  return typeof value === "string" ? value : "";
}

function choiceOptions(choices: readonly string[]): SelectOption<string>[] {
  return choices.map((choice) => ({ value: choice, label: choice }));
}

/**
 * One keyed analysis parameter: the mixed-type sibling of the audio `ParamField`
 * (number, boolean, enum string, or a nullable number/string) rendered from the catalog's
 * [`AnalysisParamDef`].
 */
export default function AnalysisParamField(props: {
  def: AnalysisParamDef;
  /** Picker choices overriding the catalog's (e.g. a visualizer's axis mapping). */
  choices?: string[] | null;
  value: JsonValue;
  onInput: (value: JsonValue) => void;
}) {
  const kind = () => props.def.kind;
  const choices = () => props.choices ?? props.def.choices ?? null;
  const inputClass = "graph-param-input nodrag nopan";

  return (
    <label class="graph-param analysis-param" title={props.def.help || undefined}>
      <span class="graph-param-label">{props.def.label}</span>
      <Switch>
        <Match when={kind() === "boolean"}>
          <input
            type="checkbox"
            class="nodrag nopan analysis-checkbox"
            checked={props.value === true}
            onChange={(event) => props.onInput(event.currentTarget.checked)}
          />
        </Match>
        <Match when={kind() === "string" && choices()}>
          <SelectField
            class="analysis-select nodrag nopan"
            options={choiceOptions(choices() ?? [])}
            value={stringText(props.value)}
            onChange={(value) => props.onInput(value)}
            ariaLabel={props.def.label}
            sameWidth={false}
          />
        </Match>
        <Match when={kind() === "string"}>
          <input
            type="text"
            class={inputClass}
            value={stringText(props.value)}
            onChange={(event) => props.onInput(event.currentTarget.value)}
          />
        </Match>
        <Match when={kind() === "nullableString" && choices()}>
          <SelectField
            class="analysis-select nodrag nopan"
            options={[{ value: "", label: "Auto" }, ...choiceOptions(choices() ?? [])]}
            value={stringText(props.value)}
            onChange={(value) => props.onInput(value === "" ? null : value)}
            ariaLabel={props.def.label}
            sameWidth={false}
          />
        </Match>
        <Match when={kind() === "nullableString"}>
          <input
            type="text"
            class={inputClass}
            value={stringText(props.value)}
            onChange={(event) => {
              const text = event.currentTarget.value.trim();
              props.onInput(text === "" ? null : text);
            }}
          />
        </Match>
        <Match when={kind() === "nullableNumber"}>
          <input
            type="number"
            class={inputClass}
            min={props.def.min ?? undefined}
            max={props.def.max ?? undefined}
            step={props.def.step ?? undefined}
            value={numberText(props.value)}
            onChange={(event) => {
              const raw = event.currentTarget.value;
              props.onInput(raw === "" ? null : Number(raw));
            }}
          />
        </Match>
        <Match when={kind() === "number"}>
          <input
            type="number"
            class={inputClass}
            min={props.def.min ?? undefined}
            max={props.def.max ?? undefined}
            step={props.def.step ?? undefined}
            value={numberText(props.value)}
            onChange={(event) => props.onInput(Number(event.currentTarget.value))}
          />
        </Match>
      </Switch>
      <Show when={props.def.unit}>
        <span class="graph-param-unit">{props.def.unit}</span>
      </Show>
    </label>
  );
}

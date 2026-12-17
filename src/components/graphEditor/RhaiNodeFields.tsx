import { For, Show } from "solid-js";
import type { Axis } from "../../bindings/Axis";
import type { Family } from "../../bindings/Family";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import { AXIS_ORDER, FAMILY_ORDER, rhaiInputs, rhaiOutputs } from "../../lib/analysisGraph";
import { RHAI_DEFAULT_SNIPPET } from "../../lib/analysisGraph/snippets";
import { invoke } from "../../lib/ipc";
import {
  removeAnalysisParam,
  replaceAnalysisParam,
  updateAnalysisParam,
} from "../../state/analysisGraph";
import { projectPath } from "../../state/project";
import { openRhaiTab } from "../../state/workbench";
import Icon from "../Icon";
import SelectField, { type SelectOption } from "../SelectField";

const FAMILY_OPTIONS: SelectOption<Family>[] = FAMILY_ORDER.map((family) => ({
  value: family,
  label: family,
}));
const AXIS_OPTIONS: SelectOption<Axis>[] = AXIS_ORDER.map((axis) => ({ value: axis, label: axis }));

interface OutputRow {
  name: string;
  family: Family;
  axis: Axis;
}

function uniqueName(taken: string[], stem: string): string {
  let index = taken.length + 1;
  let name = `${stem}${index}`;
  while (taken.includes(name)) {
    index += 1;
    name = `${stem}${index}`;
  }
  return name;
}

function stringValue(value: JsonValue | undefined): string {
  return typeof value === "string" ? value : "";
}

/**
 * The compact `rhai` node card (M48.K): icon actions for the code tab and the script
 * file, plus port management (add/remove/rename inputs and outputs with family/axis
 * dropdowns). Inline scripts show no file field at all; a file-backed node (`scriptFile`
 * set) shows its project-relative path with browse / back-to-inline actions.
 */
export default function RhaiNodeFields(props: {
  nodeId: string;
  params: Record<string, JsonValue>;
}) {
  const inputs = () => rhaiInputs(props.params);
  const outputs = (): OutputRow[] =>
    rhaiOutputs(props.params).map((port) => ({
      name: port.name,
      family: port.edgeType.family,
      axis: port.edgeType.axis,
    }));
  const scriptFile = () => stringValue(props.params.scriptFile);

  function setInputs(names: string[]) {
    replaceAnalysisParam(props.nodeId, "inputs", names);
  }
  function renameInput(index: number, name: string) {
    const next = [...inputs()];
    next[index] = name;
    setInputs(next);
  }
  function removeInput(index: number) {
    setInputs(inputs().filter((_, position) => position !== index));
  }
  function addInput() {
    setInputs([...inputs(), uniqueName(inputs(), "in")]);
  }

  function setOutputs(list: OutputRow[]) {
    const value = Object.fromEntries(
      list.map((item) => [item.name, { family: item.family, axis: item.axis }]),
    );
    replaceAnalysisParam(props.nodeId, "outputs", value as JsonValue);
  }
  function updateOutput(index: number, patch: Partial<OutputRow>) {
    const next = [...outputs()];
    next[index] = { ...next[index], ...patch };
    setOutputs(next);
  }
  function removeOutput(index: number) {
    if (outputs().length <= 1) return;
    setOutputs(outputs().filter((_, position) => position !== index));
  }
  function addOutput() {
    const taken = outputs().map((item) => item.name);
    setOutputs([
      ...outputs(),
      { name: uniqueName(taken, "out"), family: "scalar", axis: "scalar" },
    ]);
  }

  async function browseScriptFile() {
    try {
      const path = await invoke<string | null>("pick_rhai_script_file", {
        projectPath: projectPath(),
      });
      if (!path) return;
      removeAnalysisParam(props.nodeId, "script");
      updateAnalysisParam(props.nodeId, "scriptFile", path);
    } catch (err) {
      console.error("could not pick a Rhai script file", err);
    }
  }

  function useInlineScript() {
    removeAnalysisParam(props.nodeId, "scriptFile");
    updateAnalysisParam(props.nodeId, "script", RHAI_DEFAULT_SNIPPET.script);
  }

  return (
    <div class="analysis-rhai">
      <div class="analysis-rhai-actions">
        <button
          type="button"
          class="analysis-rhai-icon nodrag nopan"
          data-testid="analysis.rhai.edit"
          aria-label="Edit code"
          title="Edit code"
          onClick={() => openRhaiTab(props.nodeId, `Rhai · ${props.nodeId}`)}
        >
          <Icon name="pen-to-square" />
        </button>
        <Show when={!scriptFile()}>
          <button
            type="button"
            class="analysis-rhai-icon nodrag nopan"
            data-testid="analysis.rhai.pickFile"
            aria-label="Use a script file"
            title="Use a script file"
            onClick={() => void browseScriptFile()}
          >
            <Icon name="folder-open" />
          </button>
        </Show>
      </div>

      <Show when={scriptFile()}>
        <div class="analysis-rhai-file">
          <input
            type="text"
            class="graph-param-input nodrag nopan"
            data-testid="analysis.rhai.scriptFile"
            aria-label="Script file"
            title={scriptFile()}
            value={scriptFile()}
            readOnly
          />
          <button
            type="button"
            class="analysis-rhai-icon nodrag nopan"
            data-testid="analysis.rhai.browse"
            aria-label="Browse script file"
            title="Browse script file"
            onClick={() => void browseScriptFile()}
          >
            <Icon name="folder-open" />
          </button>
          <button
            type="button"
            class="analysis-rhai-icon nodrag nopan"
            data-testid="analysis.rhai.clearFile"
            aria-label="Use inline script"
            title="Use inline script"
            onClick={useInlineScript}
          >
            <Icon name="xmark" />
          </button>
        </div>
      </Show>

      <div class="analysis-rhai-ports">
        <span class="graph-param-label">Inputs</span>
        <For each={inputs()}>
          {(name, index) => (
            <div class="analysis-rhai-port">
              <input
                type="text"
                class="graph-param-input nodrag nopan"
                data-testid="analysis.rhai.input"
                value={name}
                onChange={(event) => renameInput(index(), event.currentTarget.value)}
              />
              <button
                type="button"
                class="analysis-rhai-remove nodrag nopan"
                aria-label="Remove input"
                onClick={() => removeInput(index())}
              >
                ×
              </button>
            </div>
          )}
        </For>
        <button
          type="button"
          class="analysis-rhai-add nodrag nopan"
          data-testid="analysis.rhai.addInput"
          onClick={addInput}
        >
          + Input
        </button>
      </div>

      <div class="analysis-rhai-ports">
        <span class="graph-param-label">Outputs</span>
        <For each={outputs()}>
          {(output, index) => (
            <div class="analysis-rhai-port">
              <input
                type="text"
                class="graph-param-input nodrag nopan"
                data-testid="analysis.rhai.output"
                value={output.name}
                onChange={(event) => updateOutput(index(), { name: event.currentTarget.value })}
              />
              <SelectField
                class="analysis-select nodrag nopan"
                options={FAMILY_OPTIONS}
                value={output.family}
                onChange={(family) => updateOutput(index(), { family })}
                ariaLabel="Family"
                testId="analysis.rhai.family"
                sameWidth={false}
              />
              <SelectField
                class="analysis-select nodrag nopan"
                options={AXIS_OPTIONS}
                value={output.axis}
                onChange={(axis) => updateOutput(index(), { axis })}
                ariaLabel="Axis"
                testId="analysis.rhai.axis"
                sameWidth={false}
              />
              <button
                type="button"
                class="analysis-rhai-remove nodrag nopan"
                data-testid="analysis.rhai.removeOutput"
                aria-label="Remove output"
                onClick={() => removeOutput(index())}
              >
                ×
              </button>
            </div>
          )}
        </For>
        <button
          type="button"
          class="analysis-rhai-add nodrag nopan"
          data-testid="analysis.rhai.addOutput"
          onClick={addOutput}
        >
          + Output
        </button>
      </div>
    </div>
  );
}

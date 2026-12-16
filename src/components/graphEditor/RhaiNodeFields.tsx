import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import { rhaiInputs } from "../../lib/analysisGraph";
import { removeAnalysisParam, updateAnalysisParam } from "../../state/analysisGraph";
import RhaiEditor from "./RhaiEditor";

function inputsText(value: JsonValue | undefined): string {
  if (!Array.isArray(value)) return "";
  return value.filter((item): item is string => typeof item === "string").join(", ");
}

function outputsText(value: JsonValue | undefined): string {
  return value == null ? "{}" : JSON.stringify(value, null, 2);
}

function stringValue(value: JsonValue | undefined): string {
  return typeof value === "string" ? value : "";
}

/**
 * The `rhai` node's inline fields: the embedded CodeMirror [`RhaiEditor`] for `script`
 * (or the `scriptFile` path field pointing at a `.rhai` file), plus the instance's
 * declared `inputs` (comma-separated names → string array) and `outputs` (JSON object
 * `{ name: { family, axis } }`). Exactly one of `script` / `scriptFile` is kept: using
 * one removes the other key, mirroring the core's rule. The ports themselves are
 * resolved from these params by [`analysisPorts`](../../lib/analysisGraph/ports.ts).
 */
export default function RhaiNodeFields(props: {
  nodeId: string;
  params: Record<string, JsonValue>;
}) {
  const script = () => stringValue(props.params.script);
  const scriptFile = () => stringValue(props.params.scriptFile);

  function setScript(value: string) {
    removeAnalysisParam(props.nodeId, "scriptFile");
    updateAnalysisParam(props.nodeId, "script", value);
  }

  function setScriptFile(value: string) {
    const path = value.trim();
    if (path === "") {
      removeAnalysisParam(props.nodeId, "scriptFile");
      return;
    }
    removeAnalysisParam(props.nodeId, "script");
    updateAnalysisParam(props.nodeId, "scriptFile", path);
  }

  function setInputs(text: string) {
    const names = text
      .split(",")
      .map((name) => name.trim())
      .filter((name) => name !== "");
    updateAnalysisParam(props.nodeId, "inputs", names);
  }

  function setOutputs(text: string) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (parsed != null && typeof parsed === "object" && !Array.isArray(parsed)) {
        updateAnalysisParam(props.nodeId, "outputs", parsed as JsonValue);
      }
    } catch {
      // An invalid draft keeps the last valid output declaration in the store.
    }
  }

  return (
    <div class="analysis-rhai">
      <div class="analysis-rhai-field">
        <span class="graph-param-label">Script</span>
        <div class="analysis-rhai-editor">
          <RhaiEditor value={script()} onChange={setScript} ports={rhaiInputs(props.params)} />
        </div>
      </div>
      <label class="graph-param analysis-param">
        <span class="graph-param-label">Script file</span>
        <input
          type="text"
          class="graph-param-input nodrag nopan"
          data-testid="analysis.rhai.scriptFile"
          placeholder="/path/to/script.rhai"
          value={scriptFile()}
          onChange={(event) => setScriptFile(event.currentTarget.value)}
        />
      </label>
      <label class="graph-param analysis-param">
        <span class="graph-param-label">Inputs</span>
        <input
          type="text"
          class="graph-param-input nodrag nopan"
          placeholder="a, b"
          value={inputsText(props.params.inputs)}
          onChange={(event) => setInputs(event.currentTarget.value)}
        />
      </label>
      <label class="graph-param analysis-param">
        <span class="graph-param-label">Outputs</span>
        <textarea
          class="graph-param-input nodrag nopan analysis-rhai-outputs"
          rows={4}
          value={outputsText(props.params.outputs)}
          onChange={(event) => setOutputs(event.currentTarget.value)}
        />
      </label>
    </div>
  );
}

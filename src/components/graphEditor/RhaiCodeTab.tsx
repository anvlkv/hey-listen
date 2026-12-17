import { Show } from "solid-js";
import { rhaiInputs } from "../../lib/analysisGraph";
import { RHAI_DEFAULT_SNIPPET } from "../../lib/analysisGraph/snippets";
import { invoke } from "../../lib/ipc";
import {
  ANALYSIS_GRAPH,
  removeAnalysisParam,
  updateAnalysisParam,
} from "../../state/analysisGraph";
import { rhaiConsoleFor, visualizerError } from "../../state/analysisViz";
import AnalysisRunButton from "./AnalysisRunButton";
import RhaiEditor from "./RhaiEditor";

const RHAI_DOCS_URL = "https://rhai.rs/book/";

/**
 * The Rhai code-editor tab (M48.K): a `rhai` node's script edited in a full Workbench
 * tab (`rhai:<node-id>`), with the node's `print` / `debug` console below it. The node
 * card itself stays compact (ports + icon actions). A file-backed node (`scriptFile`)
 * shows its file instead of an editor the app does not own; detaching switches back to
 * an inline script.
 */
export default function RhaiCodeTab(props: { nodeId: string }) {
  const node = () => ANALYSIS_GRAPH.nodes.find((current) => current.id === props.nodeId);
  const params = () => node()?.data.params ?? {};
  const script = () => {
    const value = params().script;
    return typeof value === "string" ? value : "";
  };
  const scriptFile = () => {
    const value = params().scriptFile;
    return typeof value === "string" ? value : "";
  };
  const consoleLines = () => rhaiConsoleFor(props.nodeId);

  function setScript(value: string) {
    removeAnalysisParam(props.nodeId, "scriptFile");
    updateAnalysisParam(props.nodeId, "script", value);
  }

  function useInline() {
    removeAnalysisParam(props.nodeId, "scriptFile");
    updateAnalysisParam(props.nodeId, "script", RHAI_DEFAULT_SNIPPET.script);
  }

  function openDocs() {
    void invoke("open_external_url", { url: RHAI_DOCS_URL }).catch((err) =>
      console.error("could not open the Rhai docs", err),
    );
  }

  return (
    <div class="rhai-code-tab">
      <div class="graph-toolbar">
        <span class="graph-toolbar-title" data-testid="rhai.title">
          Rhai · {props.nodeId}
        </span>
        <Show when={scriptFile()}>
          <span class="graph-toolbar-hint" data-testid="rhai.scriptFileHint">
            Script file: {scriptFile()}
          </span>
        </Show>
        <Show when={visualizerError()}>
          {(message) => (
            <span class="graph-error" data-testid="rhai.run.error" title={message()}>
              {message()}
            </span>
          )}
        </Show>
        <AnalysisRunButton testId="rhai.run" />
        <button type="button" class="rhai-docs-link" data-testid="rhai.docs" onClick={openDocs}>
          Rhai docs
        </button>
      </div>
      <div class="rhai-code-body">
        <Show
          when={scriptFile()}
          fallback={
            <div class="rhai-code-editor">
              <RhaiEditor value={script()} onChange={setScript} ports={rhaiInputs(params())} />
            </div>
          }
        >
          <div class="rhai-file-placeholder" data-testid="rhai.filePlaceholder">
            <p class="rhai-file-note">
              This node runs <code>{scriptFile()}</code>.
            </p>
            <button
              type="button"
              class="analysis-rhai-add"
              data-testid="rhai.detachFile"
              onClick={useInline}
            >
              Edit inline instead
            </button>
          </div>
        </Show>
        <div class="rhai-console" data-testid="rhai.console">
          <div class="rhai-console-title">Console</div>
          <pre class="rhai-console-output">
            {consoleLines().length > 0 ? consoleLines().join("\n") : "—"}
          </pre>
        </div>
      </div>
    </div>
  );
}

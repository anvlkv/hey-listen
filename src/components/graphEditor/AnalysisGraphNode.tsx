import { For, Show } from "solid-js";
import { Handle, Position, type NodeProps } from "@dschz/solid-flow";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import type { AnalysisGraphNodeData } from "../../state/analysisHandle";
import {
  analysisNodeKind,
  analysisParamChoices,
  analysisPortLabel,
  analysisPorts,
  visualizerKindOf,
} from "../../lib/analysisGraph";
import { useNsT } from "../../lib/i18nT";
import { isAnalyzerId } from "../../state/analyzer";
import { analyzerTitle } from "../../state/analyzer/catalog";
import { updateAnalysisParam } from "../../state/analysisGraph";
import { visualizerLabel } from "../../state/analysisResults";
import { rhaiConsoleFor } from "../../state/analysisViz";
import { openVisualizerTab, refreshVisualizerTitle } from "../../state/workbench";
import AnalysisParamField from "./AnalysisParamField";
import NodeTitleRename from "./NodeTitleRename";
import RhaiNodeFields from "./RhaiNodeFields";

/** Vertical position of handle `index` of `count`, spread down the node side. */
function handleTop(index: number, count: number): string {
  return `${((index + 1) / (count + 1)) * 100}%`;
}

/** The collapsed parameter list of an analyzer/visualizer node (keyed params). */
function AnalysisNodeParams(props: {
  nodeId: string;
  kind: string;
  params: Record<string, JsonValue>;
}) {
  // A sink node's display name is its title, renamed inline by double-click
  // (matching the audio graph's subsystem rename); the `label` param is not a param row.
  const params = () =>
    (analysisNodeKind(props.kind)?.params ?? []).filter((p) => p.key !== "label");
  return (
    <Show when={params().length > 0}>
      <details class="analysis-params">
        <summary class="analysis-params-summary">Parameters</summary>
        <div class="analysis-params-body">
          <For each={params()}>
            {(param) => (
              <AnalysisParamField
                def={param}
                choices={analysisParamChoices(props.kind, param)}
                value={props.params[param.key] ?? param.default}
                onInput={(value) => updateAnalysisParam(props.nodeId, param.key, value)}
              />
            )}
          </For>
        </div>
      </details>
    </Show>
  );
}

/**
 * One analysis-graph node: its title, typed connection handles (analyzer outputs, a
 * visualizer's single input, or a Rust-free Rhai node's instance-declared ports) and its
 * keyed params. A visualizer sink's title renames inline on double-click; a `rhai` node
 * edits its script with the embedded [`RhaiEditor`].
 */
export default function AnalysisGraphNode(props: NodeProps<AnalysisGraphNodeData, "analysis">) {
  const t = useNsT("graphs");
  const def = () => analysisNodeKind(props.data.kind);
  const ports = () => analysisPorts(props.data);
  const renameable = () => visualizerKindOf(props.data.kind) !== null;
  const title = () => {
    const kind = props.data.kind;
    if (isAnalyzerId(kind)) return analyzerTitle(kind);
    if (renameable()) return visualizerLabel(props.id);
    return def()?.label ?? kind;
  };

  // A sink node's display name is its title, renamed inline by double-click (matching
  // the audio graph's subsystem rename), stored in the sink's `label` param.
  function rename(name: string) {
    updateAnalysisParam(props.id, "label", name === "" ? null : name);
    refreshVisualizerTitle(props.id, visualizerLabel(props.id));
  }

  return (
    <div
      class="graph-node analysis-node"
      classList={{
        "graph-node-selected": props.selected,
        "analysis-node-rhai": props.data.kind === "rhai",
      }}
      data-testid="analysis.node"
      data-kind={props.data.kind}
      data-node-id={props.id}
    >
      <For each={ports().inputs}>
        {(port, index) => (
          <>
            <Handle
              type="target"
              position={Position.Left}
              id={String(index())}
              style={{ top: handleTop(index(), ports().inputs.length) }}
            />
            <span
              class="graph-port graph-port-in"
              style={{ top: handleTop(index(), ports().inputs.length) }}
            >
              {analysisPortLabel(
                port,
                "in",
                props.data.kind === "rhai" || props.data.kind === "export",
              )}
            </span>
          </>
        )}
      </For>

      <NodeTitleRename
        title={title()}
        renameable={renameable()}
        hint={def()?.hint}
        renameHint={t("subsystem.renameHint")}
        inputTestId="analysis.node.name"
        onCommit={rename}
      />

      <Show when={visualizerKindOf(props.data.kind) !== null}>
        <button
          type="button"
          class="analysis-node-open nodrag nopan"
          data-testid="analysis.node.openChart"
          onClick={() => openVisualizerTab(props.id, visualizerLabel(props.id))}
        >
          Open chart
        </button>
      </Show>

      <Show
        when={props.data.kind === "rhai"}
        fallback={
          <AnalysisNodeParams nodeId={props.id} kind={props.data.kind} params={props.data.params} />
        }
      >
        <RhaiNodeFields nodeId={props.id} params={props.data.params} />
        <Show when={rhaiConsoleFor(props.id).length > 0}>
          <div class="analysis-node-console" data-testid="analysis.node.console">
            {rhaiConsoleFor(props.id).slice(-1)[0]}
          </div>
        </Show>
      </Show>

      <For each={ports().outputs}>
        {(port, index) => (
          <>
            <Handle
              type="source"
              position={Position.Right}
              id={String(index())}
              style={{ top: handleTop(index(), ports().outputs.length) }}
            />
            <span
              class="graph-port graph-port-out"
              style={{ top: handleTop(index(), ports().outputs.length) }}
            >
              {analysisPortLabel(port, "out", props.data.kind === "export")}
            </span>
          </>
        )}
      </For>
    </div>
  );
}

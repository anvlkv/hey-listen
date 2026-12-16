import { For, Show } from "solid-js";
import { Handle, Position, type NodeProps } from "@dschz/solid-flow";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import type { AnalysisGraphNodeData } from "../../state/analysisHandle";
import {
  analysisNodeKind,
  analysisParamChoices,
  analysisPortLabel,
  analysisPorts,
} from "../../lib/analysisGraph";
import { isAnalyzerId } from "../../state/analyzer";
import { analyzerTitle } from "../../state/analyzer/catalog";
import { updateAnalysisParam } from "../../state/analysisGraph";
import AnalysisParamField from "./AnalysisParamField";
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
  const params = () => analysisNodeKind(props.kind)?.params ?? [];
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
 * keyed params. A `rhai` node edits its script with the embedded [`RhaiEditor`].
 */
export default function AnalysisGraphNode(props: NodeProps<AnalysisGraphNodeData, "analysis">) {
  const def = () => analysisNodeKind(props.data.kind);
  const ports = () => analysisPorts(props.data);
  const title = () => {
    const kind = props.data.kind;
    return isAnalyzerId(kind) ? analyzerTitle(kind) : (def()?.label ?? kind);
  };

  return (
    <div
      class="graph-node analysis-node"
      classList={{ "graph-node-selected": props.selected }}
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
              {analysisPortLabel(port, "in")}
            </span>
          </>
        )}
      </For>

      <div class="graph-node-title" title={def()?.hint}>
        {title()}
      </div>

      <Show
        when={props.data.kind === "rhai"}
        fallback={
          <AnalysisNodeParams nodeId={props.id} kind={props.data.kind} params={props.data.params} />
        }
      >
        <RhaiNodeFields nodeId={props.id} params={props.data.params} />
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
              {analysisPortLabel(port, "out")}
            </span>
          </>
        )}
      </For>
    </div>
  );
}

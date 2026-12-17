import { Show } from "solid-js";
import { analysisNodeKind } from "../../lib/analysisGraph";
import { parseVisualizerPanelId } from "../../lib/analysisGraph/visualizerTab";
import { ANALYSIS_GRAPH } from "../../state/analysisGraph";
import { visualizerLabel } from "../../state/analysisResults";
import { visualizerFor } from "../../state/analysisViz";
import VisualizerBody from "./VisualizerBody";

/**
 * A visualizer sink's result tab (M48.E-d2b). The panel id is
 * `visualizer:<sink-node-id>`; the sink node's id keys the result in
 * `state/analysisViz.ts`, the same key the `run_analysis_graph` envelope's
 * `visualizers` map uses.
 */
export default function VisualizerTab(props: { panelId: string }) {
  const nodeId = () => parseVisualizerPanelId(props.panelId) ?? props.panelId;
  const nodeKind = () => ANALYSIS_GRAPH.nodes.find((node) => node.id === nodeId())?.data.kind ?? "";
  const title = () => {
    const node = ANALYSIS_GRAPH.nodes.find((current) => current.id === nodeId());
    const label = node
      ? visualizerLabel(nodeId())
      : (analysisNodeKind(nodeKind())?.label ?? "Visualizer");
    return `${label} · ${nodeId()}`;
  };

  return (
    <div class="analyzer" data-testid={`visualizer.${nodeId()}`}>
      <div class="analyzer-toolbar">
        <span class="analyzer-title">{title()}</span>
        <span class="analyzer-status">{nodeId()}</span>
      </div>
      <div class="analyzer-body">
        <Show
          when={visualizerFor(nodeId())}
          fallback={
            <div class="analyzer-empty" data-testid="visualizer.empty">
              Run the analysis graph to render this visualizer.
            </div>
          }
        >
          {(result) => <VisualizerBody value={result().value} kind={result().kind} />}
        </Show>
      </div>
    </div>
  );
}

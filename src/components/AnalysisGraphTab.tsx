import { Show } from "solid-js";
import GraphEditor from "./GraphEditor";
import Button from "./Button";
import Icon from "./Icon";
import Tooltip from "./Tooltip";
import { useNsT } from "../lib/i18nT";
import { ANALYSIS_GRAPH, resetAnalysisGraph } from "../state/analysisGraph";
import { runAnalysisGraphAndShow, visualizerError, visualizerLoading } from "../state/analysisViz";
import { graphWarning } from "../state/graph";

/**
 * Analysis-graph tab (M48.E): compose analyzers, Rhai code and visualizer sinks in
 * `solid-flow`. Wraps `<GraphEditor graph="analysis">`, which dispatches to the keyed
 * analysis store/editor; the toolbar clears the graph (no subsystem tabs to tidy).
 */
export default function AnalysisGraphTab() {
  const t = useNsT("graphs");
  const nodes = () => ANALYSIS_GRAPH.nodes.length;
  const links = () => ANALYSIS_GRAPH.edges.length;

  return (
    <GraphEditor graph="analysis">
      <span class="graph-toolbar-title">{t("analysis.title")}</span>
      <span class="graph-toolbar-hint" data-testid="analysis.hint">
        {t("subsystem.nodeCount", { count: nodes() })} ·{" "}
        {t("subsystem.linkCount", { count: links() })}
      </span>
      <Show when={graphWarning()}>
        {(message) => (
          <span class="graph-warn" data-testid="analysis.connection.warning" title={message()}>
            {message()}
          </span>
        )}
      </Show>
      <Show when={visualizerError()}>
        {(message) => (
          <span class="graph-error" data-testid="analysis.run.error" title={message()}>
            {message()}
          </span>
        )}
      </Show>
      <Tooltip label={t("analysis.runHint")}>
        <Button
          class="graph-btn"
          data-testid="analysis.run"
          disabled={visualizerLoading()}
          onClick={() => void runAnalysisGraphAndShow()}
        >
          {visualizerLoading() ? t("analysis.running") : t("analysis.run")}
        </Button>
      </Tooltip>
      <Tooltip label={t("chrome.clearHint")}>
        <Button
          class="graph-btn icon-btn"
          data-testid="analysis.clear"
          aria-label={t("chrome.clear")}
          onClick={resetAnalysisGraph}
        >
          <Icon name="trash" />
        </Button>
      </Tooltip>
    </GraphEditor>
  );
}

import { Show } from "solid-js";
import GraphEditor from "./GraphEditor";
import SelectField from "./SelectField";
import Tooltip from "./Tooltip";
import { useNsT } from "../lib/i18nT";
import {
  ClearGraphButton,
  GraphError,
  GraphFileButtons,
  GraphNotices,
} from "./graphEditor/GraphTabChrome";
import { channel, channelOptions, setChannel } from "../state/analysis";
import {
  FILTER_GRAPH,
  filterActive,
  filterApplying,
  filterError,
  filterOutputs,
} from "../state/graph";

/**
 * Filter graph tab: builds the fundsp net applied to the signal **before** preview
 * playback and analysis. Wire `Input → …filters… → Output`; the graph is pushed to
 * the Rust core (debounced) whenever it changes, and bypassed by the Toolbar toggle.
 */
export default function FilterGraphTab() {
  const t = useNsT("graphs");
  const nodes = () => FILTER_GRAPH.nodes.length;
  const links = () => FILTER_GRAPH.edges.length;
  const outputs = () => filterOutputs();
  const channelPicks = () => channelOptions(outputs(), outputs());

  return (
    <GraphEditor graph="filter">
      <span class="graph-toolbar-title">{t("filter.title")}</span>
      <span class="graph-toolbar-hint" data-testid="graph.hint">
        {t("subsystem.nodeCount", { count: nodes() })} ·{" "}
        {t("subsystem.linkCount", { count: links() })} ·{" "}
        {filterActive() ? t("filter.applied") : t("filter.bypassed")}
      </span>
      <GraphNotices graph="filter" silent={t("chrome.silentFilter")} />
      <Show when={outputs() > 1}>
        <Tooltip label={t("filter.multiOutputHint")}>
          <label class="graph-field" data-testid="graph.channel">
            <span>{t("filter.output")}</span>
            <SelectField
              class="graph-channel-select"
              ariaLabel={t("filter.outputAria")}
              options={channelPicks()}
              value={channel()}
              onChange={(pick) => setChannel(pick)}
            />
          </label>
        </Tooltip>
      </Show>
      <Show when={filterApplying()}>
        <span class="graph-status">{t("filter.applying")}</span>
      </Show>
      <GraphError message={filterError} />
      <GraphFileButtons graph="filter" />
      <ClearGraphButton graph="filter" />
    </GraphEditor>
  );
}

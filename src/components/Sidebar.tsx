import { createMemo, For, Match, Show, Switch, type JSX } from "solid-js";
import { useTranslation } from "solid-i18next";
import { useAnalyzerT } from "../lib/analyzerText";
import Icon from "./Icon";
import MarkdownHint from "./MarkdownHint";
import ScrollArea from "./ScrollArea";
import Tooltip from "./Tooltip";
import AudioExportPanel from "./export/AudioExportPanel";
import SourcePanel from "./SourcePanel";
import ChatPanel from "./agent/ChatPanel";
import SessionsPanel from "./agent/SessionsPanel";
import { GRAPH_ICONS, VIEW_ICONS, type IconName } from "../lib/icons";
import { markdownSummary } from "../lib/markdown";
import {
  openTool,
  openSystem,
  openVisualizerTab,
  openTools,
  toolById,
  type ToolDef,
} from "../state/workbench";
import { subsystems } from "../state/subsystems";
import { analysisResults } from "../state/analysisResults";
import { isSeedAnalysisGraph } from "../state/analysisGraph";
import { visualizerFor } from "../state/analysisViz";
import { ANALYZER_SECTIONS, analyzersInSection, type AnalyzerDef } from "../state/analyzer";
import { analyzerDescription, analyzerTitle, sectionLabel } from "../state/analyzer/catalog";
import { activeTab, isAnalyzerTab, isGraphTab, isSourcesTab } from "../state/activityBar";
import { analyzerQuery, setAnalyzerQuery } from "../state/sidebarSearch";

/**
 * Sidebar (fixed region): the content of the activity bar's **active tab**.
 *
 * - an analyzer section — its cards, filtered by the **search box**;
 * - the **Graphs** tab — the two graph editors plus any open subsystems;
 * - the **Sources** rail — the source picker and capture controls ([`SourcePanel`]);
 * - the **Export** rail — the audio export controls ([`AudioExportPanel`]).
 *
 * The search box is shown only for analyzer sections, the only content it filters. Each
 * analyzer row carries the tool's **chart-type** icon in its bottom-right corner
 * (`lib/icons.ts` → `VIEW_ICONS`); the graph rows carry their editor icons
 * (`GRAPH_ICONS`). Hover copy is a [`Tooltip`](./Tooltip.tsx): analyzers show a
 * **formatted**, compact markdown hint ([`MarkdownHint`](./MarkdownHint.tsx)) trimmed
 * from their About copy, the graphs their plain description.
 */

/** A sidebar entry: the workbench tool, its icon, and the hover hint. */
type SidebarTool = ToolDef & { hint: JSX.Element; icon: IconName };

/** How much copy a row's hover hint keeps, in plain characters. */
const HINT_CHARS = 280;

/** The graph editors as Sidebar cards (the activity bar's `graph` tab). */
const graphTools = (): SidebarTool[] =>
  (["filter", "synth", "analysis"] as const).map((id) => {
    const tool = toolById(id);
    return { ...tool, hint: tool.description, icon: GRAPH_ICONS[id] };
  });

/** A readable parent for a subsystem row (`filter`, `synth`, or the parent's kind). */
function parentLabel(t: (key: string) => string, parent: string): string {
  if (parent === "filter") return t("sidebar.parentFilter");
  if (parent === "synth") return t("sidebar.parentSynth");
  const node = parent.slice(parent.lastIndexOf("/") + 1);
  return node || t("sidebar.parentOther");
}

export default function Sidebar(props: { style?: JSX.CSSProperties }) {
  // `t` is the shell catalogue (sidebar chrome); `ta` the analyzer catalogue (about copy).
  const [t] = useTranslation();
  const ta = useAnalyzerT();

  // Analyzers carry markdown `about` copy (what it shows, when to use it). The hint keeps
  // its first paragraphs, formatted; the full copy lives in the tab's About popover.
  const toTool = (def: AnalyzerDef): SidebarTool => ({
    id: def.id,
    title: analyzerTitle(def.id),
    description: analyzerDescription(def.id),
    hint: (
      <MarkdownHint
        source={markdownSummary(ta(`about.${def.id}`, { defaultValue: def.about }), HINT_CHARS)}
      />
    ),
    icon: VIEW_ICONS[def.view.kind],
  });

  /** The search matches the localised title and description as well as the keywords. */
  const matches = (def: AnalyzerDef) => {
    const needle = analyzerQuery().trim().toLowerCase();
    if (!needle) return true;
    const haystack = [analyzerTitle(def.id), analyzerDescription(def.id), ...def.keywords]
      .join(" ")
      .toLowerCase();
    return needle.split(/\s+/).every((term) => haystack.includes(term));
  };

  const section = () => {
    const active = activeTab();
    return isAnalyzerTab(active) ? ANALYZER_SECTIONS.find((item) => item.id === active) : undefined;
  };

  /** The active analyzer section's cards (empty on every other tab). */
  const sectionTools = createMemo(() => {
    const active = activeTab();
    if (!isAnalyzerTab(active)) return [];
    return analyzersInSection(active).filter(matches).map(toTool);
  });

  /**
   * The analysis Results entries: hidden while the graph is still the untouched default
   * example and no run has rendered one of its sinks yet; a run of the example shows its
   * result, and any edit to the graph shows every chart sink.
   */
  const visibleResults = createMemo(() => {
    const list = analysisResults();
    if (!isSeedAnalysisGraph() || list.some((result) => visualizerFor(result.nodeId) !== null)) {
      return list;
    }
    return [];
  });

  const Tools = (props: { tools: SidebarTool[] }) => (
    <div class="sidebar-tools">
      <For each={props.tools}>
        {(tool) => (
          <Tooltip label={tool.hint} placement="right" contentClass="tooltip-content-wide">
            <button
              type="button"
              class="sidebar-tool"
              data-testid={`sidebar.tool.${tool.id}`}
              classList={{ "sidebar-tool-open": openTools().includes(tool.id) }}
              onClick={() => openTool(tool.id)}
            >
              <span class="sidebar-tool-name">{tool.title}</span>
              <span class="sidebar-tool-desc">{tool.description}</span>
              <Icon name={tool.icon} class="sidebar-tool-icon" />
            </button>
          </Tooltip>
        )}
      </For>
    </div>
  );

  return (
    <aside class="app-sidebar" data-testid="region.sidebar" style={props.style}>
      <Switch>
        <Match when={isSourcesTab(activeTab())}>
          <SourcePanel />
        </Match>
        <Match when={activeTab() === "export"}>
          <AudioExportPanel />
        </Match>
        <Match when={activeTab() === "chat"}>
          <ChatPanel />
        </Match>
        <Match when={activeTab() === "sessions"}>
          <SessionsPanel />
        </Match>
        <Match when={isGraphTab(activeTab()) || isAnalyzerTab(activeTab())}>
          <Show when={isAnalyzerTab(activeTab())}>
            <div class="sidebar-search-wrap">
              <Icon name="magnifying-glass" class="sidebar-search-icon" />
              <input
                class="sidebar-search"
                data-testid="sidebar.search"
                type="search"
                placeholder={t("sidebar.searchPlaceholder")}
                aria-label={t("sidebar.searchLabel")}
                value={analyzerQuery()}
                onInput={(event) => setAnalyzerQuery(event.currentTarget.value)}
              />
            </div>
          </Show>

          <ScrollArea class="sidebar-scroll" resetKey={analyzerQuery()}>
            <div class="sidebar-section-title">
              {isGraphTab(activeTab()) ? t("sidebar.graphs") : t("sidebar.analyzers")}
            </div>
            <Show
              when={isGraphTab(activeTab())}
              fallback={
                <Show
                  when={sectionTools().length > 0}
                  fallback={
                    <div class="sidebar-empty" data-testid="sidebar.empty">
                      {t("sidebar.noMatches", { query: analyzerQuery() })}
                    </div>
                  }
                >
                  <div class="sidebar-subtitle">{section() ? sectionLabel(section()!.id) : ""}</div>
                  <Tools tools={sectionTools()} />
                </Show>
              }
            >
              <Tools tools={graphTools()} />
              <Show when={subsystems().length > 0}>
                <div class="sidebar-subtitle">{t("sidebar.subsystems")}</div>
                <div class="sidebar-tools">
                  <For each={subsystems()}>
                    {(system) => (
                      <button
                        type="button"
                        class="sidebar-tool"
                        data-testid="sidebar.subsystem"
                        data-scope={system.scope}
                        onClick={() => openSystem(system.scope)}
                      >
                        <span class="sidebar-tool-name">{system.label}</span>
                        <span class="sidebar-tool-desc">
                          {t("sidebar.nestedIn", { parent: parentLabel(t, system.parent) })}
                        </span>
                        <Icon name={GRAPH_ICONS.filter} class="sidebar-tool-icon" />
                      </button>
                    )}
                  </For>
                </div>
              </Show>
              <Show when={visibleResults().length > 0}>
                <div class="sidebar-subtitle">Results</div>
                <div class="sidebar-tools">
                  <For each={visibleResults()}>
                    {(result) => (
                      <button
                        type="button"
                        class="sidebar-tool"
                        data-testid="sidebar.analysisResult"
                        data-node-id={result.nodeId}
                        onClick={() => openVisualizerTab(result.nodeId, result.label)}
                      >
                        <span class="sidebar-tool-name">{result.label}</span>
                        <span class="sidebar-tool-desc">{result.kind}</span>
                      </button>
                    )}
                  </For>
                </div>
              </Show>
            </Show>
          </ScrollArea>
        </Match>
      </Switch>
    </aside>
  );
}

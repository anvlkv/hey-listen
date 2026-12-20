import { For, Show } from "solid-js";
import { useTranslation } from "solid-i18next";
import Icon from "./Icon";
import Tooltip from "./Tooltip";
import { SECTION_ICONS } from "../lib/icons";
import { ANALYZER_SECTIONS } from "../state/analyzer";
import {
  activeTab,
  isAnalyzerTab,
  selectTab,
  sidebarOpen,
  type ActivityTab,
} from "../state/activityBar";
import { sectionMatchCounts } from "../state/sidebarSearch";
import { surfaceMode } from "../state/mcpSettings";

/**
 * Activity bar (fixed region, VSCode-style, on the far left): one tab per analyzer
 * section plus the **Graphs** tab, and a bottom-pinned group holding the two source
 * rails — **Sources** and **Export**. Selecting a tab makes the Sidebar show that
 * tab's content; selecting the tab already showing it **collapses** the rail, handing
 * its width to the Workbench. A small dot marks a section that holds **search matches**
 * while the rail shows another one (the search box lives only in the rail, and only for
 * analyzer sections).
 */
export default function ActivityBar() {
  const [t] = useTranslation();
  /**
   * The number of matches the user cannot see: a section holding hits for the current
   * query that the rail is not showing (another tab is selected, or it is collapsed).
   * The utility tabs hold no analyzers, so they never carry the dot.
   */
  const hiddenMatches = (tab: ActivityTab): number => {
    if (!isAnalyzerTab(tab)) return 0;
    const count = sectionMatchCounts()[tab] ?? 0;
    return sidebarOpen() && activeTab() === tab ? 0 : count;
  };

  const isActive = (tab: ActivityTab) => sidebarOpen() && activeTab() === tab;

  return (
    <nav
      class="app-activitybar"
      data-testid="region.activitybar"
      aria-label={t("activity.toolCategories")}
    >
      <div class="activitybar-group">
        <For each={ANALYZER_SECTIONS}>
          {(section) => {
            const title = () => t(`section.${section.id}`);
            return (
              <Tooltip label={title()} placement="right">
                <button
                  type="button"
                  class="activitybar-item"
                  data-testid={`activity.tab.${section.id}`}
                  classList={{ "activitybar-item-active": isActive(section.id) }}
                  aria-label={
                    hiddenMatches(section.id) > 0
                      ? `${title()} — ${t("activity.matches", { count: hiddenMatches(section.id) })}`
                      : title()
                  }
                  aria-pressed={isActive(section.id)}
                  onClick={() => selectTab(section.id)}
                >
                  <Icon name={SECTION_ICONS[section.id]} />
                  <Show when={hiddenMatches(section.id) > 0}>
                    <span
                      class="activitybar-match"
                      data-testid={`activity.matches.${section.id}`}
                      aria-hidden="true"
                    />
                  </Show>
                </button>
              </Tooltip>
            );
          }}
        </For>

        <Tooltip label={t("activity.graphs")} placement="right">
          <button
            type="button"
            class="activitybar-item"
            data-testid="activity.tab.graph"
            classList={{ "activitybar-item-active": isActive("graph") }}
            aria-label={t("activity.graphs")}
            aria-pressed={isActive("graph")}
            onClick={() => selectTab("graph")}
          >
            <Icon name="diagram-project" />
          </button>
        </Tooltip>
      </div>

      <Show when={surfaceMode() === "agent"}>
        <div class="activitybar-group activitybar-agent">
          <Tooltip label={t("activity.chat")} placement="right">
            <button
              type="button"
              class="activitybar-item"
              data-testid="activity.tab.chat"
              classList={{ "activitybar-item-active": isActive("chat") }}
              aria-label={t("activity.chat")}
              aria-pressed={isActive("chat")}
              onClick={() => selectTab("chat")}
            >
              <Icon name="comments" />
            </button>
          </Tooltip>
          <Tooltip label={t("activity.sessions")} placement="right">
            <button
              type="button"
              class="activitybar-item"
              data-testid="activity.tab.sessions"
              classList={{ "activitybar-item-active": isActive("sessions") }}
              aria-label={t("activity.sessions")}
              aria-pressed={isActive("sessions")}
              onClick={() => selectTab("sessions")}
            >
              <Icon name="clock-rotate-left" />
            </button>
          </Tooltip>
        </div>
      </Show>

      {/* Pinned to the bottom: Sources above Export (Export is closest to the edge). */}
      <div class="activitybar-group activitybar-group-bottom">
        <Tooltip label={t("activity.sources")} placement="right">
          <button
            type="button"
            class="activitybar-item"
            data-testid="activity.tab.sources"
            classList={{ "activitybar-item-active": isActive("sources") }}
            aria-label={t("activity.sources")}
            aria-pressed={isActive("sources")}
            onClick={() => selectTab("sources")}
          >
            <Icon name="file-import" />
          </button>
        </Tooltip>
        <Tooltip label={t("activity.export")} placement="right">
          <button
            type="button"
            class="activitybar-item"
            data-testid="activity.tab.export"
            classList={{ "activitybar-item-active": isActive("export") }}
            aria-label={t("activity.export")}
            aria-pressed={isActive("export")}
            onClick={() => selectTab("export")}
          >
            <Icon name="file-export" />
          </button>
        </Tooltip>
      </div>
    </nav>
  );
}

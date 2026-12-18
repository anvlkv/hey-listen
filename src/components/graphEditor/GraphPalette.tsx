import { createSignal, For, Show, type JSX } from "solid-js";
import { Panel } from "@dschz/solid-flow";
import { useNsT } from "../../lib/i18nT";
import Icon from "../Icon";
import ScrollArea from "../ScrollArea";
import Tooltip from "../Tooltip";
import { createPaletteDrag } from "./paletteDrag";

/** One palette group for display (the localized title is supplied by the caller). */
export interface PaletteGroup<D> {
  category: string;
  title: string;
  kinds: D[];
}

/** One tab of a tabbed palette (e.g. Analyzers | Code | Results). */
export interface PaletteTab<D> {
  id: string;
  title: string;
  groups: PaletteGroup<D>[];
}

/** Props for [`GraphPalette`]; the caller supplies the definitions and store actions. */
export interface GraphPaletteProps<D> {
  groups?: () => PaletteGroup<D>[];
  /** Optional tab strip: when present the active tab's groups show and `groups` is ignored. */
  tabs?: () => PaletteTab<D>[];
  labelOf: (def: D) => string;
  hintOf: (def: D) => string;
  kindOf: (def: D) => string;
  canAdd: (def: D) => boolean;
  onAdd: (def: D) => void;
  onDrop: (def: D, clientX: number, clientY: number) => void;
  onDragMove: (def: D, clientX: number, clientY: number) => void;
  onDraggingChange: (kind: string | null) => void;
  /** Button test id (default: the audio editor's `graph.palette.btn`). */
  testId?: string;
  /** Override the palette's max height (e.g. to clear a bottom overlay). */
  maxHeight?: string;
  /** Test-id prefix for the tab buttons (default: `graph.palette.tab`). */
  tabTestId?: string;
  /** The palette's toggle label (default: the generic "Nodes"). */
  title?: string;
  /** Render the palette body without the solid-flow `Panel` wrapper (caller lays it out). */
  bare?: boolean;
}

/**
 * The node palette for a graph editor: a collapsible, searchable list of the kinds
 * available for the caller, added by click or dragged onto the canvas. Generic over the
 * editor's node definition type so the audio and analysis editors share one palette and
 * its pointer-drag behaviour. When `bare`, the body is returned without the `Panel`
 * wrapper so a caller can lay several palettes out side by side.
 */
export default function GraphPalette<D>(props: GraphPaletteProps<D>): JSX.Element {
  const t = useNsT("graphs");
  const [query, setQuery] = createSignal("");
  const [collapsed, setCollapsed] = createSignal(false);
  const [tab, setTab] = createSignal("");
  const drag = createPaletteDrag<D>({
    // Read the latest handlers when the drag actually fires; the palette lives for the
    // whole editor session, so the callbacks must not capture a stale prop.
    onDragMove: (def, clientX, clientY) => props.onDragMove(def, clientX, clientY),
    onDrop: (def, clientX, clientY) => props.onDrop(def, clientX, clientY),
    onDraggingChange: (kind) => props.onDraggingChange(kind),
    kindOf: (def) => props.kindOf(def),
  });

  /** The tab list (empty when the palette is not tabbed). */
  const tabs = () => props.tabs?.() ?? [];
  /** The active tab id (falls back to the first tab). */
  const activeTab = () => {
    const list = tabs();
    return list.find((item) => item.id === tab()) ?? list[0];
  };
  /** The groups of the active tab, or `groups` for an untabbed palette. */
  const sourceGroups = () => {
    const active = activeTab();
    return active ? active.groups : (props.groups?.() ?? []);
  };

  /** The palette, filtered by the search box (matches label or kind name). */
  const groups = () => {
    const needle = query().trim().toLowerCase();
    return sourceGroups()
      .map((group) => ({
        ...group,
        kinds: needle
          ? group.kinds.filter(
              (def) =>
                props.labelOf(def).toLowerCase().includes(needle) ||
                props.kindOf(def).toLowerCase().includes(needle),
            )
          : group.kinds,
      }))
      .filter((group) => group.kinds.length > 0);
  };

  const panelStyle = () => ({
    "max-height": props.maxHeight ?? "calc(100% - 16px)",
    overflow: "hidden",
  });

  const body = () => (
    <>
      <div class="graph-palette-head">
        <Tooltip
          label={collapsed() ? t("palette.expand") : t("palette.collapse")}
          class="tooltip-grow"
        >
          <button
            type="button"
            class="graph-palette-toggle icon-btn"
            aria-expanded={!collapsed()}
            aria-label={collapsed() ? t("palette.expandAria") : t("palette.collapseAria")}
            onClick={() => setCollapsed(!collapsed())}
          >
            <Icon name={collapsed() ? "angle-right" : "angle-down"} />
            {props.title ?? t("palette.title")}
          </button>
        </Tooltip>
      </div>
      <Show when={!collapsed()}>
        <Show when={tabs().length > 0}>
          <div class="graph-palette-tabs" role="tablist">
            <For each={tabs()}>
              {(item) => (
                <button
                  type="button"
                  role="tab"
                  class="graph-palette-tab"
                  classList={{ "graph-palette-tab-active": activeTab()?.id === item.id }}
                  aria-selected={activeTab()?.id === item.id}
                  data-testid={`${props.tabTestId ?? "graph.palette.tab"}.${item.id}`}
                  onClick={() => {
                    setTab(item.id);
                    setQuery("");
                  }}
                >
                  {item.title}
                </button>
              )}
            </For>
          </div>
        </Show>
        <div class="graph-palette-search-wrap">
          <Icon name="magnifying-glass" class="graph-palette-search-icon" />
          <input
            type="text"
            class="graph-palette-search nodrag nopan"
            placeholder={t("palette.searchPlaceholder")}
            aria-label={t("palette.searchLabel")}
            value={query()}
            onInput={(event) => setQuery(event.currentTarget.value)}
          />
        </div>
        <ScrollArea class="graph-palette-scroll" resetKey={query()}>
          <For each={groups()}>
            {(group) => (
              <div class="graph-palette-group">
                <div class="graph-palette-title">{group.title}</div>
                <div class="graph-palette-buttons">
                  <For each={group.kinds}>
                    {(def) => (
                      <Show when={props.canAdd(def)}>
                        <Tooltip
                          disabled={drag.dragging()}
                          placement="right"
                          label={
                            props.hintOf(def)
                              ? t("palette.addHint", {
                                  label: props.labelOf(def),
                                  hint: props.hintOf(def),
                                })
                              : t("palette.add", { label: props.labelOf(def) })
                          }
                        >
                          <button
                            type="button"
                            class="graph-palette-btn"
                            data-testid={props.testId ?? "graph.palette.btn"}
                            on:pointerdown={(event) => drag.start(def, event)}
                            onClick={(event) => {
                              // A drag that ended over the canvas still fires a `click` on
                              // the source button in some WebViews — ignore it.
                              if (drag.shouldIgnoreClick()) {
                                event.preventDefault();
                                return;
                              }
                              props.onAdd(def);
                            }}
                          >
                            {props.labelOf(def)}
                          </button>
                        </Tooltip>
                      </Show>
                    )}
                  </For>
                </div>
              </div>
            )}
          </For>
          <Show when={groups().length === 0}>
            <div class="graph-palette-title">{t("palette.noMatches")}</div>
          </Show>
        </ScrollArea>
      </Show>
    </>
  );

  return (
    <Show
      when={props.bare}
      fallback={
        <Panel position="top-left" class="graph-palette" style={panelStyle()}>
          {body()}
        </Panel>
      }
    >
      <div class="graph-palette" style={panelStyle()}>
        {body()}
      </div>
    </Show>
  );
}

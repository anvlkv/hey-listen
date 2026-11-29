import { createSignal, For, Show, type JSX } from "solid-js";
import Button from "./Button";
import Icon from "./Icon";
import ScrollArea from "./ScrollArea";
import Tooltip from "./Tooltip";
import { useNsT } from "../lib/i18nT";
import {
  createAnnotation,
  defaultAnnotationTool,
  annotationsSorted,
  openAnnotationWindow,
  selectNextAnnotation,
  selectPreviousAnnotation,
} from "../state/annotations";
import { setAnnotationsPanelOpen } from "../state/settings";
import { windowStart } from "../state/timeline";
import { AnnotationRow } from "./annotations/AnnotationRow";

/**
 * The **Annotations panel** (M14) — a right rail (a fixed region, not a Workbench tab)
 * listing the project's annotations. There is no separate title field: an annotation's
 * heading is the **first line** of its markdown body (and is not repeated in the
 * rendered body below it). A row is a **title bar** (heading + the row actions), its
 * tool + time, the **current** values line (with the frozen snapshot struck through
 * when it differs), and the rendered body clamped to a height. Selecting the heading
 * selects the annotation.
 *
 * **Adding** — `Add` drops a **point** annotation at the analysis window's start; a **range**
 * is drawn where the audio is, by dragging a span in the annotation lane of the Timeline or of
 * any time chart (`components/annotations/lane.ts`), and its edges are then draggable there.
 *
 * The per-annotation expand state lives here keyed by annotation id and is passed to the row as an
 * **accessor** — a store edit replaces the annotation object and its `<For>` row is
 * recreated, and a plain value read inside the `<For>` mapper would not be reactive.
 */
export default function AnnotationsPanel(props: { style?: JSX.CSSProperties }) {
  const t = useNsT("annotations");
  const [expanded, setExpanded] = createSignal<Record<string, boolean>>({});

  const add = () => createAnnotation({ timeSecs: windowStart(), tool: defaultAnnotationTool() });

  return (
    <aside class="app-annotations" data-testid="region.annotations" style={props.style}>
      <div class="annotations-header">
        <span class="annotations-title">{t("panel.title")}</span>
        <span class="annotations-count" data-testid="annotations.count">
          {annotationsSorted().length}
        </span>
        <div class="annotations-header-actions">
          <Tooltip label={t("panel.previous")}>
            <Button
              class="annotation-icon"
              data-testid="annotations.prev"
              aria-label={t("panel.previous")}
              disabled={annotationsSorted().length === 0}
              onClick={selectPreviousAnnotation}
            >
              <Icon name="chevron-up" />
            </Button>
          </Tooltip>
          <Tooltip label={t("panel.next")}>
            <Button
              class="annotation-icon"
              data-testid="annotations.next"
              aria-label={t("panel.next")}
              disabled={annotationsSorted().length === 0}
              onClick={selectNextAnnotation}
            >
              <Icon name="chevron-down" />
            </Button>
          </Tooltip>
          <Tooltip label={t("panel.add")}>
            <Button
              class="annotation-icon"
              data-testid="annotations.add"
              aria-label={t("panel.addAria")}
              onClick={add}
            >
              <Icon name="plus" />
            </Button>
          </Tooltip>
          <Tooltip label={t("panel.collapse")}>
            <Button
              class="annotation-icon"
              data-testid="annotations.collapse"
              aria-label={t("panel.collapseAria")}
              onClick={() => setAnnotationsPanelOpen(false)}
            >
              <Icon name="angle-right" />
            </Button>
          </Tooltip>
        </div>
      </div>

      <ScrollArea class="annotations-scroll">
        <Show
          when={annotationsSorted().length > 0}
          fallback={
            <div class="annotations-empty" data-testid="annotations.empty">
              {t("panel.empty")}
            </div>
          }
        >
          <div class="annotations-rows" data-testid="annotations.rows">
            <For each={annotationsSorted()}>
              {(annotation) => (
                <AnnotationRow
                  annotation={annotation}
                  expanded={() => !!expanded()[annotation.id]}
                  onToggleExpand={() =>
                    setExpanded((map) => ({ ...map, [annotation.id]: !map[annotation.id] }))
                  }
                  onPopout={() => void openAnnotationWindow(annotation.id)}
                />
              )}
            </For>
          </div>
        </Show>
      </ScrollArea>
    </aside>
  );
}

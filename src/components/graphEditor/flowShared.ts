import { createEffect, onCleanup } from "solid-js";
import { DROP_NODE_HEIGHT, DROP_NODE_WIDTH } from "../../lib/graphDrop";
import { layoutGraph } from "../../lib/graphLayout";
import type { DragPreviewState } from "./DragPreview";
import type { FlowApi } from "./flowBridge";

/** Shared drag/drop plumbing for the audio and analysis graph editors. */

/** A palette drag in progress, in client coordinates. */
export interface DragPosition {
  x: number;
  y: number;
}

/** Whether the pointer is inside the canvas rect. */
export function insideCanvas(state: DragPosition, rect: DOMRect): boolean {
  return (
    state.x >= rect.left && state.x <= rect.right && state.y >= rect.top && state.y <= rect.bottom
  );
}

/** The invalid "outside the canvas" preview state. */
export function outsidePreview(label: string, ghost: DragPosition, hint: string): DragPreviewState {
  return { label, ghost, valid: false, hint, position: null, splice: false, splicePath: null };
}

/** A valid on-canvas preview at flow `position` (screen-relative to `rect`). */
export function onCanvasPreview(
  label: string,
  ghost: DragPosition,
  api: FlowApi,
  rect: DOMRect,
  position: DragPosition,
  splice?: { path: string | null } | null,
): DragPreviewState {
  const screen = api.flowToScreenPosition(position);
  return {
    label,
    ghost,
    valid: true,
    hint: null,
    position: { x: screen.x - rect.left, y: screen.y - rect.top },
    splice: splice != null,
    splicePath: splice?.path ?? null,
  };
}

/** Mirror a drag's validity on the pointer, and clear it on cleanup. */
export function useDragCursor(
  dragging: () => string | null,
  preview: () => DragPreviewState | null,
): void {
  createEffect(() => {
    if (typeof document === "undefined") return;
    const state = dragging() ? preview() : null;
    document.body.style.cursor = state ? (state.valid ? "grabbing" : "not-allowed") : "";
  });
  onCleanup(() => {
    if (typeof document !== "undefined") document.body.style.cursor = "";
  });
}

/** The flow point of a palette drop, or `null` when it is not over the canvas. */
export function paletteDropPoint(
  canvas: HTMLDivElement | undefined,
  flow: FlowApi | undefined,
  clientX: number,
  clientY: number,
): DragPosition | null {
  const rect = canvas?.getBoundingClientRect();
  if (!flow || !rect) return null;
  if (!insideCanvas({ x: clientX, y: clientY }, rect)) return null;
  return flow.screenToFlowPosition({ x: clientX, y: clientY });
}

/** Lay a flow graph out left-to-right with dagre, then fit the canvas to it. */
export function autoLayoutFlow(
  api: FlowApi,
  nodes: readonly { id: string }[],
  edges: readonly { source: string; target: string }[],
  apply: (positions: Record<string, { x: number; y: number }>) => void,
): void {
  const positions = layoutGraph(
    nodes.map((node) => {
      const measured = api.getInternalNode(node.id)?.measured;
      return {
        id: node.id,
        width: measured?.width ?? DROP_NODE_WIDTH,
        height: measured?.height ?? DROP_NODE_HEIGHT,
      };
    }),
    edges.map((edge) => ({ source: edge.source, target: edge.target })),
  );
  apply(positions);
  // Let the store settle before fitting: `fitView` measures the new bounds.
  requestAnimationFrame(() => void api.fitView({ padding: 0.12, duration: 200 }));
}

/** Where the node context menu opens, relative to the canvas. */
function nodeMenuAt(
  canvas: HTMLDivElement | undefined,
  nodeId: string,
  event: MouseEvent,
): { id: string; x: number; y: number } | null {
  const rect = canvas?.getBoundingClientRect();
  if (!rect) return null;
  return { id: nodeId, x: event.clientX - rect.left, y: event.clientY - rect.top };
}

/**
 * The node context menu target, or `null` when the kind has no parameters (anchors).
 * `event.preventDefault()` is only called for a node that actually opens a menu.
 */
export function nodeMenuFor(
  canvas: HTMLDivElement | undefined,
  nodeId: string,
  event: MouseEvent,
  kindOf: (kind: string) => { params: readonly unknown[] } | undefined,
  dataKind: unknown,
): { id: string; x: number; y: number } | null {
  const def = kindOf(dataKind as string);
  if (!def || def.params.length === 0) return null;
  event.preventDefault();
  return nodeMenuAt(canvas, nodeId, event);
}

/** The three "dismiss the node menu" flow callbacks. */
export function menuDismiss(close: () => void) {
  return { onPaneClick: close, onNodeClick: close, onEdgeClick: close };
}

/** The palette drag callbacks shared by both editors (one definition per drag). */
export function paletteDragHandlers<D>(
  canvas: () => HTMLDivElement | undefined,
  setCanvasRect: (rect: DOMRect | null) => void,
  setDragging: (kind: string | null) => void,
  setDrag: (drag: { def: D; x: number; y: number } | null) => void,
) {
  return {
    onDragMove: (def: D, x: number, y: number) => setDrag({ def, x, y }),
    onDraggingChange: (kind: string | null) => {
      // The canvas box cannot move during a pointer drag, so measure it once here
      // instead of on every pointer move.
      if (kind != null) setCanvasRect(canvas()?.getBoundingClientRect() ?? null);
      setDragging(kind);
      if (kind == null) setDrag(null);
    },
  };
}

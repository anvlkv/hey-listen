import { createSignal, onCleanup } from "solid-js";

/** How far (px) the pointer must move before a palette press becomes a drag. */
const DRAG_THRESHOLD = 4;

export interface PaletteDragHandlers<D> {
  onDragMove: (def: D, clientX: number, clientY: number) => void;
  onDrop: (def: D, clientX: number, clientY: number) => void;
  onDraggingChange: (kind: string | null) => void;
  kindOf: (def: D) => string;
}

/**
 * Pointer-based palette drag-and-drop, shared by the graph editors' palettes.
 *
 * Tauri's native file-drop handler consumes every HTML5 drag over the webview on macOS
 * (so an HTML5 `drop` never fires) and raises its file-drop overlay mid-drag, so the
 * drag is driven by pointer events instead: a press that moves past the threshold is a
 * drag, a press released in place is a click.
 */
export function createPaletteDrag<D>(handlers: PaletteDragHandlers<D>) {
  const [dragging, setDragging] = createSignal(false);
  let state: { def: D; startX: number; startY: number; moved: boolean } | null = null;
  /** The element holding pointer capture, so a release outside the webview still ends it. */
  let captured: { element: Element; pointerId: number } | null = null;
  /** Set after a drag so the originating button's `click` is ignored. */
  let suppressClick = false;

  function move(event: PointerEvent) {
    const drag = state;
    if (!drag) return;
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < DRAG_THRESHOLD) {
        return;
      }
      drag.moved = true;
      handlers.onDraggingChange(handlers.kindOf(drag.def));
    }
    handlers.onDragMove(drag.def, event.clientX, event.clientY);
    event.preventDefault();
  }

  function stop() {
    setDragging(false);
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", up, true);
    window.removeEventListener("pointercancel", cancel, true);
    if (captured) {
      try {
        captured.element.releasePointerCapture(captured.pointerId);
      } catch {
        // Already released (the pointer was cancelled): nothing to hand back.
      }
      captured = null;
    }
  }

  function up(event: PointerEvent) {
    const drag = state;
    state = null;
    stop();
    handlers.onDraggingChange(null);
    if (!drag || !drag.moved) return; // a click — the button's `onClick` adds it
    suppressClick = true;
    handlers.onDrop(drag.def, event.clientX, event.clientY);
  }

  function cancel() {
    state = null;
    stop();
    handlers.onDraggingChange(null);
  }

  onCleanup(stop);

  function start(def: D, event: PointerEvent) {
    if (event.button !== 0) return;
    suppressClick = false;
    setDragging(true);
    state = { def, startX: event.clientX, startY: event.clientY, moved: false };
    // Capture the pointer so a release outside the palette (or the window) still ends the
    // drag instead of leaving it live.
    const element = event.currentTarget;
    if (element instanceof Element) {
      element.setPointerCapture(event.pointerId);
      captured = { element, pointerId: event.pointerId };
    }
    // Capture phase: solid-flow's pane also listens for pointer events, and a capture
    // listener on `window` runs first regardless of what the canvas does with them.
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel, true);
  }

  /** Whether the click that follows a drag should be ignored (resets the flag). */
  function shouldIgnoreClick(): boolean {
    if (!suppressClick) return false;
    suppressClick = false;
    return true;
  }

  return { dragging, start, shouldIgnoreClick };
}

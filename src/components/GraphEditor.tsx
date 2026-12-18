import "@dschz/solid-flow/styles";
import { createEffect, createMemo, createSignal, Show, untrack, type JSX } from "solid-js";
import { Background, Controls, MiniMap, SolidFlow, type NodeTypes } from "@dschz/solid-flow";
import { surplusAnchors, withDeletable } from "../lib/graph/deletable";
import { nodeKind, paletteFor, type GraphScope, type NodeKindDef } from "../lib/graph";
import { nodeLabel } from "../state/nodeLabels";
import { useNsT } from "../lib/i18nT";
import { GRAPH_FIT_OPTIONS } from "../lib/graphFit";
import { bezierPoints } from "../lib/graphEdges";
import {
  addNode,
  clearGraphWarning,
  graphFor,
  resetNode,
  setNodesPosition,
  setNodesPositions,
  spliceEdge,
  warnGraph,
  type GraphEdge,
} from "../state/graph";
import { dropSystemsUnder } from "../state/subsystems";
import { closeSystemsUnder, closeTablesUnder } from "../state/workbench";
import { resolvedTheme, themeFlow } from "../state/themes";
import Button from "./Button";
import GraphNode from "./GraphNode";
import Tooltip from "./Tooltip";
import { connectionProblem, onConnected } from "./graphEditor/connections";
import DragPreview, { type DragPreviewState } from "./graphEditor/DragPreview";
import GraphPalette from "./graphEditor/GraphPalette";
import AnalysisGraphEditor from "./graphEditor/AnalysisGraphEditor";
import { FlowBridge, type FlowApi } from "./graphEditor/flowBridge";
import NodeContextMenu from "./graphEditor/NodeContextMenu";
import {
  autoLayoutFlow,
  insideCanvas,
  menuDismiss,
  nodeMenuFor,
  onCanvasPreview,
  outsidePreview,
  paletteDragHandlers,
  paletteDropPoint,
  useDragCursor,
} from "./graphEditor/flowShared";
import {
  canAddKind,
  canSplice,
  dropTarget,
  edgeNear,
  handleCentre,
  placeNode,
} from "./graphEditor/placement";

const nodeTypes = { graph: GraphNode } satisfies NodeTypes;

/** Flow canvas theme matched to the app palette (belt-and-braces with `colorMode`).
 *  Its baseline (`--xy-*`) now lives in `state/themes/basePalettes.ts` as the base flow for the
 *  active theme's `base`; a theme's `flow` overlay is merged on top by [`themeFlow`]. */

/** The flow canvas inline theme for the active theme (reactive). */
const flowStyle = () => themeFlow() as JSX.CSSProperties;

/**
 * The graph editor dispatch (M48.E): the analysis graph keeps keyed, mixed-type params
 * and typed edges, so it renders [`AnalysisGraphEditor`](./graphEditor/AnalysisGraphEditor.tsx);
 * the audio filter/synth/subsystem graphs keep the fundsp editor below untouched.
 */
export default function GraphEditor(props: { graph: GraphScope; children?: JSX.Element }) {
  return (
    <Show
      when={props.graph === "analysis"}
      fallback={
        <FundspGraphEditor graph={props.graph as Exclude<GraphScope, "analysis">}>
          {props.children}
        </FundspGraphEditor>
      }
    >
      <AnalysisGraphEditor>{props.children}</AnalysisGraphEditor>
    </Show>
  );
}

/**
 * The shared fundsp graph editor (`solid-flow`), used by the filter, synth and subsystem
 * tabs. The graph's node/edge stores live in `state/graph.ts`, so switching or closing
 * the tab does not lose the graph.
 */
function FundspGraphEditor(props: {
  graph: Exclude<GraphScope, "analysis">;
  children?: JSX.Element;
}) {
  const t = useNsT("graphs");
  // The flow instance, captured via `FlowBridge` on mount (user gestures only fire
  // after that), so nothing reactive is lost by keeping it in a plain variable.
  let flow: FlowApi | undefined;
  let canvasEl!: HTMLDivElement;
  /** The kind currently being dragged from the palette (`null` when idle). */
  const [dragging, setDragging] = createSignal<string | null>(null);
  /** The in-progress palette drag, in client coordinates. */
  const [drag, setDrag] = createSignal<{ def: NodeKindDef; x: number; y: number } | null>(null);
  /** The canvas rect captured when the drag moves (the preview's coordinate space). */
  const [canvasRect, setCanvasRect] = createSignal<DOMRect | null>(null);
  /** The node context menu, in canvas coordinates (null when closed). */
  const [menu, setMenu] = createSignal<{ id: string; x: number; y: number } | null>(null);

  const handle = () => graphFor(props.graph);

  // The last `input` and the last `output` must remain, but a filter graph may read
  // several source channels and declare several channels. Keep the `deletable` flags
  // truthful so only the last anchor of each kind is protected.
  createEffect(() => {
    const nodes = handle().nodes;
    const surplus = surplusAnchors(nodes);
    for (const node of nodes) {
      const { deletable } = withDeletable(node, surplus);
      if (deletable !== undefined && node.deletable !== deletable) {
        handle().setNodes((current) => current.id === node.id, "deletable", deletable);
      }
    }
  });

  /** Canvas-local path of a connector, for the splice preview highlight. */
  function connectorPath(edge: GraphEdge, rect: DOMRect, api: FlowApi): string | null {
    const from = handleCentre(api, edge.source, "source", edge.sourceHandle);
    const to = handleCentre(api, edge.target, "target", edge.targetHandle);
    if (!from || !to) return null;
    return bezierPoints(from, to)
      .map((point, index) => {
        const screen = api.flowToScreenPosition(point);
        const x = (screen.x - rect.left).toFixed(1);
        const y = (screen.y - rect.top).toFixed(1);
        return `${index === 0 ? "M" : "L"} ${x} ${y}`;
      })
      .join(" ");
  }

  /** What the drag would do if released now (the same answer the drop uses). */
  const preview = createMemo<DragPreviewState | null>(() => {
    const state = drag();
    const rect = canvasRect();
    const api = flow;
    if (!state || !rect || !api) return null;
    const ghost = { x: state.x, y: state.y };
    const label = nodeLabel(state.def.kind);
    if (!insideCanvas(state, rect)) {
      return outsidePreview(label, ghost, t("editor.dropOnCanvas"));
    }
    const point = api.screenToFlowPosition({ x: state.x, y: state.y });
    const target = dropTarget(props.graph, handle(), api, state.def, point);
    if (!target) {
      // `dropTarget` refuses only an unavailable kind: a second `input`, or an `input`
      // in a synth graph.
      return outsidePreview(
        label,
        ghost,
        state.def.kind === "input" && props.graph === "synth"
          ? t("editor.synthNoInput")
          : t("editor.oneInputPerGraph"),
      );
    }
    return onCanvasPreview(
      label,
      ghost,
      api,
      rect,
      target.position,
      target.edge ? { path: connectorPath(target.edge, rect, api) } : null,
    );
  });

  useDragCursor(dragging, preview);

  /** The selection, but only while its node still exists and is inspectable. */
  const canAdd = (def: NodeKindDef) => canAddKind(props.graph, def);

  /** Add a palette node dropped at a screen point, splicing it in if near a connector. */
  function onDropPaletteNode(def: NodeKindDef, clientX: number, clientY: number) {
    const point = paletteDropPoint(canvasEl, flow, clientX, clientY);
    if (!point || !flow || !canAdd(def)) return;
    clearGraphWarning();
    placeNode(props.graph, flow, def, point);
  }

  /** Lay the graph out left-to-right with dagre, then fit the canvas to it. */
  function autoLayout() {
    const api = flow;
    if (!api) return;
    // A one-shot read in the click handler; the callback is not a reactive scope.
    const graph = untrack(() => props.graph);
    autoLayoutFlow(api, handle().nodes, handle().edges, (positions) =>
      setNodesPositions(graph, positions),
    );
  }

  return (
    <div class="graph-editor">
      <div class="graph-toolbar">
        {props.children}
        <Tooltip label={t("editor.layoutHint")}>
          <Button class="graph-btn" data-testid="graph.layout" onClick={autoLayout}>
            {t("editor.layout")}
          </Button>
        </Tooltip>
      </div>
      <div class="graph-body">
        <div
          ref={(node) => (canvasEl = node)}
          class="graph-canvas"
          classList={{ "graph-canvas-dragging": dragging() !== null }}
          data-testid="graph.canvas"
        >
          <SolidFlow
            id={`graph-${props.graph}`}
            nodes={handle().nodes}
            edges={handle().edges}
            nodeTypes={nodeTypes}
            colorMode={resolvedTheme()}
            style={flowStyle()}
            fitView
            fitViewOptions={GRAPH_FIT_OPTIONS}
            minZoom={0.3}
            maxZoom={1.5}
            // Left-drag on empty canvas draws a selection box (nodes *and* connectors);
            // panning stays on the middle/right button so it cannot swallow the box.
            selectionOnDrag
            panOnDrag={[1, 2]}
            proOptions={{ hideAttribution: true }}
            isValidConnection={(connection) => {
              const problem = connectionProblem(
                props.graph,
                connection.source,
                connection.target,
                connection.targetHandle,
              );
              if (problem) {
                warnGraph(problem);
                return false;
              }
              return true;
            }}
            onConnect={(connection) =>
              onConnected(
                props.graph,
                connection.id,
                connection.source,
                connection.target,
                connection.sourceHandle,
                connection.targetHandle,
              )
            }
            onNodeContextMenu={({ node, event }) => {
              const open = nodeMenuFor(canvasEl, node.id, event, nodeKind, node.data.kind);
              if (open) setMenu(open);
            }}
            {...menuDismiss(() => setMenu(null))}
            onDelete={({ nodes, edges }) => {
              // Mirror deletions (idempotent — the library may already have done it).
              // Undeletable nodes (`deletable: false`) are the `input` and a graph's last
              // `output`; skip them anyway so a stray event can never remove one.
              if (edges.length) {
                const ids = new Set(edges.map((edge) => edge.id));
                handle().setEdges((current) => current.filter((edge) => !ids.has(edge.id)));
              }
              if (nodes.length) {
                const deletable = nodes.filter((node) => node.deletable !== false);
                const ids = new Set(deletable.map((node) => node.id));
                handle().setNodes((current) => current.filter((node) => !ids.has(node.id)));
                // A deleted subsystem node takes its nested graph (and the tabs under
                // it) with it. Undo restores both, because this goes through the same
                // project snapshot as any other graph edit.
                dropSystemsUnder(props.graph, ids);
                closeSystemsUnder(props.graph, ids);
                closeTablesUnder(props.graph, ids);
                const open = menu();
                if (open && ids.has(open.id)) setMenu(null);
              }
            }}
            onNodeDragStop={({ targetNode }) => {
              if (!targetNode) return;
              setNodesPosition(props.graph, targetNode.id, { ...targetNode.position });
              // Dropping an existing node onto a connector splices it in (splitting the
              // edge), matching the palette drag-and-drop behaviour.
              const def = nodeKind(targetNode.data.kind as string);
              if (!def) return;
              const measured = flow?.getInternalNode(targetNode.id)?.measured;
              const centre = {
                x: targetNode.position.x + (measured?.width ?? 0) / 2,
                y: targetNode.position.y + (measured?.height ?? 0) / 2,
              };
              const edge = edgeNear(handle(), flow, centre);
              if (edge && canSplice(props.graph, handle(), def, targetNode.id, edge)) {
                spliceEdge(props.graph, edge, targetNode.id);
              }
            }}
          >
            <FlowBridge ready={(api) => (flow = api)} />
            <GraphPalette
              groups={() =>
                paletteFor(props.graph).map((group) => ({
                  category: group.category,
                  title: t(`categories.${group.category}`),
                  kinds: group.kinds,
                }))
              }
              labelOf={(def) => nodeLabel(def.kind)}
              hintOf={(def) => def.hint}
              kindOf={(def) => def.kind}
              canAdd={canAdd}
              onAdd={(def) => addNode(props.graph, def)}
              onDrop={onDropPaletteNode}
              {...paletteDragHandlers<NodeKindDef>(
                () => canvasEl,
                setCanvasRect,
                setDragging,
                setDrag,
              )}
            />
            <DragPreview state={preview()} />
            <Background variant="dots" />
            <Controls position="top-right" />
            <MiniMap />
          </SolidFlow>
          <NodeContextMenu
            menu={menu()}
            testId="graph.node.reset"
            label={t("editor.resetNode")}
            onReset={(id) => resetNode(props.graph, id)}
            onClose={() => setMenu(null)}
          />
        </div>
      </div>
    </div>
  );
}

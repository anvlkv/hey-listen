import { createMemo, createSignal, For, type JSX } from "solid-js";
import {
  Background,
  Controls,
  MiniMap,
  Panel,
  SolidFlow,
  type EdgeConnection,
  type EdgeTypes,
  type NodeTypes,
} from "@dschz/solid-flow";
import {
  analysisConnectionProblem,
  analysisNodeKind,
  analysisPalettes,
  type AnalysisPaletteEntry,
} from "../../lib/analysisGraph";
import { DROP_NODE_HEIGHT, DROP_NODE_WIDTH } from "../../lib/graphDrop";
import { GRAPH_FIT_OPTIONS } from "../../lib/graphFit";
import { useNsT } from "../../lib/i18nT";
import { resolvedTheme, themeFlow } from "../../state/themes";
import {
  addAnalysisNode,
  addAnalysisNodeAt,
  ANALYSIS_GRAPH,
  removeAnalysisEdges,
  removeAnalysisNodes,
  resetAnalysisNode,
  setAnalysisNodePosition,
  setAnalysisPositions,
} from "../../state/analysisGraph";
import { clearGraphWarning, warnGraph } from "../../state/graph";
import { isAnalyzerId } from "../../state/analyzer";
import { analyzerTitle } from "../../state/analyzer/catalog";
import Button from "../Button";
import Tooltip from "../Tooltip";
import AnalysisEdge from "./AnalysisEdge";
import AnalysisEdgeLegend from "./AnalysisEdgeLegend";
import AnalysisGraphNode from "./AnalysisGraphNode";
import DragPreview, { type DragPreviewState } from "./DragPreview";
import { FlowBridge, type FlowApi } from "./flowBridge";
import GraphPalette from "./GraphPalette";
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
} from "./flowShared";
import NodeContextMenu from "./NodeContextMenu";

const nodeTypes = { analysis: AnalysisGraphNode } satisfies NodeTypes;
const edgeTypes = { analysis: AnalysisEdge } satisfies EdgeTypes;

/** The flow canvas inline theme for the active theme (reactive). */
const flowStyle = () => themeFlow() as JSX.CSSProperties;

/**
 * The analysis-graph editor (M48.E): an analyzer → Rhai → visualizer graph, stored with
 * keyed `params` (see `state/analysisGraph.ts`). Dispatched from `GraphEditor` for the
 * `"analysis"` scope, so the audio fundsp editor is left untouched.
 */
export default function AnalysisGraphEditor(props: { children?: JSX.Element }) {
  const t = useNsT("graphs");
  const handle = ANALYSIS_GRAPH;
  let flow: FlowApi | undefined;
  let canvasEl!: HTMLDivElement;
  const [dragging, setDragging] = createSignal<string | null>(null);
  const [drag, setDrag] = createSignal<{
    def: AnalysisPaletteEntry;
    x: number;
    y: number;
  } | null>(null);
  const [canvasRect, setCanvasRect] = createSignal<DOMRect | null>(null);
  const [menu, setMenu] = createSignal<{ id: string; x: number; y: number } | null>(null);

  const palettes = () => analysisPalettes();

  const preview = createMemo<DragPreviewState | null>(() => {
    const state = drag();
    const rect = canvasRect();
    const api = flow;
    if (!state || !rect || !api) return null;
    const ghost = { x: state.x, y: state.y };
    const label = state.def.label;
    if (!insideCanvas(state, rect)) {
      return outsidePreview(label, ghost, t("editor.dropOnCanvas"));
    }
    const point = api.screenToFlowPosition({ x: state.x, y: state.y });
    const position = { x: point.x - DROP_NODE_WIDTH / 2, y: point.y - DROP_NODE_HEIGHT / 2 };
    return onCanvasPreview(label, ghost, api, rect, position);
  });

  useDragCursor(dragging, preview);

  function onDropPaletteNode(def: AnalysisPaletteEntry, clientX: number, clientY: number) {
    const point = paletteDropPoint(canvasEl, flow, clientX, clientY);
    if (!point) return;
    clearGraphWarning();
    addAnalysisNodeAt(
      def.kind,
      {
        x: point.x - DROP_NODE_WIDTH / 2,
        y: point.y - DROP_NODE_HEIGHT / 2,
      },
      def.params,
    );
  }

  function autoLayout() {
    const api = flow;
    if (!api) return;
    autoLayoutFlow(api, handle.nodes, handle.edges, setAnalysisPositions);
  }

  function connect(connection: EdgeConnection) {
    clearGraphWarning();
    const exists = handle.edges.some(
      (edge) =>
        edge.id === connection.id ||
        (edge.source === connection.source &&
          edge.target === connection.target &&
          (edge.sourceHandle ?? "0") === (connection.sourceHandle ?? "0") &&
          (edge.targetHandle ?? "0") === (connection.targetHandle ?? "0")),
    );
    if (exists) return;
    handle.setEdges((edges) => [
      ...edges,
      {
        id: connection.id,
        type: "analysis",
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle ?? "0",
        targetHandle: connection.targetHandle ?? "0",
      },
    ]);
  }

  return (
    <div class="graph-editor">
      <div class="graph-toolbar">
        {props.children}
        <Tooltip label={t("editor.layoutHint")}>
          <Button class="graph-btn" data-testid="analysis.layout" onClick={autoLayout}>
            {t("editor.layout")}
          </Button>
        </Tooltip>
      </div>
      <div class="graph-body">
        <div
          ref={(node) => (canvasEl = node)}
          class="graph-canvas"
          classList={{ "graph-canvas-dragging": dragging() !== null }}
          data-testid="analysis.canvas"
        >
          <SolidFlow
            id="graph-analysis"
            nodes={handle.nodes}
            edges={handle.edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            defaultEdgeOptions={{ type: "analysis" }}
            colorMode={resolvedTheme()}
            style={flowStyle()}
            fitView
            fitViewOptions={GRAPH_FIT_OPTIONS}
            minZoom={0.3}
            maxZoom={1.5}
            selectionOnDrag
            panOnDrag={[1, 2]}
            proOptions={{ hideAttribution: true }}
            isValidConnection={(connection) => {
              const problem = analysisConnectionProblem(
                handle.nodes,
                handle.edges,
                connection.source,
                connection.target,
                connection.sourceHandle,
                connection.targetHandle,
              );
              if (problem) {
                warnGraph(problem);
                return false;
              }
              return true;
            }}
            onConnect={connect}
            onNodeContextMenu={({ node, event }) => {
              const open = nodeMenuFor(canvasEl, node.id, event, analysisNodeKind, node.data.kind);
              if (open) setMenu(open);
            }}
            {...menuDismiss(() => setMenu(null))}
            onDelete={({ nodes, edges }) => {
              removeAnalysisEdges(new Set(edges.map((edge) => edge.id)));
              const ids = new Set(nodes.map((node) => node.id));
              removeAnalysisNodes(ids);
              const open = menu();
              if (open && ids.has(open.id)) setMenu(null);
            }}
            onNodeDragStop={({ targetNode }) => {
              if (targetNode) {
                setAnalysisNodePosition(targetNode.id, { ...targetNode.position });
              }
            }}
          >
            <FlowBridge ready={(api) => (flow = api)} />
            <Panel
              position="top-left"
              class="analysis-palettes"
              style={{ height: "calc(100% - 116px)", overflow: "hidden" }}
            >
              <div class="analysis-palettes-row">
                <For each={palettes()}>
                  {(palette) => (
                    <GraphPalette
                      bare
                      title={palette.title}
                      maxHeight="100%"
                      groups={() => palette.groups}
                      labelOf={(def) =>
                        isAnalyzerId(def.kind) ? analyzerTitle(def.kind) : def.label
                      }
                      hintOf={(def) => def.hint}
                      kindOf={(def) => def.kind}
                      canAdd={() => true}
                      onAdd={(def) => addAnalysisNode(def.kind, def.params)}
                      onDrop={onDropPaletteNode}
                      {...paletteDragHandlers<AnalysisPaletteEntry>(
                        () => canvasEl,
                        setCanvasRect,
                        setDragging,
                        setDrag,
                      )}
                      testId={`analysis.palette.${palette.id}.btn`}
                    />
                  )}
                </For>
              </div>
            </Panel>
            <DragPreview state={preview()} />
            <AnalysisEdgeLegend />
            <Background variant="dots" />
            <Controls position="top-right" />
            <MiniMap />
          </SolidFlow>
          <NodeContextMenu
            menu={menu()}
            testId="analysis.node.reset"
            label={t("editor.resetNode")}
            onReset={resetAnalysisNode}
            onClose={() => setMenu(null)}
          />
        </div>
      </div>
    </div>
  );
}

import { createMemo } from "solid-js";
import { BaseEdge, getBezierPath, type EdgeProps } from "@dschz/solid-flow";
import { axisDash, familyColor, analysisOutputEdgeType } from "../../lib/analysisGraph";
import { handlePort } from "../../lib/graph/spec";
import { ANALYSIS_GRAPH } from "../../state/analysisGraph";
import { chartTheme } from "../../state/themes";

/**
 * An analysis connector: **color = source `Family`**, **pattern = source `Axis`** (E.5).
 * Thickness is not a type channel — it only grows on selection. The edge type is read
 * from the live source node + port so a Rhai output declaration updates it as you type.
 */
export default function AnalysisEdge(props: EdgeProps) {
  const path = createMemo(
    () =>
      getBezierPath({
        sourceX: props.sourceX,
        sourceY: props.sourceY,
        sourcePosition: props.sourcePosition,
        targetX: props.targetX,
        targetY: props.targetY,
        targetPosition: props.targetPosition,
      })[0],
  );

  const edgeType = createMemo(() => {
    const source = ANALYSIS_GRAPH.nodes.find((node) => node.id === props.source);
    return analysisOutputEdgeType(source?.data, handlePort(props.sourceHandleId ?? undefined));
  });

  const style = () => {
    const type = edgeType();
    const theme = chartTheme();
    return {
      stroke: familyColor(type?.family ?? null, theme),
      "stroke-dasharray": axisDash(type?.axis ?? null),
      "stroke-width": props.selected ? 2.5 : 1.5,
    };
  };

  return (
    <BaseEdge
      path={path()}
      id={props.id}
      markerEnd={props.markerEnd}
      style={{ ...(props.style ?? {}), ...style() }}
    />
  );
}

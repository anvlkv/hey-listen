import type { AnalysisPortDef } from "../../bindings/AnalysisPortDef";
import type { Axis } from "../../bindings/Axis";
import type { EdgeType } from "../../bindings/EdgeType";
import type { Family } from "../../bindings/Family";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import { analysisNodeKind } from "./catalog";

/**
 * Port resolution for analysis nodes. Analyzer and visualizer ports come from the
 * catalog; a `rhai` node's ports are instance-declared in its `inputs`/`outputs` params
 * (inputs untyped, outputs carry `{ family, axis }`).
 */

const NEUTRAL: EdgeType = { family: "series", axis: "time" };

export interface AnalysisPorts {
  inputs: AnalysisPortDef[];
  outputs: AnalysisPortDef[];
}

export interface AnalysisNodeShape {
  kind: string;
  params: Record<string, JsonValue>;
}

function asStringArray(value: JsonValue | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim() !== "");
}

/** A `rhai` node's declared input port names, in signature order. */
export function rhaiInputs(params: Record<string, JsonValue>): string[] {
  return asStringArray(params.inputs);
}

function parseEdgeType(value: JsonValue | undefined): EdgeType | null {
  if (value == null || typeof value !== "object" || Array.isArray(value)) return null;
  const family = value.family;
  const axis = value.axis;
  if (typeof family !== "string" || typeof axis !== "string") return null;
  return { family: family as Family, axis: axis as Axis };
}

/** A `rhai` node's declared outputs, in their (object-key) declaration order. */
export function rhaiOutputs(
  params: Record<string, JsonValue>,
): { name: string; edgeType: EdgeType }[] {
  const raw = params.outputs;
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return [];
  return Object.entries(raw).map(([name, value]) => ({
    name,
    edgeType: parseEdgeType(value) ?? NEUTRAL,
  }));
}

/** The input/output ports of a node instance (kind + params). */
export function analysisPorts(node: AnalysisNodeShape): AnalysisPorts {
  if (node.kind === "rhai") {
    return {
      inputs: rhaiInputs(node.params).map((name) => ({ name, edgeType: NEUTRAL })),
      outputs: rhaiOutputs(node.params).map((port) => ({
        name: port.name,
        edgeType: port.edgeType,
      })),
    };
  }
  const def = analysisNodeKind(node.kind);
  if (!def) return { inputs: [], outputs: [] };
  return { inputs: def.inputPorts, outputs: def.outputPorts };
}

/** The typed edge a node's output port carries, or `null` when out of range. */
export function analysisOutputEdgeType(
  node: AnalysisNodeShape | undefined,
  port: number,
): EdgeType | null {
  if (!node) return null;
  return analysisPorts(node).outputs[port]?.edgeType ?? null;
}

/**
 * A port's visible label carrying its expected `Family`: `(series) in` on the input side,
 * `out (series)` on the output side.
 */
export function analysisPortLabel(
  port: AnalysisPortDef,
  side: "in" | "out",
  untyped = false,
): string {
  if (untyped) return side === "in" ? `(any) ${port.name}` : `${port.name} (any)`;
  const family = port.edgeType.family;
  return side === "in" ? `(${family}) ${port.name}` : `${port.name} (${family})`;
}

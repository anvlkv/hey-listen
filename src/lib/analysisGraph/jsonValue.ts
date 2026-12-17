import type { JsonValue } from "../../bindings/serde_json/JsonValue";

/**
 * Shared JSON-shape helpers for the analysis-graph visualizer value guards
 * (`visualizerValue.ts`, `noteMetricsValue.ts`): object/array extraction that rejects
 * non-finite numbers and non-records so a chart can show "unavailable" instead of failing.
 */

export type Rec = { [key: string]: JsonValue };

/** `value` as a plain JSON object, or `null` for arrays, primitives and null. */
export function asRecord(value: JsonValue | undefined | null): Rec | null {
  return value != null && typeof value === "object" && !Array.isArray(value) ? value : null;
}

/** A finite JSON number, or `null`. */
export function finiteOrNull(value: JsonValue | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** A JSON array of finite numbers, or `null` when it is not one. */
export function numberArray(value: JsonValue | undefined): number[] | null {
  if (!Array.isArray(value)) return null;
  const out: number[] = [];
  for (const item of value) {
    if (typeof item !== "number" || !Number.isFinite(item)) return null;
    out.push(item);
  }
  return out;
}

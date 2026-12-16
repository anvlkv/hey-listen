import type { AnalysisParamDef } from "../../bindings/AnalysisParamDef";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";
import { quoteDot, type DotToken } from "./dotTokens";

/**
 * Attribute value encoding/decoding for analysis-graph DOT (M48.E-d2b): keyed
 * mixed-type params are emitted as bare scalars or quoted strings, and decoded back
 * through the catalog's `ParamKind`. Rhai `inputs`/`outputs` travel as embedded JSON
 * inside a quoted string, matching the core codec.
 */

/** Encode one scalar param value as a DOT attribute token. */
export function encodeScalar(value: JsonValue): string {
  if (value === null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("a parameter must be a finite number");
    const raw = String(value);
    return isDotNumeral(raw) ? raw : quoteDot(raw);
  }
  if (typeof value === "string") return quoteDot(value);
  throw new Error("a parameter must be a scalar (number, boolean, string or null)");
}

/** Encode an array/object value as compact JSON inside a DOT quoted string. */
export function encodeEmbeddedJson(value: JsonValue): string {
  return quoteDot(JSON.stringify(value));
}

/** Whether `text` matches DOT's numeral grammar (no exponent, no `+`). */
function isDotNumeral(text: string): boolean {
  return /^-?(\d+(\.\d+)?|\.\d+)$/.test(text);
}

function numberValue(key: string, token: DotToken): JsonValue {
  const text = token.value.trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`\`${key}\` must be a finite number`);
  }
  if (typeof parsed !== "number" || !Number.isFinite(parsed)) {
    throw new Error(`\`${key}\` must be a finite number`);
  }
  return parsed;
}

function isNullToken(token: DotToken): boolean {
  return token.kind === "word" && token.value.trim() === "null";
}

/** Decode one DOT attribute token according to the catalog param's JSON kind. */
export function decodeParamValue(def: AnalysisParamDef, token: DotToken): JsonValue {
  switch (def.kind) {
    case "nullableNumber":
      return isNullToken(token) ? null : numberValue(def.key, token);
    case "nullableString":
      return isNullToken(token) ? null : token.value;
    case "number":
      return numberValue(def.key, token);
    case "boolean": {
      const text = token.value;
      if (text !== "true" && text !== "false") throw new Error(`\`${def.key}\` must be a boolean`);
      return text === "true";
    }
    case "string":
      return token.value;
  }
}

/** `JSON.parse` returning the failure instead of throwing (the caller adds context). */
export function parseJson(
  text: string,
): { ok: true; value: unknown } | { ok: false; error: unknown } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (error) {
    return { ok: false, error };
  }
}

/** Decode a Rhai `inputs` / `outputs` embedded-JSON attribute. */
export function decodeEmbeddedJson(key: string, token: DotToken): JsonValue {
  const parsed = parseJson(token.value);
  if (!parsed.ok) {
    throw new Error(`\`${key}\` must be embedded JSON: ${String(parsed.error)}`);
  }
  return parsed.value as JsonValue;
}

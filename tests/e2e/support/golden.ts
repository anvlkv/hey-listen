/**
 * M50.E golden loader + comparison helpers.
 *
 * The committed `tests/reference/manifest.json` and `tests/reference/golden/*.json` are
 * the single source of expected parameters and numbers. This module mirrors the Python
 * harness's `resolve_path` / `summary_value` / `evaluate_checks` semantics so an E2E
 * assertion fails for the same reasons, with the same expected/actual/tolerance text,
 * as `tests/reference/harness/compare.py`.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REFERENCE_ROOT = path.resolve(HERE, "..", "..", "..", "tests", "reference");

export interface GoldenCheck {
  path?: string;
  summaryKey?: string;
  value?: unknown;
  values?: unknown[];
  length?: number;
  times?: number[];
  exactTimes?: number[];
  matchesPath?: { other: string; rebase?: number; atol?: number };
  atol?: number;
  rtol?: number;
  atolSeconds?: number;
  jitterHops?: number;
}

export interface GoldenAnalysis {
  tool: string;
  tier: string;
  referenceKind?: string;
  reference?: string;
  referenceSource?: unknown;
  checks: GoldenCheck[];
}

export interface GoldenFixtureFile {
  fixture: string;
  analyses: Record<string, GoldenAnalysis>;
}

export interface ManifestAnalysis {
  id: string;
  tool: string;
  tier: string;
  params: Record<string, unknown>;
  options: Record<string, unknown>;
  window?: { start: number; end: number };
  filter?: string;
}

export interface ManifestFixture {
  name: string;
  kind?: string;
  generator?: string;
  file: string;
  sampleRate: number;
  channels: number;
  duration: number;
  parameters?: Record<string, unknown>;
  analyses: ManifestAnalysis[];
}

export interface ManifestFile {
  version: number;
  sharedParams: Record<string, unknown>;
  fixtures: ManifestFixture[];
}

export const MANIFEST: ManifestFile = JSON.parse(
  readFileSync(path.join(REFERENCE_ROOT, "manifest.json"), "utf8"),
) as ManifestFile;

export function manifestFixture(name: string): ManifestFixture {
  const found = MANIFEST.fixtures.find((fixture) => fixture.name === name);
  if (!found) throw new Error(`manifest has no fixture "${name}"`);
  return found;
}

export function manifestAnalysis(fixtureName: string, analysisId: string): ManifestAnalysis {
  const fixture = manifestFixture(fixtureName);
  const found = fixture.analyses.find((entry) => entry.id === analysisId);
  if (!found) throw new Error(`manifest fixture "${fixtureName}" has no analysis "${analysisId}"`);
  return found;
}

const goldenCache = new Map<string, GoldenFixtureFile>();

export function goldenFile(fixtureName: string): GoldenFixtureFile {
  const cached = goldenCache.get(fixtureName);
  if (cached) return cached;
  const file = path.join(REFERENCE_ROOT, "golden", `${fixtureName}.json`);
  const parsed = JSON.parse(readFileSync(file, "utf8")) as GoldenFixtureFile;
  goldenCache.set(fixtureName, parsed);
  return parsed;
}

export function goldenAnalysis(fixtureName: string, analysisId: string): GoldenAnalysis {
  const analysis = goldenFile(fixtureName).analyses[analysisId];
  if (!analysis) {
    throw new Error(`golden "${fixtureName}" has no analysis "${analysisId}"`);
  }
  return analysis;
}

/** The expected request for a manifest analysis entry (full window when absent). */
/** A captured `run_analysis` request (the frontend's `AnalysisRequest`). */
export interface AnalysisRequestLike {
  tool: string;
  start: number;
  end: number;
  params: Record<string, unknown>;
  options: Record<string, unknown>;
  shape?: string;
  maxPoints?: number;
  compactAxis?: boolean;
  requestId?: number;
}

export function manifestRequest(fixtureName: string, analysisId: string): AnalysisRequestLike {
  const fixture = manifestFixture(fixtureName);
  const entry = manifestAnalysis(fixtureName, analysisId);
  const window = entry.window ?? { start: 0, end: fixture.duration };
  return {
    tool: entry.tool,
    start: window.start,
    end: window.end,
    params: { ...entry.params },
    options: { ...entry.options },
  };
}

/** Walk a dotted path with optional `[index]` segments through JSON values. */
export function resolvePath(document: unknown, route: string): unknown {
  const token = /([^.[\]]+)|\[([0-9]+)\]/g;
  let current: unknown = document;
  let match: RegExpExecArray | null;
  while ((match = token.exec(route)) !== null) {
    const [, key, index] = match;
    if (key) {
      if (current == null || typeof current !== "object" || Array.isArray(current)) {
        throw new Error(`path ${route}: not an object at "${key}"`);
      }
      if (!(key in (current as Record<string, unknown>))) {
        throw new Error(`path ${route}: missing key "${key}"`);
      }
      current = (current as Record<string, unknown>)[key];
    } else {
      if (!Array.isArray(current)) throw new Error(`path ${route}: not an array at [${index}]`);
      const at = Number(index);
      if (at >= current.length) throw new Error(`path ${route}: index [${index}] out of range`);
      current = current[at];
    }
  }
  return current;
}

export function summaryValue(envelope: Record<string, unknown>, key: string): unknown {
  const summary = envelope.summary as { items?: { key?: string; value?: unknown }[] } | undefined;
  for (const item of summary?.items ?? []) {
    if (item.key === key) return item.value;
  }
  throw new Error(`summary item "${key}" is absent`);
}

/** Python `math.isclose` semantics (rel_tol * max(|a|, |b|) vs abs_tol). */
export function closeTo(actual: unknown, expected: unknown, atol: number, rtol = 0): boolean {
  if (expected === null) return actual === null;
  if (actual === null) return false;
  if (typeof actual === "boolean" || typeof expected === "boolean") {
    // Python equality: `True == 1` and `False == 0` (golden records bools as 0/1).
    const numeric = (value: unknown) =>
      typeof value === "boolean" ? (value ? 1 : 0) : typeof value === "number" ? value : null;
    const a = numeric(actual);
    const e = numeric(expected);
    if (a != null && e != null) return a === e;
    return actual === expected;
  }
  if (typeof expected === "number" && typeof actual === "number") {
    if (!Number.isFinite(actual) || !Number.isFinite(expected)) return actual === expected;
    const tolerance = Math.max(rtol * Math.max(Math.abs(actual), Math.abs(expected)), atol);
    return Math.abs(actual - expected) <= tolerance;
  }
  return actual === expected;
}

export function repr(value: unknown): string {
  if (value === undefined) return "undefined";
  return JSON.stringify(value);
}

export function tolText(atol: number, rtol: number): string {
  const parts: string[] = [];
  if (atol) parts.push(`atol=${atol}`);
  if (rtol) parts.push(`rtol=${rtol}`);
  return parts.length > 0 ? parts.join(", ") : "exact";
}

export interface CheckMeta {
  fixture: string;
  tool: string;
  sampleRate?: number;
}

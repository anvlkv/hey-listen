import { createStore } from "solid-js/store";
import { didYouMean } from "../../lib/nearest";
import { ANALYZERS } from "./defs";
import { analyzerById } from "./lookup";
import type { AnalyzerId } from "./types";

type ToolOptionsState = Record<string, Record<string, number>>;

/**
 * Canonical engine option keys — the camelCase names `ToolOptions` accepts in
 * `src-tauri/src/audio/analysis/types.rs`. Keep this list in step with that struct
 * and the Rust catalog's option metadata.
 */
const ENGINE_KEYS = [
  "nMels",
  "nMfcc",
  "nBands",
  "rolloffPercent",
  "yinThreshold",
  "minF0Hz",
  "maxF0Hz",
  "barLength",
  "windowMs",
  "fMinHz",
  "fMaxHz",
  "frameMs",
  "hopMs",
  "gateDb",
  "gateFloorDb",
  "hysteresisDb",
  "minNoteMs",
  "minGapMs",
  "syllableGapMs",
  "envelopePoints",
  "pitchFrameMs",
  "pitchHopMs",
  "modMinHz",
  "modMaxHz",
  "detrend",
  "minVoicedSecs",
  "topPeaks",
  "scale",
  "loudnessModel",
  "calibrationDbSpl",
  "perNote",
] as const;

/** snake_case aliases accepted at the MCP / CLI boundary (mirrors the Rust side). */
const OPTION_ALIASES: Record<string, string> = {
  n_mels: "nMels",
  n_mfcc: "nMfcc",
  n_bands: "nBands",
  rolloff_percent: "rolloffPercent",
  yin_threshold: "yinThreshold",
  min_f0_hz: "minF0Hz",
  max_f0_hz: "maxF0Hz",
  bar_length: "barLength",
  window_ms: "windowMs",
  f_min_hz: "fMinHz",
  f_max_hz: "fMaxHz",
  frame_ms: "frameMs",
  hop_ms: "hopMs",
  gate_db: "gateDb",
  gate_floor_db: "gateFloorDb",
  hysteresis_db: "hysteresisDb",
  min_note_ms: "minNoteMs",
  min_gap_ms: "minGapMs",
  syllable_gap_ms: "syllableGapMs",
  envelope_points: "envelopePoints",
  pitch_frame_ms: "pitchFrameMs",
  pitch_hop_ms: "pitchHopMs",
  mod_min_hz: "modMinHz",
  mod_max_hz: "modMaxHz",
  min_voiced_secs: "minVoicedSecs",
  top_peaks: "topPeaks",
  loudness_model: "loudnessModel",
  calibration_db_spl: "calibrationDbSpl",
  per_note: "perNote",
};

const ENGINE_KEY_SET = new Set<string>(ENGINE_KEYS);

/** Resolve a canonical camelCase engine key, accepting its snake_case alias. */
function canonicalKey(key: string): string | null {
  const canonical = OPTION_ALIASES[key] ?? key;
  return ENGINE_KEY_SET.has(canonical) ? canonical : null;
}

function initialToolOptions(): ToolOptionsState {
  const state: ToolOptionsState = {};
  for (const def of ANALYZERS) {
    const values: Record<string, number> = {};
    for (const field of def.params ?? []) values[field.key] = field.value;
    state[def.id] = values;
  }
  return state;
}

/** Per-tool option values (not shared across tools), keyed by tool id then param. */
export const [toolOptions, setToolOptions] = createStore<ToolOptionsState>(initialToolOptions());

export function setToolOption(id: AnalyzerId, key: string, value: number) {
  setToolOptions(id, key, value);
}

/** Reset every per-tool option to its default (New Project). */
export function resetToolOptions() {
  setToolOptions(initialToolOptions());
}

/**
 * Validate and canonicalize a per-tool option patch from MCP: keys must be an engine
 * option or a param the tool declares, and values must be finite numbers. Unknown
 * keys fail loudly instead of being accepted and silently ignored (M16).
 */
export function applyOptionPatch(
  id: AnalyzerId,
  patch: Record<string, unknown>,
): Record<string, number> {
  const declared = new Set((analyzerById(id).params ?? []).map((field) => field.key));
  const known = [...ENGINE_KEYS, ...declared];
  const out: Record<string, number> = {};
  for (const [rawKey, value] of Object.entries(patch)) {
    const key = canonicalKey(rawKey);
    if (key == null && !declared.has(rawKey)) {
      throw new Error(`unknown option for ${id}: ${rawKey}${didYouMean(rawKey, known)}`);
    }
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(`option ${rawKey} for ${id} must be a number`);
    }
    out[key ?? rawKey] = value;
  }
  return out;
}

/**
 * The engine option values to send with `run_analysis`: the canonical engine keys a
 * tool's store holds, with chart-display toggles (`target: "view"`) and anything
 * unknown stripped. The engine rejects unknown keys, so this boundary filter is what
 * keeps the store's display state from reaching Rust. Only engine values are read, so
 * flipping a display toggle does not re-run the analysis.
 */
export function engineOptions(
  id: AnalyzerId,
  values: Record<string, number> = toolOptions[id] ?? {},
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of Object.keys(values)) {
    const canonical = canonicalKey(key);
    if (canonical != null) out[canonical] = values[key];
  }
  return out;
}

/** A tool's engine option defaults — the compact `list_analyzers` option map. */

/**
 * Restore the per-tool store from a saved project, filling in each tool's declared
 * defaults for keys the file predates (M16 added the pitch f0 options). Unknown tool
 * ids / keys are kept so a round-trip through a newer file does not lose them.
 */
export function optionDefaults(id: AnalyzerId): Record<string, number> {
  const out: Record<string, number> = {};
  for (const field of analyzerById(id).params ?? []) {
    if (field.target !== "view") out[field.key] = field.value;
  }
  return out;
}

/**
 * A **model** option: a per-tool option that means the same thing in every tool that
 * declares it (the pitch f0 band, the perception calibration). The shared control
 * writes one value to all of them, so no schema or shared IPC field changes (D-07 / D-08).
 */
export type SharedModelOption = "minF0Hz" | "maxF0Hz" | "calibrationDbSpl";

/** Every catalog tool whose `params` declare `key`, in Sidebar order. */
export function toolsDeclaring(key: SharedModelOption): AnalyzerId[] {
  return ANALYZERS.filter((def) => (def.params ?? []).some((field) => field.key === key)).map(
    (def) => def.id,
  );
}

/** The displayed value: the first catalog tool that declares `key`, or null. */
export function sharedOptionValue(key: SharedModelOption): number | null {
  const id = toolsDeclaring(key)[0];
  if (id == null) return null;
  return toolOptions[id]?.[key] ?? null;
}

/** Write one value to every tool that declares `key` (a no-op for a tool that doesn't). */
export function fanOutOption(key: SharedModelOption, value: number): void {
  if (!Number.isFinite(value)) return;
  for (const id of toolsDeclaring(key)) setToolOptions(id, key, value);
}

export function loadToolOptions(loaded: ToolOptionsState) {
  const defaults = initialToolOptions();
  const next: ToolOptionsState = {};
  for (const def of ANALYZERS) {
    next[def.id] = { ...defaults[def.id], ...(loaded[def.id] ?? {}) };
  }
  for (const [id, values] of Object.entries(loaded)) {
    next[id] = { ...(next[id] ?? {}), ...values };
  }
  setToolOptions(next);
}

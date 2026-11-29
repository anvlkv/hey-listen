/**
 * Engine-option labels and help from the Rust analyzer detail (M44.B).
 *
 * Only **engine** options exist in the Rust catalog; the core localises their `label`
 * and `help` via Fluent. `analyzer_detail(id)` is fetched lazily the first time a tool's
 * params are shown and cached per tool; an `app:locale` change clears the cache so the
 * next read refetches in the new language. View-only params (`target: "view"`) never
 * appear here — their copy is frontend-owned (the `analyzers` i18next namespace).
 */
import { createSignal } from "solid-js";
import { invoke } from "../../lib/ipc";
import { watchLocale } from "../../lib/locale";
import type { AnalyzerId } from "./types";

/** One engine option's metadata as `analyzer_detail()` reports it. */
export interface OptionMeta {
  key: string;
  label: string;
  default: number;
  min: number;
  max: number;
  step: number;
  unit: string | null;
  help: string;
}

const [byTool, setByTool] = createSignal<Record<string, OptionMeta[]>>({});
const [loaded, setLoaded] = createSignal<Record<string, boolean>>({});

let started = false;
/** Bumped on a locale change so an in-flight fetch cannot write stale copy. */
let generation = 0;
const inflight = new Set<string>();

async function load(id: AnalyzerId): Promise<void> {
  if (loaded()[id] || inflight.has(id)) return;
  const at = generation;
  inflight.add(id);
  try {
    const detail = await invoke<{ options?: OptionMeta[] }>("analyzer_detail", { id });
    if (at !== generation) return;
    setByTool((current) => ({ ...current, [id]: detail?.options ?? [] }));
    setLoaded((current) => ({ ...current, [id]: true }));
  } catch {
    // No core or a failed call: callers fall back to the registry's English copy.
  } finally {
    inflight.delete(id);
  }
}

/** Fetch a tool's engine options once; also clears the cache on a locale change. */
export function ensureAnalyzerDetail(id: AnalyzerId): void {
  if (!started) {
    started = true;
    void watchLocale(() => {
      // Drop every cached tool so each accessor refetches in the new language.
      generation++;
      setByTool({});
      setLoaded({});
    }).catch(() => undefined);
  }
  if (!loaded()[id]) void load(id);
}

/** The cached metadata for one engine option, once its tool's detail has loaded. */
export function optionMeta(id: AnalyzerId, key: string): OptionMeta | undefined {
  ensureAnalyzerDetail(id);
  return byTool()[id]?.find((option) => option.key === key);
}

/** A localised engine-option label, else `fallback` while the detail loads. */
export function optionLabel(id: AnalyzerId, key: string, fallback: string): string {
  const label = optionMeta(id, key)?.label?.trim();
  return label ? label : fallback;
}

/** A localised engine-option help line, else `fallback` while the detail loads. */
export function optionHelp(id: AnalyzerId, key: string, fallback: string): string {
  const help = optionMeta(id, key)?.help?.trim();
  return help ? help : fallback;
}

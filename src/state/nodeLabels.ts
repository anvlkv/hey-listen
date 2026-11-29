/**
 * Localised graph node labels and parameter names (M44.C).
 *
 * A node kind's **label** and its parameters' **labels** are Rust-declared display data:
 * `src-tauri/src/audio/graph/nodes/localize.rs` resolves `node-<kind>-label` and
 * `node-param-<key>-label` (with a kind-qualified override) in the active Fluent locale,
 * and the GUI reads them over IPC. The generated `src/bindings/nodeCatalog.json` stays
 * English (it is a build artifact and the DOT vocabulary is English), so the palette and
 * the node cards use this store and fall back to the bindings until the IPC answers.
 *
 * The core exposes one kind at a time (`graph_node_detail`), so the store fetches the
 * whole catalog on first use and again on an `app:locale` change. Node `hint`s stay
 * English: they are the agent-facing description, like the DOT skeleton.
 */
import { createSignal } from "solid-js";
import { invoke } from "../lib/ipc";
import { watchLocale } from "../lib/locale";
import { NODE_KINDS } from "../lib/graph";

/** A `graph_node_detail` reply, as far as the labels are concerned. */
interface NodeDetail {
  node?: {
    label?: string | null;
    params?: { key?: string; label?: string | null }[];
  };
}

const [labels, setLabels] = createSignal<Record<string, string>>({});
const [paramLabels, setParamLabels] = createSignal<Record<string, Record<string, string>>>({});

let started = false;
/** Bumped on a locale change so a slow fetch cannot write the previous language back. */
let generation = 0;

async function refresh(): Promise<void> {
  const at = generation;
  const entries = await Promise.all(
    NODE_KINDS.map(async (def) => {
      try {
        const detail = await invoke<NodeDetail>("graph_node_detail", { kind: def.kind });
        const params: Record<string, string> = {};
        for (const param of detail?.node?.params ?? []) {
          const key = param.key?.trim();
          const label = param.label?.trim();
          if (key && label) params[key] = label;
        }
        return { kind: def.kind, label: detail?.node?.label?.trim() ?? "", params };
      } catch {
        // No core (the browser preview) or an unknown kind: keep the English fallback.
        return null;
      }
    }),
  );
  if (at !== generation) return;
  const answered = entries.filter((entry) => entry != null);
  setLabels(
    Object.fromEntries(
      answered.filter((entry) => entry.label).map((entry) => [entry.kind, entry.label]),
    ),
  );
  setParamLabels(Object.fromEntries(answered.map((entry) => [entry.kind, entry.params])));
}

/** Load the labels once and keep them in step with the locale. Safe to call repeatedly. */
export function ensureNodeLabels(): void {
  if (started) return;
  started = true;
  void watchLocale(() => {
    generation++;
    void refresh();
  }).catch(() => undefined);
  void refresh();
}

/** The localised label of a node kind (English registry fallback while loading). */
export function nodeLabel(kind: string): string {
  ensureNodeLabels();
  return labels()[kind] ?? NODE_KINDS.find((def) => def.kind === kind)?.label ?? kind;
}

/** The localised name of one of a node kind's parameters (English fallback). */
export function nodeParamLabel(kind: string, key: string, fallback: string): string {
  ensureNodeLabels();
  return paramLabels()[kind]?.[key] ?? fallback;
}

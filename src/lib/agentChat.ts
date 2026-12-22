import type { AgentEventKind } from "../bindings/AgentEventKind";
import type { AgentTranscriptItem } from "../bindings/AgentTranscriptItem";
import type { VisualizerKind } from "../bindings/VisualizerKind";
import type { JsonValue } from "../bindings/serde_json/JsonValue";
import { analyzerById, isAnalyzerId } from "../state/analyzer/lookup";
import type { AnalyzerId, AnalyzerView } from "../state/analyzer/types";
import {
  matrixResult,
  modulationResult,
  noteMetricsResult,
  rhythmResult,
  seriesPlot,
  spectrogramMatrix,
  spectrumPlot,
  waveformPlot,
} from "./analysisGraph/visualizerValue";

/** A `run_analysis` result rendered by the shared analyzer charts (M49.F follow-up). */
export type AgentAnalyzerChart = {
  tool: AnalyzerId;
  kind: VisualizerKind;
  value: JsonValue;
  summary: string;
};

/**
 * The Chat sidebar's pure transcript model (M49.F).
 *
 * Live `agent:event` stream items and a reopened session's persisted transcript both
 * reduce into one `AgentChatItem[]`, so the component renders one shape regardless of
 * where the turn came from. Keeping the reducer pure makes it unit-testable without
 * Tauri or a provider.
 */

/** One tool call's outcome, paired onto its call entry. */
export type AgentChatResult = { ok: boolean; text: string };

/** One rendered chat entry. */
export type AgentChatItem =
  | { kind: "user"; text: string }
  | { kind: "assistant"; text: string }
  | { kind: "reasoning"; text: string }
  | {
      kind: "tool";
      call: string;
      tool: string;
      arguments: JsonValue | null;
      result?: AgentChatResult;
    }
  | { kind: "error"; message: string }
  | { kind: "cancelled" };

/** Append a streaming text chunk, merging into the previous same-kind entry. */
function appendText(items: AgentChatItem[], kind: "assistant" | "reasoning", text: string) {
  if (!text) return items;
  const last = items[items.length - 1];
  if (last?.kind === kind) {
    return [...items.slice(0, -1), { ...last, text: last.text + text }];
  }
  return [...items, { kind, text }];
}

/** Pair a tool result onto its call (or append an orphan result with no arguments). */
function attachToolResult(
  items: AgentChatItem[],
  call: string,
  tool: string,
  ok: boolean,
  text: string,
): AgentChatItem[] {
  const result: AgentChatResult = { ok, text };
  for (let index = items.length - 1; index >= 0; index--) {
    const item = items[index];
    if (item.kind === "tool" && item.call === call) {
      return items.map((entry, at) => (at === index ? { ...item, result } : entry));
    }
  }
  return [...items, { kind: "tool", call, tool, arguments: null, result }];
}

/**
 * Apply one streamed agent event to a chat's entries. Usage accounting and
 * session-list refreshes are the store's job; the reducer only changes the timeline.
 */
export function reduceAgentEvent(items: AgentChatItem[], event: AgentEventKind): AgentChatItem[] {
  switch (event.type) {
    case "started":
    case "usage":
      return items;
    case "textDelta":
      return appendText(items, "assistant", event.text);
    case "reasoningDelta":
      return appendText(items, "reasoning", event.text);
    case "toolCall":
      return [
        ...items,
        { kind: "tool", call: event.call, tool: event.tool, arguments: event.arguments },
      ];
    case "toolResult":
      return attachToolResult(items, event.call, event.tool, event.ok, event.text);
    case "done": {
      let next = items;
      if (event.output.trim()) {
        const lastAssistant = next.length - 1;
        const last = next[lastAssistant];
        next =
          last?.kind === "assistant"
            ? next.map((item, index) =>
                index === lastAssistant ? { ...item, text: event.output } : item,
              )
            : [...next, { kind: "assistant", text: event.output }];
      }
      return event.cancelled ? [...next, { kind: "cancelled" }] : next;
    }
    case "error":
      return [...items, { kind: "error", message: event.message }];
  }
}

/** Turn a persisted transcript (Rust `AgentTranscriptItem[]`) into chat entries. */
export function chatFromTranscript(transcript: AgentTranscriptItem[]): AgentChatItem[] {
  let items: AgentChatItem[] = [];
  for (const entry of transcript) {
    switch (entry.type) {
      case "user":
        items = [...items, { kind: "user", text: entry.text }];
        break;
      case "assistant":
        items = [...items, { kind: "assistant", text: entry.text }];
        break;
      case "reasoning":
        items = [...items, { kind: "reasoning", text: entry.text }];
        break;
      case "toolCall":
        items = [
          ...items,
          { kind: "tool", call: entry.call, tool: entry.tool, arguments: entry.arguments },
        ];
        break;
      case "toolResult":
        items = attachToolResult(items, entry.call, entry.tool, entry.ok, entry.text);
        break;
    }
  }
  return items;
}

/** A compact one-line preview of tool arguments for a call row. */
export function compactJson(value: JsonValue | null, max = 220): string {
  if (value === null) return "";
  const text = typeof value === "string" ? value : (JSON.stringify(value) ?? "");
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
}

/** A short title derived from a user message (matches the core's session title rule). */
export function titleFromMessage(message: string, max = 60): string {
  const collapsed = message.split(/\s+/).filter(Boolean).join(" ");
  if (collapsed.length <= max) return collapsed;
  return `${collapsed.slice(0, max)}…`;
}

/** Exhaustive over `AnalyzerView`, so a new view kind must map to a chart kind. */
const VIEW_KIND: Record<AnalyzerView["kind"], VisualizerKind> = {
  waveform: "waveform",
  spectrum: "spectrum",
  spectrogram: "spectrogram",
  matrix: "matrix",
  series: "series",
  readouts: "scalar",
  rhythm: "events",
  noteMetrics: "notes",
  modulation: "modulation",
  loudness: "series",
  masking: "spectrum",
};

function asRecord(value: unknown): Record<string, JsonValue> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, JsonValue>)
    : null;
}

/**
 * Adapt a result whose field names differ from the visualizer guard's shape into one
 * the shared chart understands (loudness → series, masking → spectrum).
 */
function chartValue(viewKind: AnalyzerView["kind"], result: Record<string, JsonValue>): JsonValue {
  if (viewKind === "loudness") {
    return { times: result.times ?? [], values: result.loudnessSone ?? [] };
  }
  if (viewKind === "masking") {
    return { freqs: result.freqs ?? [], magDb: result.spectrumDb ?? [] };
  }
  return result;
}

function chartable(kind: VisualizerKind, value: JsonValue): boolean {
  switch (kind) {
    case "series":
      return seriesPlot(value) !== null;
    case "spectrum":
      return spectrumPlot(value) !== null;
    case "waveform":
      return waveformPlot(value) !== null;
    case "spectrogram":
      return spectrogramMatrix(value) !== null;
    case "matrix":
      return matrixResult(value) !== null;
    case "events":
      return rhythmResult(value) !== null;
    case "notes":
      return noteMetricsResult(value) !== null;
    case "modulation":
      return modulationResult(value) !== null;
    case "scalar":
      return true;
  }
}

/**
 * Extract a chartable analyzer result from a `run_analysis` tool result's JSON text
 * (`includeData` / full shape). Returns `null` for non-JSON, compact/summary results
 * without arrays, and unknown tools, so callers can fall back to the raw result row.
 */
export function parseAnalyzerChart(resultText: string): AgentAnalyzerChart | null {
  if (!resultText.trim().startsWith("{")) return null;
  let envelope: unknown;
  try {
    envelope = JSON.parse(resultText);
  } catch {
    return null;
  }
  const record = asRecord(envelope);
  if (!record) return null;
  const result = asRecord(record.result ?? record);
  if (!result) return null;
  const tool = result.tool;
  if (typeof tool !== "string" || !isAnalyzerId(tool)) return null;
  const viewKind = analyzerById(tool).view.kind;
  const kind = VIEW_KIND[viewKind];
  const value = chartValue(viewKind, result);
  if (!chartable(kind, value)) return null;
  const summaryRecord = asRecord(record.summary);
  const summary =
    summaryRecord && typeof summaryRecord.text === "string"
      ? summaryRecord.text
      : typeof record.text === "string"
        ? record.text
        : "";
  return { tool, kind, value, summary };
}

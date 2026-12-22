import { describe, expect, it } from "vitest";
import {
  chatFromTranscript,
  compactJson,
  parseAnalyzerChart,
  reduceAgentEvent,
  titleFromMessage,
  type AgentChatItem,
} from "../lib/agentChat";

/** A minimal usage object for events that carry one. */
const usage = {
  inputTokens: 1,
  outputTokens: 1,
  totalTokens: 2,
  requests: 1,
  toolCalls: 0,
  contextTokens: 2,
};

describe("agent chat reducer", () => {
  it("merges streamed text and reasoning chunks into one entry each", () => {
    let items: AgentChatItem[] = [];
    items = reduceAgentEvent(items, { type: "textDelta", text: "Hel" });
    items = reduceAgentEvent(items, { type: "textDelta", text: "lo" });
    items = reduceAgentEvent(items, { type: "reasoningDelta", text: "think" });
    items = reduceAgentEvent(items, { type: "reasoningDelta", text: "ing" });
    expect(items).toEqual([
      { kind: "assistant", text: "Hello" },
      { kind: "reasoning", text: "thinking" },
    ]);
  });

  it("pairs a tool result onto its call by id and keeps an orphan result", () => {
    let items: AgentChatItem[] = [];
    items = reduceAgentEvent(items, {
      type: "toolCall",
      call: "c1",
      tool: "run_analysis",
      arguments: { tool: "spectrum" },
    });
    items = reduceAgentEvent(items, {
      type: "toolResult",
      call: "c1",
      tool: "run_analysis",
      ok: true,
      text: "done",
    });
    items = reduceAgentEvent(items, {
      type: "toolResult",
      call: "c2",
      tool: "get_state",
      ok: false,
      text: "nope",
    });
    expect(items).toEqual([
      {
        kind: "tool",
        call: "c1",
        tool: "run_analysis",
        arguments: { tool: "spectrum" },
        result: { ok: true, text: "done" },
      },
      {
        kind: "tool",
        call: "c2",
        tool: "get_state",
        arguments: null,
        result: { ok: false, text: "nope" },
      },
    ]);
  });

  it("replaces the last streamed answer with the final output and marks cancellation", () => {
    let items: AgentChatItem[] = [{ kind: "assistant", text: "partial" }];
    items = reduceAgentEvent(items, { type: "done", output: "final", usage, cancelled: false });
    expect(items).toEqual([{ kind: "assistant", text: "final" }]);
    items = reduceAgentEvent(items, { type: "done", output: "", usage, cancelled: true });
    expect(items).toEqual([{ kind: "assistant", text: "final" }, { kind: "cancelled" }]);
  });

  it("appends a final answer when the provider streamed no text, and records errors", () => {
    let items: AgentChatItem[] = [];
    items = reduceAgentEvent(items, { type: "done", output: "answer", usage, cancelled: false });
    items = reduceAgentEvent(items, { type: "error", message: "rate limited" });
    expect(items).toEqual([
      { kind: "assistant", text: "answer" },
      { kind: "error", message: "rate limited" },
    ]);
  });

  it("ignores lifecycle-only events", () => {
    const items: AgentChatItem[] = [{ kind: "user", text: "hi" }];
    expect(reduceAgentEvent(items, { type: "started" })).toBe(items);
    expect(reduceAgentEvent(items, { type: "usage", usage })).toBe(items);
  });
});

describe("persisted transcripts", () => {
  it("projects transcript entries into paired chat entries", () => {
    const items = chatFromTranscript([
      { type: "user", text: "analyze" },
      { type: "toolCall", call: "c1", tool: "get_state", arguments: {} },
      { type: "toolResult", call: "c1", tool: "get_state", ok: true, text: "{}" },
      { type: "assistant", text: "done" },
    ]);
    expect(items).toEqual([
      { kind: "user", text: "analyze" },
      {
        kind: "tool",
        call: "c1",
        tool: "get_state",
        arguments: {},
        result: { ok: true, text: "{}" },
      },
      { kind: "assistant", text: "done" },
    ]);
  });

  it("compacts tool arguments and derives matching session titles", () => {
    expect(compactJson({ a: 1 }, 100)).toBe('{"a":1}');
    expect(compactJson({ long: "x".repeat(30) }, 10)).toMatch(/…$/);
    expect(compactJson(null)).toBe("");
    expect(titleFromMessage("  analyze\n the   window  ")).toBe("analyze the window");
    expect(titleFromMessage("a".repeat(70))).toHaveLength(61);
  });

  it("maps a run_analysis data envelope to the shared chart", () => {
    const text = JSON.stringify({
      summary: { tool: "spectrum", text: "peak 440 Hz" },
      result: { tool: "spectrum", freqs: [100, 440, 1000], magDb: [-40, -6, -30] },
    });
    const chart = parseAnalyzerChart(text);
    expect(chart).toMatchObject({ tool: "spectrum", kind: "spectrum", summary: "peak 440 Hz" });
    expect(parseAnalyzerChart("not json")).toBeNull();
    expect(
      parseAnalyzerChart(JSON.stringify({ result: { tool: "spectrum", freqs: [100], magDb: [] } })),
    ).toBeNull();
    // A compact/summary result (no arrays) falls back to the raw row.
    expect(
      parseAnalyzerChart(
        JSON.stringify({
          result: { tool: "spectrum", freqs: { length: 3 }, magDb: { length: 3 } },
        }),
      ),
    ).toBeNull();
  });

  it("adapts loudness and masking results to the series and spectrum guards", () => {
    const loudness = parseAnalyzerChart(
      JSON.stringify({
        result: {
          tool: "loudness",
          times: [0, 0.1, 0.2],
          loudnessSone: [1, 2, 3],
          loudnessPhon: [40, 50, 60],
        },
      }),
    );
    expect(loudness).toMatchObject({ tool: "loudness", kind: "series" });
    expect(loudness?.value).toEqual({ times: [0, 0.1, 0.2], values: [1, 2, 3] });
    const masking = parseAnalyzerChart(
      JSON.stringify({
        result: { tool: "masking", freqs: [100, 200], spectrumDb: [-20, -30] },
      }),
    );
    expect(masking).toMatchObject({ tool: "masking", kind: "spectrum" });
    expect(masking?.value).toEqual({ freqs: [100, 200], magDb: [-20, -30] });
  });
});

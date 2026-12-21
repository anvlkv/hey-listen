/**
 * V. Built-in agent end-to-end (M49 follow-up) — the real Chat/History UI and Rust agent
 * loop over the E2E-only `e2e-mock` sentinel provider (no API key, no network).
 *
 * `src-tauri/src/agent/model.rs` serves the sentinel model ids only under the `e2e`
 * Cargo feature: `e2e-mock` streams reasoning, a `get_state` call, a data-carrying
 * `run_analysis` (spectrum) call, then a final answer with usage, while
 * `e2e-mock-error` streams a provider error. The spec drives the real UI + loop, checks
 * the reasoning block, analyzer visualization, composer pickers and context/usage
 * readouts, then deletes its sessions and restores the caller's config/surface.
 */
import type { AgentConfig } from "../../src/bindings/AgentConfig";
import type { AgentSession } from "../../src/bindings/AgentSession";
import {
  SEL,
  agentChatEntryKind,
  agentSessionDeleteRow,
  agentSessionOpen,
  agentSessionRow,
} from "../support/selectors.ts";
import {
  canvasHasInk,
  click,
  count,
  dismissPopovers,
  invokeCore,
  openFixture,
  openSelect,
  pickOption,
  selectMainWindow,
  startInvokeCounts,
  takeInvokeCounts,
  textOf,
  waitFor,
  waitForApp,
} from "../support/helpers.ts";
import {
  agentEntries,
  agentToolOk,
  chooseSurfaceMode,
  deleteAgentSession,
  getAgentConfig,
  listAgentSessions,
  newAgentChat,
  openSurface,
  sendAgentMessage,
  sessionMessages,
  setAgentConfig,
  showAgentChat,
  showAgentHistory,
  waitForAgentAnswer,
  waitForAgentIdle,
} from "../support/agent.ts";

const MOCK_MODEL = "e2e-mock";
const MOCK_ERROR_MODEL = "e2e-mock-error";
const ANSWER = "Mock agent reply: project state checked and spectrum analyzed.";
const PROMPT_FIRST = "Check the project state";
const PROMPT_SECOND = "Summarize the second session";
const PROMPT_THIRD = "Reopen this persisted session";
const PROMPT_ERROR = "Trigger a provider error";
const PROMPT_RECOVERY = "Recover after the error";
const RUN_KINDS = ["user", "reasoning", "tool", "reasoning", "tool", "assistant"];

describe("V. Built-in agent over the E2E mock provider", () => {
  let originalConfig: AgentConfig;
  let firstSessionId = "";
  const created: string[] = [];

  before(async () => {
    await waitForApp();
    await selectMainWindow();
    // Deterministic start: surface Off and MCP off, then a fixture source for run_analysis.
    await invokeCore("set_mcp_config", { config: { enabled: false, port: 0 } });
    await openSurface();
    await chooseSurfaceMode("off");
    await dismissPopovers();
    await openFixture("sine440");

    originalConfig = await getAgentConfig();
    await setAgentConfig({
      ...originalConfig,
      provider: "ollama",
      model: MOCK_MODEL,
      baseUrl: null,
      workspace: null,
      follow: true,
      thinking: "off",
    });

    // Re-open the surface so the frontend re-reads the config, then enter Agent mode.
    await openSurface();
    await chooseSurfaceMode("agent");
    await dismissPopovers();
    await waitFor(
      async () =>
        (await browser.execute((sel: string) => {
          const el = document.querySelector(sel) as HTMLTextAreaElement | null;
          return !!el && !el.disabled;
        }, SEL.agentChatInput)) as boolean,
      "the agent composer stayed disabled with the mock model configured",
    );
  });

  after(async () => {
    await showAgentHistory().catch(() => {});
    for (const id of created) {
      await invokeCore("agent_cancel", { sessionId: id }).catch(() => {});
    }
    for (const id of created) {
      if ((await count(agentSessionRow(id))) > 0) {
        await click(agentSessionDeleteRow(id)).catch(() => {});
        await waitFor(
          async () => (await count(agentSessionRow(id))) === 0,
          `the session ${id} was not removed from History`,
          5000,
        ).catch(async () => {
          await deleteAgentSession(id).catch(() => {});
        });
      } else {
        await deleteAgentSession(id).catch(() => {});
      }
    }
    await setAgentConfig(originalConfig).catch(() => {});
    await openSurface().catch(() => {});
    await chooseSurfaceMode("off").catch(() => {});
    await dismissPopovers().catch(() => {});
    // Match the L6 convention: leave MCP enabled on a free port for later specs.
    await invokeCore("set_mcp_config", { config: { enabled: true, port: 0 } }).catch(() => {});
  });

  it("V1 — streams reasoning, tools, analyzer plot, answer, context and usage", async () => {
    const sessionId = await newAgentChat();
    created.push(sessionId);
    firstSessionId = sessionId;

    // Composer pickers: thinking effort is selectable and persisted.
    expect(await count(SEL.agentChatModel)).toBe(1);
    expect((await textOf(SEL.agentChatModel)).length).toBeGreaterThan(0);
    expect(await count(SEL.agentChatThinking)).toBe(1);
    await openSelect(SEL.agentChatThinking);
    await pickOption("High");
    await waitFor(
      async () => (await getAgentConfig()).thinking === "high",
      "the thinking effort did not persist",
    );

    await sendAgentMessage(PROMPT_FIRST);
    await waitForAgentAnswer(ANSWER);
    await waitFor(
      async () => (await count(SEL.agentChatUsage)) > 0,
      "the usage summary did not appear",
    );

    const entries = await agentEntries();
    expect(entries.map((entry) => entry.kind)).toEqual(RUN_KINDS);
    expect(entries[0].text).toContain(PROMPT_FIRST);
    expect(entries[1].text).toContain("Inspecting the project state");
    expect(entries[2].text).toContain("get_state");
    expect(entries[3].text).toContain("Running a short spectrum analysis");
    expect(entries[4].text).toContain("run_analysis");
    expect(entries[5].text).toContain(ANSWER);

    // Reasoning is collapsed by default.
    const reasoningOpen = (await browser.execute(
      (sel: string) =>
        Array.from(document.querySelectorAll(sel)).map((el) => (el as HTMLDetailsElement).open),
      agentChatEntryKind("reasoning"),
    )) as boolean[];
    expect(reasoningOpen).toEqual([false, false]);

    // Two successful tool rows, and the spectrum result renders through the shared chart.
    expect(await count(agentToolOk())).toBe(2);
    expect(await count(SEL.agentAnalyzerViz)).toBe(1);
    await browser.waitUntil(async () => canvasHasInk(`${SEL.agentAnalyzerViz} canvas`), {
      timeout: 30_000,
      timeoutMsg: "the analyzer thumbnail did not draw anything",
    });

    // Compact counts and remaining context tokens.
    const usage = await textOf(SEL.agentChatUsage);
    expect(usage).toContain("Context: 97.6k left");
    expect(usage).toContain("Tokens: 5.4k");
    expect(usage).toContain("Tool calls: 2");
    expect(usage).toContain("Requests: 3");

    // History lives behind the back button and shows the focused project.
    await showAgentHistory();
    await waitFor(
      async () => (await count(agentSessionRow(sessionId))) > 0,
      "the finished session did not appear in History",
    );
    const row = await textOf(agentSessionRow(sessionId));
    expect(row).toContain(PROMPT_FIRST);
    expect(row).toContain("sine440");
  });

  it("V2 — sessions persist, switch via history, reload and delete", async () => {
    expect(firstSessionId).not.toBe("");
    const firstId = firstSessionId;

    await showAgentHistory();
    await waitFor(
      async () => (await count(agentSessionRow(firstId))) > 0,
      "the first session was not listed",
    );

    const secondId = await newAgentChat();
    created.push(secondId);
    await sendAgentMessage(PROMPT_SECOND);
    await waitForAgentAnswer(ANSWER);

    await showAgentHistory();
    await waitFor(
      async () => (await count(agentSessionRow(secondId))) > 0,
      "the second session did not appear in History",
    );
    expect(await textOf(agentSessionRow(firstId))).toContain(PROMPT_FIRST);
    expect(await textOf(agentSessionRow(secondId))).toContain(PROMPT_SECOND);

    await click(agentSessionOpen(secondId));
    await waitFor(async () => {
      const entries = await agentEntries();
      return entries.some((entry) => entry.kind === "user" && entry.text.includes(PROMPT_SECOND));
    }, "switching to the second session did not show its transcript");

    await showAgentHistory();
    await click(agentSessionOpen(firstId));
    await waitFor(async () => {
      const entries = await agentEntries();
      return entries.some((entry) => entry.kind === "user" && entry.text.includes(PROMPT_FIRST));
    }, "switching back to the first session did not show its transcript");
    const reopened = await agentEntries();
    expect(reopened.map((entry) => entry.kind)).toEqual(RUN_KINDS);
    expect(reopened[2].text).toContain("get_state");
    expect(reopened[4].text).toContain("run_analysis");
    expect(reopened[5].text).toContain(ANSWER);

    // The persisted transcript has the reasoning and tool entries.
    const persisted = await sessionMessages(firstId);
    const types = persisted.map((item) => item.type);
    expect(types[0]).toBe("user");
    expect(types).toContain("reasoning");
    expect(types).toContain("toolCall");
    expect(types).toContain("toolResult");
    expect(types).toContain("assistant");
    expect(persisted.some((item) => item.type === "toolCall" && item.tool === "get_state")).toBe(
      true,
    );
    expect(persisted.some((item) => item.type === "toolCall" && item.tool === "run_analysis")).toBe(
      true,
    );
    const assistant = persisted.find((item) => item.type === "assistant");
    expect(assistant).toMatchObject({ type: "assistant", text: ANSWER });

    // A session persisted only in the core (no frontend cache) loads via History.
    const persistedSession = await invokeCore<AgentSession>("agent_new_session");
    created.push(persistedSession.id);
    await invokeCore("agent_send", { sessionId: persistedSession.id, message: PROMPT_THIRD });
    await waitFor(
      async () =>
        (await sessionMessages(persistedSession.id)).some((item) => item.type === "assistant"),
      "the direct mock run did not persist its transcript",
    );
    await showAgentHistory();
    await waitFor(
      async () => (await count(agentSessionRow(persistedSession.id))) > 0,
      "the persisted session did not appear in History",
    );
    await startInvokeCounts();
    await click(agentSessionOpen(persistedSession.id));
    await waitFor(async () => {
      const entries = await agentEntries();
      return entries.some((entry) => entry.kind === "user" && entry.text.includes(PROMPT_THIRD));
    }, "the persisted transcript did not load when the session was selected");
    await waitForAgentIdle();
    const counts = await takeInvokeCounts();
    expect(counts.agent_session_messages ?? 0).toBeGreaterThan(0);

    // Deleting a history row removes the session from the list and the core store.
    await showAgentHistory();
    await click(agentSessionDeleteRow(secondId));
    await waitFor(
      async () => (await count(agentSessionRow(secondId))) === 0,
      "the deleted session row did not disappear",
    );
    const remaining = await listAgentSessions();
    expect(remaining.some((session) => session.id === secondId)).toBe(false);
  });

  it("V3 — the model dropdown switches to the error sentinel, then recovers", async () => {
    await showAgentChat();
    await openSelect(SEL.agentChatModel);
    await waitFor(
      async () => (await count(".pop-item")) >= 2,
      "the mock model list did not load in the composer",
    );
    await pickOption(MOCK_ERROR_MODEL);
    await waitFor(
      async () => (await getAgentConfig()).model === MOCK_ERROR_MODEL,
      "the model dropdown did not switch to the error sentinel",
    );
    const sessionId = await newAgentChat();
    created.push(sessionId);

    await sendAgentMessage(PROMPT_ERROR);
    await waitFor(async () => {
      const entries = await agentEntries();
      return entries.some(
        (entry) => entry.kind === "error" && entry.text.includes("mock provider failure"),
      );
    }, "the provider error did not appear in the transcript");
    await waitForAgentIdle();
    expect((await agentEntries()).map((entry) => entry.kind)).toEqual(["user", "error"]);
    expect(await count(SEL.agentChatCancel)).toBe(0);

    // Switch back to the mock model through the same composer dropdown and recover.
    await openSelect(SEL.agentChatModel);
    await pickOption(MOCK_MODEL);
    await waitFor(
      async () => (await getAgentConfig()).model === MOCK_MODEL,
      "the model dropdown did not switch back to the mock sentinel",
    );
    await sendAgentMessage(PROMPT_RECOVERY);
    await waitForAgentAnswer(ANSWER);
    const entries = await agentEntries();
    expect(entries.map((entry) => entry.kind)).toEqual([
      "user",
      "error",
      "user",
      "reasoning",
      "tool",
      "reasoning",
      "tool",
      "assistant",
    ]);
    expect(entries[2].text).toContain(PROMPT_RECOVERY);
    expect(entries[7].text).toContain(ANSWER);
  });
});

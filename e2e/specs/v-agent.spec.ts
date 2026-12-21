/**
 * V. Built-in agent end-to-end (M49) — the real Chat/Sessions UI and Rust agent loop
 * over the E2E-only `e2e-mock` sentinel provider (no API key, no network).
 *
 * `src-tauri/src/agent/model.rs` serves the sentinel model ids only under the `e2e`
 * Cargo feature: `e2e-mock` streams a `get_state` tool call followed by a final answer
 * with usage, while `e2e-mock-error` streams a provider error. The spec drives the real
 * UI + loop, then deletes its sessions and restores the caller's config/surface.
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
  click,
  count,
  dismissPopovers,
  invokeCore,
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
  setAgentModel,
  showAgentSessions,
  waitForAgentAnswer,
  waitForAgentIdle,
} from "../support/agent.ts";

const MOCK_MODEL = "e2e-mock";
const MOCK_ERROR_MODEL = "e2e-mock-error";
const ANSWER = "Mock agent reply: project state checked.";
const PROMPT_FIRST = "Check the project state";
const PROMPT_SECOND = "Summarize the second session";
const PROMPT_THIRD = "Reopen this persisted session";
const PROMPT_ERROR = "Trigger a provider error";
const PROMPT_RECOVERY = "Recover after the error";

describe("V. Built-in agent over the E2E mock provider", () => {
  let originalConfig: AgentConfig;
  let firstSessionId = "";
  const created: string[] = [];

  before(async () => {
    await waitForApp();
    await selectMainWindow();
    // Deterministic start: surface Off and MCP off, then configure the mock provider.
    await invokeCore("set_mcp_config", { config: { enabled: false, port: 0 } });
    await openSurface();
    await chooseSurfaceMode("off");
    await dismissPopovers();

    originalConfig = await getAgentConfig();
    await setAgentConfig({
      ...originalConfig,
      provider: "ollama",
      model: MOCK_MODEL,
      baseUrl: null,
      workspace: null,
      follow: true,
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
    await showAgentSessions().catch(() => {});
    for (const id of created) {
      await invokeCore("agent_cancel", { sessionId: id }).catch(() => {});
    }
    for (const id of created) {
      if ((await count(agentSessionRow(id))) > 0) {
        await click(agentSessionDeleteRow(id)).catch(() => {});
        await waitFor(
          async () => (await count(agentSessionRow(id))) === 0,
          `the session ${id} was not removed from Sessions`,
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

  it("V1 — a mock run streams tool call/result, answer, usage, and a titled session", async () => {
    const sessionId = await newAgentChat();
    created.push(sessionId);
    firstSessionId = sessionId;

    await sendAgentMessage(PROMPT_FIRST);
    await waitForAgentAnswer(ANSWER);
    await waitFor(
      async () => (await count(SEL.agentChatUsage)) > 0,
      "the usage summary did not appear",
    );

    const entries = await agentEntries();
    expect(entries.map((entry) => entry.kind)).toEqual(["user", "tool", "assistant"]);
    expect(entries[0].text).toContain(PROMPT_FIRST);
    expect(entries[1].text).toContain("get_state");
    expect(entries[1].text).toContain("Result");
    expect(entries[2].text).toContain(ANSWER);

    // The tool row shows a successful result and the real get_state payload.
    expect(await count(agentToolOk())).toBe(1);
    const result = await textOf(`${agentChatEntryKind("tool")} .agent-tool-result pre`);
    expect(result).toContain("project");

    const usage = await textOf(SEL.agentChatUsage);
    expect(usage).toContain("Tokens: 28");
    expect(usage).toContain("Tool calls: 1");
    expect(usage).toContain("Requests: 2");

    // The session is listed in Sessions with a title derived from the prompt.
    await showAgentSessions();
    await waitFor(
      async () => (await count(agentSessionRow(sessionId))) > 0,
      "the finished session did not appear in Sessions",
    );
    expect(await textOf(agentSessionRow(sessionId))).toContain(PROMPT_FIRST);
  });

  it("V2 — sessions persist, switch via agent_session_messages, and delete", async () => {
    expect(firstSessionId).not.toBe("");
    const firstId = firstSessionId;

    await showAgentSessions();
    await waitFor(
      async () => (await count(agentSessionRow(firstId))) > 0,
      "the first session was not listed",
    );

    // A second chat gets its own title and transcript.
    const secondId = await newAgentChat();
    created.push(secondId);
    await sendAgentMessage(PROMPT_SECOND);
    await waitForAgentAnswer(ANSWER);

    await showAgentSessions();
    await waitFor(
      async () => (await count(agentSessionRow(secondId))) > 0,
      "the second session did not appear in Sessions",
    );
    expect(await textOf(agentSessionRow(firstId))).toContain(PROMPT_FIRST);
    expect(await textOf(agentSessionRow(secondId))).toContain(PROMPT_SECOND);

    // Switching rows loads the matching transcript.
    await click(agentSessionOpen(secondId));
    await waitFor(async () => {
      const entries = await agentEntries();
      return entries.some((entry) => entry.kind === "user" && entry.text.includes(PROMPT_SECOND));
    }, "switching to the second session did not show its transcript");

    await showAgentSessions();
    await click(agentSessionOpen(firstId));
    await waitFor(async () => {
      const entries = await agentEntries();
      return entries.some((entry) => entry.kind === "user" && entry.text.includes(PROMPT_FIRST));
    }, "switching back to the first session did not show its transcript");
    const reopened = await agentEntries();
    expect(reopened.map((entry) => entry.kind)).toEqual(["user", "tool", "assistant"]);
    expect(reopened[1].text).toContain("get_state");
    expect(reopened[2].text).toContain(ANSWER);

    // The persisted transcript matches the reopened entries via agent_session_messages.
    const persisted = await sessionMessages(firstId);
    expect(persisted.map((item) => item.type)).toEqual([
      "user",
      "toolCall",
      "toolResult",
      "assistant",
    ]);
    expect(persisted[0]).toMatchObject({ type: "user", text: PROMPT_FIRST });
    expect(persisted[1]).toMatchObject({ type: "toolCall", tool: "get_state" });
    const assistant = persisted.find((item) => item.type === "assistant");
    expect(assistant).toMatchObject({ type: "assistant", text: ANSWER });

    // A session whose transcript is only persisted (no frontend cache) is loaded through
    // `agent_session_messages` when its row is selected.
    const persistedSession = await invokeCore<AgentSession>("agent_new_session");
    created.push(persistedSession.id);
    await invokeCore("agent_send", { sessionId: persistedSession.id, message: PROMPT_THIRD });
    await waitFor(
      async () =>
        (await sessionMessages(persistedSession.id)).some((item) => item.type === "assistant"),
      "the direct mock run did not persist its transcript",
    );
    await showAgentSessions();
    await waitFor(
      async () => (await count(agentSessionRow(persistedSession.id))) > 0,
      "the persisted session did not appear in Sessions",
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

    // Deleting a row removes the session from the list and the core store.
    await showAgentSessions();
    await click(agentSessionDeleteRow(secondId));
    await waitFor(
      async () => (await count(agentSessionRow(secondId))) === 0,
      "the deleted session row did not disappear",
    );
    const remaining = await listAgentSessions();
    expect(remaining.some((session) => session.id === secondId)).toBe(false);
  });

  it("V3 — the error sentinel shows an error entry and sending recovers", async () => {
    await setAgentModel(MOCK_ERROR_MODEL);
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

    // The composer accepts a new prompt once the mock model is restored.
    await setAgentModel(MOCK_MODEL);
    await sendAgentMessage(PROMPT_RECOVERY);
    await waitForAgentAnswer(ANSWER);
    const entries = await agentEntries();
    expect(entries.map((entry) => entry.kind)).toEqual([
      "user",
      "error",
      "user",
      "tool",
      "assistant",
    ]);
    expect(entries[2].text).toContain(PROMPT_RECOVERY);
    expect(entries[4].text).toContain(ANSWER);
  });
});

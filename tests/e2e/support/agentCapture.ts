/**
 * Built-in agent capture scenes (M49) shared by the manual, landing and hero captures:
 * configure the E2E mock sentinel, drive a scripted Chat run, and restore the caller's
 * agent config, surface mode and session list afterwards.
 */
import { canvasHasInk } from "./analyzers.ts";
import { captureElement } from "./capture.ts";
import { count, textOf, waitFor } from "./dom.ts";
import { captureHeroShot, type HeroShot } from "./heroCapture.ts";
import { dismissPopovers } from "./popups.ts";
import { agentSessionRow, SEL } from "./selectors.ts";
import {
  AGENT_MOCK_ANSWER,
  clearAllAgentSessions,
  openSurface,
  runMockAgentChat,
  sendAgentMessage,
  newAgentChat,
  showAgentChat,
  showAgentHistory,
  startMockAgent,
  waitForAgentAnswer,
  stopMockAgent,
} from "./agent.ts";

/** Wait until the mock run's inline analysis chart has rendered and drawn ink. */
async function waitForAgentAnalysis(): Promise<void> {
  await waitFor(
    async () => (await count(SEL.agentAnalyzerViz)) > 0,
    "the agent's analysis result did not render",
  );
  await browser.waitUntil(async () => canvasHasInk(`${SEL.agentAnalyzerViz} canvas`), {
    timeout: 30_000,
    timeoutMsg: "the agent's analysis chart did not draw anything",
  });
}

/** Blur a synthetic click's focus ring so it does not frame a crop. */
async function blurActive(): Promise<void> {
  await browser.execute(() => (document.activeElement as HTMLElement | null)?.blur());
}

/** Additional meaningful History entries beside the main chat (titles come from prompts). */
const HISTORY_PROMPTS = [
  "Measure the spectral centroid across the loop",
  "Find the darkest point and pin it as an annotation",
];

/** 016 — Agent settings, the Chat rail and History for the manual chapter. */
export async function captureManualAgentShots(
  capture: (selector: string, name: string) => Promise<void>,
): Promise<void> {
  // The capture runs against the E2E binary's own profile: start from clean history so
  // the screenshot shows only this scenario's conversations.
  await clearAllAgentSessions();
  const agent = await startMockAgent();
  try {
    await openSurface();
    await waitFor(
      async () => (await count(SEL.agentWorkspace)) > 0,
      "the agent settings panel did not show its workspace",
    );
    await capture(".pop-panel", "016-settings");
    await dismissPopovers();

    await showAgentChat();
    const sessionId = await runMockAgentChat(agent);
    await waitForAgentAnalysis();
    await capture(SEL.agentChat, "016-chat");

    await showAgentChat();
    for (const prompt of HISTORY_PROMPTS) {
      const id = await newAgentChat();
      agent.sessionIds.push(id);
      await sendAgentMessage(prompt);
      await waitForAgentAnswer(AGENT_MOCK_ANSWER);
    }

    await showAgentHistory();
    const row = agentSessionRow(sessionId);
    await waitFor(
      async () => (await count(row)) > 0 && (await textOf(row)).includes("analysis-example"),
      "the agent session did not appear in History with its project name",
    );
    await capture(SEL.agentHistory, "016-history");
  } finally {
    await stopMockAgent(agent);
  }
}

/** The landing page's `agent-chat` image: the Chat rail with an agent answer. */
export async function captureLandingAgentChat(file: string, maxWidth: number): Promise<void> {
  const agent = await startMockAgent();
  try {
    await runMockAgentChat(agent);
    await waitForAgentAnalysis();
    await blurActive();
    await captureElement(SEL.agentChat, file, maxWidth);
  } finally {
    await stopMockAgent(agent);
  }
}

/** The hero film's agent scene: the Chat rail answering over the mock model. */
export async function captureHeroAgentShot(dir: string): Promise<HeroShot> {
  const agent = await startMockAgent();
  try {
    await runMockAgentChat(agent);
    await waitForAgentAnalysis();
    return await captureHeroShot(dir, {
      id: "10b-agent-chat",
      theme: "dark",
      note: "Built-in agent: the Chat rail answers where the loop is brightest, with compact tool rows and the spectral-centroid chart.",
      seconds: 2.2,
      cursor: { selector: SEL.agentChat, fx: 0.5, fy: 0.45 },
      extraRects: {
        "agent.chat": SEL.agentChat,
        "agent.usage": SEL.agentChatUsage,
        "agent.viz": SEL.agentAnalyzerViz,
        sidebar: SEL.sidebar,
        workbench: SEL.workbench,
      },
    });
  } finally {
    await stopMockAgent(agent);
  }
}

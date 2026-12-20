/**
 * L. AI surface + MCP control (M9 follow-up, M49.F) — the Toolbar **AI** popover.
 *
 * The three-state surface switch (Off / MCP / Agent) replaces the old MCP on/off
 * popover. The popover is a view over the core-owned MCP settings
 * (`get_mcp_status` / `set_mcp_config`) plus the Agent pane; these tests drive the
 * real UI and assert the resulting state. The MCP protocol itself is covered by
 * `k-mcp.spec.ts`.
 *
 * The clipboard *write* is exercised but not asserted beyond the button's own
 * confirmation (the OS clipboard is environment-dependent, especially headless CI).
 */
import { createServer, type AddressInfo } from "node:net";
import { SEL } from "../support/selectors.ts";
import {
  click,
  count,
  dismissPopovers,
  invokeCore,
  selectMainWindow,
  textOf,
  waitFor,
  waitForApp,
} from "../support/helpers.ts";

/** Open the AI surface popover (and wait for its panel). */
async function openSurface(): Promise<void> {
  await dismissPopovers();
  await click(SEL.toolbarSurface);
  await waitFor(async () => (await count(".pop-panel")) > 0, "the surface popover did not open");
}

/** Select one surface mode (Off / MCP / Agent). */
async function chooseMode(mode: "off" | "mcp" | "agent"): Promise<void> {
  await click(`[data-testid="surface.mode.${mode}"]`);
}

/** Whether the core's MCP server is enabled (read through the real command). */
async function mcpEnabled(): Promise<boolean> {
  const status = await invokeCore<{ enabled: boolean }>("get_mcp_status");
  return status.enabled;
}

/** Set the port field and commit it (Enter blurs, which applies the value). */
async function setPort(port: number): Promise<void> {
  const input = await $(SEL.mcpPort);
  await input.clearValue();
  await input.setValue(String(port));
  await browser.keys("Enter");
}

describe("L. AI surface and MCP control", () => {
  before(async () => {
    await waitForApp();
    await selectMainWindow();
    // Deterministic starting point: surface Off and MCP off on a free port.
    await invokeCore("set_mcp_config", { config: { enabled: false, port: 0 } });
    await openSurface();
    await chooseMode("off");
    await dismissPopovers();
  });

  it("L1 — the MCP mode renders the controls and a client snippet", async () => {
    await openSurface();
    await chooseMode("mcp");
    await (await $(SEL.mcpPort)).waitForExist();

    const snippet = await textOf(SEL.mcpSnippet);
    expect(snippet).toContain("mcpServers");
    expect(snippet).toContain("hey-listen");
    expect(snippet).toContain("command");
    // The default entry is the bridge (reaches the running app), not the headless CLI.
    expect(snippet).toContain("heylisten-mcp");
    expect(snippet).not.toContain("--mcp");

    // The CLI entry is the headless server (`--mcp`).
    await click(SEL.mcpEntryCli);
    const cliSnippet = await textOf(SEL.mcpSnippet);
    expect(cliSnippet).toContain("hey-listen-cli");
    expect(cliSnippet).toContain("--mcp");
  });

  it("L2 — the surface switch drives the MCP server, and the status line follows", async () => {
    await openSurface();
    await chooseMode("mcp");
    await waitFor(async () => mcpEnabled(), "MCP did not turn on");
    await waitFor(
      async () => (await textOf(SEL.mcpStatus)).includes("listening on 127.0.0.1:"),
      "the status did not show a listening endpoint",
    );

    await chooseMode("off");
    await waitFor(async () => !(await mcpEnabled()), "MCP did not turn off when switching Off");

    await chooseMode("mcp");
    await waitFor(async () => mcpEnabled(), "MCP did not turn back on");
    await waitFor(
      async () => (await textOf(SEL.mcpStatus)).includes("listening on 127.0.0.1:"),
      "the status did not return to listening",
    );
  });

  it("L3 — the port input reconfigures the endpoint", async () => {
    await openSurface();
    await chooseMode("mcp");
    await waitFor(
      async () => (await count(SEL.mcpStatus)) > 0,
      "the MCP status line did not appear",
    );
    // A specific, likely-free high port; the endpoint should adopt it.
    await setPort(47219);
    await waitFor(
      async () => (await textOf(SEL.mcpStatus)).includes("127.0.0.1:47219"),
      "the endpoint did not move to the chosen port",
    );
    expect(await count(SEL.mcpWarning)).toBe(0);
  });

  it("L4 — a busy port falls back and the popover shows the note", async () => {
    // Hold a port from the test process, then ask the app to use it.
    const blocker = createServer();
    const busy = await new Promise<number>((resolve) => {
      blocker.listen(0, "127.0.0.1", () => resolve((blocker.address() as AddressInfo).port));
    });

    try {
      await openSurface();
      await chooseMode("mcp");
      await waitFor(
        async () => (await count(SEL.mcpPort)) > 0,
        "the MCP port input did not appear",
      );
      await setPort(busy);

      await waitFor(async () => (await count(SEL.mcpWarning)) > 0, "no port-in-use note appeared");
      // The server still came up — on a different port than the busy one.
      const status = await textOf(SEL.mcpStatus);
      expect(status).toContain("listening on 127.0.0.1:");
      expect(status).not.toContain(`:${busy}`);
    } finally {
      blocker.close();
    }
  });

  it("L5 — Copy confirms without breaking the panel", async () => {
    await openSurface();
    await chooseMode("mcp");
    await waitFor(async () => (await count(SEL.mcpCopy)) > 0, "the copy button did not appear");
    await click(SEL.mcpCopy);
    // The button flips to "Copied" briefly; the panel stays open either way.
    await browser
      .waitUntil(async () => (await textOf(SEL.mcpCopy)).includes("Copied"), {
        timeout: 2000,
        timeoutMsg: "the copy confirmation did not appear",
      })
      .catch(() => {
        // The OS clipboard can be unavailable (headless CI); the write is best-effort.
      });
    expect(await count(".pop-panel")).toBeGreaterThan(0);
  });

  it("L6 — Agent mode opens the Chat/Sessions rails and agent settings", async () => {
    await openSurface();
    await chooseMode("agent");
    await waitFor(
      async () => (await count(SEL.activityChat)) > 0,
      "the Chat activity tab did not appear in Agent mode",
    );
    expect(await count(SEL.activitySessions)).toBe(1);
    await waitFor(
      async () => (await count(SEL.agentChat)) > 0,
      "the Chat rail did not open in Agent mode",
    );
    expect(await count(SEL.agentProvider)).toBeGreaterThan(0);
    expect(await count(SEL.agentWorkspace)).toBeGreaterThan(0);

    await click(SEL.activitySessions);
    await waitFor(
      async () => (await count(SEL.agentSessions)) > 0,
      "the Sessions rail did not open",
    );

    await openSurface();
    await chooseMode("off");
    await waitFor(
      async () => (await count(SEL.activityChat)) === 0,
      "the Chat tab did not hide when leaving Agent mode",
    );

    // Leave MCP enabled on a free port for any later spec.
    await invokeCore("set_mcp_config", { config: { enabled: true, port: 0 } });
  });
});

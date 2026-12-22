import type { DockviewApi } from "dockview";
import { expect, it } from "vitest";
import type { Backend } from "../bindings/Backend";
import { setInvokeOverride, type InvokeHandler } from "../lib/ipc";
import { followsView } from "../state/mcp/context";
import { openTool } from "../state/openTool";
import { setDockApi } from "../state/dockApi";
import type { ToolId } from "../state/tools";

/** The only core call `openTool` makes is `focus_popout`; answer "not popped out". */
const notPoppedOut: InvokeHandler = async () => false as never;

/**
 * Unit checks for the three-backend dispatch gate (M49.B).
 *
 * `followsView` is the one place the view-following gate is decided. `openTool`'s
 * `focus: false` (the silent-live path) must still add the tab while leaving focus —
 * and any popped-out window — alone.
 */

it("follows the UI only in the live-visible backend", () => {
  const backends: Backend[] = ["live-visible", "silent-live", "detached"];
  expect(backends.filter(followsView)).toEqual(["live-visible"]);
});

interface FakePanel {
  id: string;
  active: number;
}

function fakeDock() {
  const added: { id: string; inactive?: boolean }[] = [];
  const panels = new Map<string, FakePanel>();
  const grid = { id: "grid", api: { location: { type: "grid" } } };
  const api = {
    groups: [grid],
    getPanel: (id: string) => {
      const panel = panels.get(id);
      return panel
        ? {
            api: {
              setActive: () => {
                panel.active += 1;
              },
            },
          }
        : undefined;
    },
    addPanel: (options: { id: string; inactive?: boolean }) => {
      panels.set(options.id, { id: options.id, active: 0 });
      added.push(options);
    },
    addGroup: () => ({ id: "fresh" }),
  };
  return { api: api as unknown as DockviewApi, added, panels };
}

it("silent-live opens a tab without focusing it", async () => {
  setInvokeOverride(notPoppedOut);
  try {
    const { api, added } = fakeDock();
    setDockApi(api);
    await openTool("spectrum" as ToolId, undefined, { focus: false });
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ id: "spectrum", inactive: true });

    // An already-open tab is not re-activated by a silent call.
    await openTool("spectrum" as ToolId, undefined, { focus: false });
    expect(added).toHaveLength(1);

    // Visible following focuses the existing tab instead.
    await openTool("spectrum" as ToolId);
    expect(added).toHaveLength(1);
  } finally {
    setDockApi(null);
    setInvokeOverride(null);
  }
});

it("a visible open adds the tab active", async () => {
  setInvokeOverride(notPoppedOut);
  try {
    const { api, added } = fakeDock();
    setDockApi(api);
    await openTool("filter" as ToolId);
    expect(added).toHaveLength(1);
    expect(added[0].inactive).toBe(false);
  } finally {
    setDockApi(null);
    setInvokeOverride(null);
  }
});

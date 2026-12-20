import type { DockviewApi, DockviewGroupPanel } from "dockview";
import { invoke } from "../lib/ipc";
import { dockApi } from "./dockApi";
import { poppedViews } from "./popout";
import { toolById, type ToolId } from "./tools";

/**
 * Opening and focusing Workbench tabs.
 *
 * Split out of `workbench.ts` for the source-size budget (M49.B): the placement types,
 * `openTool`, and the main-grid insertion. The view-following gate lives here — a
 * silent-live call opens the tab without focusing it or raising a popout.
 */

/**
 * Where a new tab goes: dockview's directions. `within` adds a tab to the group (the
 * default); the other four split that group and put the tab on that side of it.
 */
export const TOOL_DIRECTIONS = ["within", "left", "right", "above", "below"] as const;
export type ToolDirection = (typeof TOOL_DIRECTIONS)[number];

export function isToolDirection(value: unknown): value is ToolDirection {
  return typeof value === "string" && (TOOL_DIRECTIONS as readonly string[]).includes(value);
}

/** `open_tool`'s optional placement: dockview's `position`, addressed from the Workbench. */
export interface ToolPosition {
  /** A group id (`get_state.workbench.groups`), or a tool id open in that group. */
  referenceGroup?: string;
  /** `within` (default) adds a tab; the others split the group and place the tab there. */
  direction?: ToolDirection;
}

/** Options for [`openTool`]. */
export interface OpenToolOptions {
  /**
   * Focus an existing tab and raise a popped-out view (default true). The silent-live
   * backend passes false (M49.B): the tab still opens, but the user is not made to watch.
   */
  focus?: boolean;
}

/** Open a tool's tab, or focus it if it is already open (no duplicate tabs). */
export async function openTool(id: ToolId, position?: ToolPosition, options?: OpenToolOptions) {
  const focus = options?.focus ?? true;
  const api = dockApi();
  if (!api) return;
  const existing = api.getPanel(id);
  if (existing) {
    if (focus) existing.api.setActive();
    return;
  }
  if (!focus) {
    // A popped-out view is already open in its own window; a silent call must neither
    // raise it nor open a duplicate tab here.
    if (poppedViews().includes(id)) return;
  } else {
    // A popped-out tool lives in its own window: selecting it must raise that window
    // instead of opening a duplicate tab here (no duplicate analyzer tabs).
    const raised = await invoke<boolean>("focus_popout", { view: id }).catch(() => false);
    if (raised) return;
  }
  // New tools always open in the **main** window, even when a popout is focused.
  addToMainGrid(api, id, toolById(id).title, position, focus);
}

/** Add a tool to the main window's grid — never into a popped-out group. */
export function addToMainGrid(
  api: DockviewApi,
  id: string,
  title: string,
  position?: ToolPosition,
  focus = true,
) {
  const reference = position?.referenceGroup
    ? requireGroup(api, position.referenceGroup)
    : mainGridGroup(api);
  const inactive = !focus;
  if (reference) {
    api.addPanel({
      id,
      component: id,
      title,
      position: { referenceGroup: reference, direction: position?.direction ?? "within" },
      inactive,
    });
  } else {
    // Every group is popped out (or the grid is empty): create a fresh one.
    const group = api.addGroup();
    api.addPanel({
      id,
      component: id,
      title,
      position: { referenceGroup: group, direction: "within" },
      inactive,
    });
  }
}

/** The group a tab joins when the caller names none: the first one in the grid. */
function mainGridGroup(api: DockviewApi): DockviewGroupPanel | undefined {
  return api.groups.find((group) => group.api.location.type === "grid");
}

/**
 * Resolve a placement's `referenceGroup`: a group id, or the id of a tool open in that
 * group (agents know tools, not dockview's generated group ids). An unknown value is an
 * error — falling back would put the tab somewhere the caller did not ask for.
 */
function requireGroup(api: DockviewApi, referenceGroup: string): DockviewGroupPanel {
  const group =
    api.groups.find((candidate) => candidate.id === referenceGroup) ??
    api.getPanel(referenceGroup)?.group;
  if (!group) {
    throw new Error(
      `unknown referenceGroup: ${referenceGroup} (a group id from get_state.workbench.groups, or an open tool id)`,
    );
  }
  return group;
}

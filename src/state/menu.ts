import { invoke } from "../lib/ipc";
import { listenThisWindow } from "../lib/windowEvents";
import { translate } from "../lib/i18nT";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { createSignal } from "solid-js";
import { openPath } from "./source";
import { checkForUpdates } from "./update";
import { chooseCompareReference, showCompareNotice } from "./compare/picker";
import { focusedAnalyzer } from "./workbench";
import {
  dirty,
  isEmptyProject,
  isProjectFile,
  loadProject,
  newProject,
  openAdjacentProject,
  openProject,
  projectPath,
  saveProject,
  saveProjectAs,
} from "./project";
import { flushProjectPush } from "./project/push";

/**
 * Native menu + OS file-open wiring (M6).
 *
 * The Rust menu (`src-tauri/src/menu.rs`) emits `app:menu` with a File action id;
 * file associations deliver `.heyl` (and audio) paths through `app:open-project`
 * (a running app) or `take_pending_open_paths` (a request that arrived before the
 * frontend listened, e.g. launching by double-clicking a project). A `.heyl` path
 * loads that project; any other supported audio path opens as a new project with
 * the file as its source.
 */

/** Paths already handled, so a launch request is not loaded twice. */
const handled = new Set<string>();

/**
 * Whether the in-app **About** dialog is open. Opened from the Toolbar's
 * `circle-question` button and from the native Help → About menu item (which emits
 * the `about` action on `app:menu`); rendered by `App`.
 */
export const [aboutOpen, setAboutOpen] = createSignal(false);

/**
 * Whether the **Command Line Tool** dialog is open. Opened from the native
 * Help → Install Command Line Tool… item (the `installCliTool` action); rendered by
 * `App`.
 */
export const [cliToolOpen, setCliToolOpen] = createSignal(false);

/**
 * Confirm discarding unsaved work before replacing the project; `true` when it is
 * safe to proceed (nothing is dirty, the project is empty, or the user chose to
 * discard).
 *
 * The core owns the answer: the state on screen is
 * pushed first, so an edit made a moment ago is part of what the guard asks about rather
 * than arriving after the check.
 */
async function confirmDiscard(): Promise<boolean> {
  await flushProjectPush();
  const unsaved = await invoke<boolean>("is_dirty").catch(() => dirty());
  if (!unsaved || (await isEmptyProject())) return true;
  return invoke<boolean>("confirm", {
    message: translate("projects", "confirm.discardMessage"),
    title: translate("projects", "confirm.discardTitle"),
  });
}

/**
 * Serialize project-replacing actions.
 *
 * Menu actions are fire-and-forget events, so a second action can arrive while the
 * first is still awaiting the core — e.g. File → New followed immediately by File → Open
 * (the capture and tests do exactly that). Interleaving their async resets lets the
 * older action clear the project the newer one just loaded, so queue behind the previous
 * one instead.
 */
let projectAction: Promise<void> = Promise.resolve();

function serializeProjectAction(run: () => Promise<void>): Promise<void> {
  const next = projectAction.then(run);
  // A failed action must not poison the queue for the next one.
  projectAction = next.catch(() => {});
  return next;
}

/** Run a project-replacing action, first confirming any unsaved work. */
function guarded(action: () => Promise<void>): Promise<void> {
  return serializeProjectAction(async () => {
    if (await confirmDiscard()) await action();
  });
}

/**
 * Step to the previous/next project in the current project's folder (File → Previous /
 * Next Project and the toolbar's arrows), behind the same unsaved-work guard as the
 * other project-replacing actions.
 */
export async function stepProject(direction: -1 | 1): Promise<void> {
  await guarded(() => openAdjacentProject(direction));
}

/** Claim any OS/file-association paths the core is holding and open them. */
async function drainOpenPaths(): Promise<void> {
  try {
    await openPaths(await invoke<string[]>("take_pending_open_paths"));
  } catch (err) {
    console.error("could not take the pending open paths", err);
  }
}

/**
 * Open dropped/launched paths: a `.heyl` file loads that project, any other path
 * opens as a fresh project with the file as its source. Shared with drag-and-drop so
 * a dropped project file follows the same discard guard as File → Open.
 */
export async function openPaths(paths: string[]) {
  const pending = paths.filter((path) => !handled.has(path) && path !== projectPath());
  if (pending.length === 0) return;
  if (!(await confirmDiscard())) return;
  for (const path of pending) {
    // Only a **successful** load is marked handled: a file that moved, was corrupt, or
    // failed to decode must be retried by the next drop / OS-open, not ignored until
    // restart.
    if (isProjectFile(path)) {
      if (await loadProject(path)) handled.add(path);
    } else {
      // A supported audio file opens as a fresh project with it as the source.
      await newProject();
      if (await openPath(path)) handled.add(path);
    }
  }
}

/** Subscribe to native menu actions and OS file-open requests. */
export async function initMenu() {
  try {
    await listenThisWindow<string>("app:menu", (event) => {
      switch (event.payload) {
        case "new":
          void guarded(newProject);
          break;
        case "newWindow":
          // A new window is an independent project (one window = one project); the
          // current window is untouched, so no unsaved-work guard is needed.
          void invoke("open_project_window").catch((err) =>
            console.error("could not open a new window", err),
          );
          break;
        case "open":
          void guarded(openProject);
          break;
        case "previousProject":
          void stepProject(-1);
          break;
        case "nextProject":
          void stepProject(1);
          break;
        case "save":
          void saveProject();
          break;
        case "saveAs":
          void saveProjectAs();
          break;
        case "about":
          setAboutOpen(true);
          break;
        case "installCliTool":
          // Help → Install Command Line Tool… opens the dialog, which reads the real
          // install state and offers Install / Update / Repair / Uninstall.
          setCliToolOpen(true);
          break;
        case "checkForUpdates":
          // Help → Check for Updates… opens the About dialog (its Updates section shows
          // the result) and starts a check.
          setAboutOpen(true);
          void checkForUpdates();
          break;
        case "compare": {
          // Analysis → Compare with… acts on the focused analyzer tab; with none, a
          // transient hint instead of a dialog (M25).
          const tool = focusedAnalyzer();
          if (!tool) {
            showCompareNotice(translate("errors", "compare.focusAnalyzer"));
            break;
          }
          void chooseCompareReference(tool);
          break;
        }
      }
    });

    // Warn before closing the window while there is unsaved work. The close is always
    // routed through `close_window` (Rust): the JS `onCloseRequested` helper would
    // otherwise call `destroy()` itself, which needs a window permission we do not hold.
    await getCurrentWindow().onCloseRequested(async (event) => {
      event.preventDefault();
      if (!(await confirmDiscard())) return;
      void invoke("close_window").catch(() => {});
    });

    await listenThisWindow<string[]>("app:open-project", (event) => {
      void openPaths(event.payload);
    });

    // The core keeps a request queued until a frontend claims it: an OS-open can arrive
    // after this window's startup drain yet before (or while) its listener is live, and
    // the Rust delivery is a fire-and-forget emit. Re-claim on activation (double-clicking
    // a project in Finder activates the app), so a request can never be lost.
    await getCurrentWindow().onFocusChanged(({ payload: focused }) => {
      if (focused) void drainOpenPaths();
    });

    // Files requested before this listener existed (command line / macOS open event).
    await drainOpenPaths();
    // A window created at a specific project (the compare view's "Open reference",
    // M25.D) drains its path once, after the global launch queue.
    const own = await invoke<string | null>("take_window_open_path");
    if (own) await openPaths([own]);
  } catch (err) {
    console.error("could not initialise the app menu", err);
  }
}

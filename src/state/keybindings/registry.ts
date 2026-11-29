import {
  pause,
  playWindow,
  resume,
  returnToStart,
  seek,
  setTransportLoop,
  stop,
  transportLoop,
  transportPosition,
  transportStatus,
} from "../../audio/preview";
import { toggleTransportFollow } from "../../audio/transportFollow";
import { nudgeStep } from "../../components/timeline/announce";
import { invoke } from "../../lib/ipc";
import { translate } from "../../lib/i18nT";
import {
  analyzeAnnotation,
  annotations,
  createAnnotation,
  defaultAnnotationTool,
  deleteAnnotation,
  selectNextAnnotation,
  selectPreviousAnnotation,
  selectedAnnotationId,
  setEditingAnnotationId,
} from "../annotations";
import { sidebarOpen } from "../activityBar";
import { canRedo, canUndo } from "../project/push";
import { toggleAnnotationsPanel } from "../settings";
import { focusAnalyzerSearch } from "../sidebarSearch";
import { source } from "../source";
import { renderSynth, rendering } from "../synth";
import { setWindowEnd, setWindowStart, viewEnd, viewStart } from "../timeline";
import { fitAll, zoomIn, zoomOut, zoomToWindow } from "../timelineView";
import { announcePlayhead } from "../timelineAnnounce";
import { nextWindow, previousWindow } from "../windowHistory";
import { cycleWorkbenchTab, openTool, openTools } from "../workbench";
import { openCommandPalette, openShortcutsWindow } from "./dialogs";
import type { CommandCategory, CommandDef, CommandId } from "./types";

/**
 * The command registry.
 *
 * Each command is declared once here; the dispatcher reads its binding from the store
 * (`DEFAULT_BINDINGS` merged with user overrides), so bindings are never duplicated in
 * this file. Commands call store/action functions rather than components, so the registry
 * stays testable without the shell.
 *
 * A title and category label are **derived from the typed id** through the getters in
 * [`command`], never restated here: `projects.commands.<id>.title` and
 * `projects.commands.categories.<categoryId>`. That is what lets the palette (which
 * M44.B left on the English `title`) and the shortcuts sheet localise both.
 */

/** Whether a source is open; every transport and timeline command needs one. */
const hasSource = () => source() != null;

/** Whether an annotation is selected; the annotation-scope commands need one. */
const hasSelection = () => selectedAnnotationId() != null;

/** The catalogue key for a command id (its dots become underscores for i18next). */
function titleKey(id: CommandId): string {
  return `commands.${id.split(".").join("_")}.title`;
}

/** One command with its display strings derived from the typed ids. */
function command(
  def: Omit<CommandDef, "title" | "category"> & { categoryId: CommandCategory },
): CommandDef {
  const { categoryId } = def;
  return {
    ...def,
    get title() {
      return translate("projects", titleKey(def.id));
    },
    get category() {
      return translate("projects", `commands.categories.${categoryId}`);
    },
  };
}

/** Seek by `steps` nudge steps (1% of the visible span each), then announce. */
function seekSteps(steps: number) {
  seek(transportPosition() + nudgeStep(viewEnd() - viewStart()) * steps);
  announcePlayhead();
}

/** Seek by `frames` sample frames (negative seeks back), then announce. */
function seekFrames(frames: number) {
  seek(transportPosition() + frames / (source()?.sampleRate ?? 1));
  announcePlayhead();
}

/** A history step: enabled only when the core has somewhere to step. */
function historyStep(id: "undo" | "redo", enabled: () => boolean): CommandDef {
  return command({
    id,
    categoryId: "App",
    scope: "global",
    when: enabled,
    run: () => void invoke(id).catch((err) => console.error(`could not run ${id}`, err)),
    allowInInput: false,
    allowRepeat: false,
  });
}

/** Optional overrides for a transport command. */
interface TransportOptions {
  when?: () => boolean;
  allowRepeat?: boolean;
}

/** A `global`, source-gated transport command. */
function transport(id: CommandId, run: () => void, options: TransportOptions = {}): CommandDef {
  return command({
    id,
    categoryId: "Transport",
    scope: "global",
    when: options.when ?? hasSource,
    run,
    allowRepeat: options.allowRepeat ?? false,
  });
}

/** A `global`, source-gated timeline (view) command. */
function timelineCommand(id: CommandId, run: () => void): CommandDef {
  return command({ id, categoryId: "Timeline", scope: "global", when: hasSource, run });
}

/** An `annotations`-scope command that acts on the selected annotation. */
function annotationCommand(id: CommandId, run: () => void): CommandDef {
  return command({ id, categoryId: "Annotations", scope: "annotations", when: hasSelection, run });
}

/** A `global` navigate command. */
function navigate(id: CommandId, run: () => void): CommandDef {
  return command({ id, categoryId: "Navigate", scope: "global", run });
}

/** The nine "activate Workbench tab N" ids, in tab order. */
const ACTIVATE_TAB_IDS = [
  "navigate.activateWorkbenchTab1",
  "navigate.activateWorkbenchTab2",
  "navigate.activateWorkbenchTab3",
  "navigate.activateWorkbenchTab4",
  "navigate.activateWorkbenchTab5",
  "navigate.activateWorkbenchTab6",
  "navigate.activateWorkbenchTab7",
  "navigate.activateWorkbenchTab8",
  "navigate.activateWorkbenchTab9",
] as const satisfies readonly CommandId[];

/** Activate the Workbench tab at `index` (0-based) when one is open there. */
function activateWorkbenchTab(id: CommandId, index: number): CommandDef {
  return navigate(id, () => {
    const target = openTools()[index];
    if (target) void openTool(target);
  });
}

export const COMMANDS: CommandDef[] = [
  historyStep("undo", canUndo),
  historyStep("redo", canRedo),

  transport("transport.playPause", () => {
    const status = transportStatus();
    if (status === "playing") pause();
    else if (status === "paused") resume();
    else playWindow();
  }),
  transport("transport.stop", () => stop()),
  transport("transport.loop", () => setTransportLoop(!transportLoop())),
  transport("transport.seekBack", () => seekSteps(-1), { allowRepeat: true }),
  transport("transport.seekForward", () => seekSteps(1), { allowRepeat: true }),
  transport("transport.seekBack10x", () => seekSteps(-10), { allowRepeat: true }),
  transport("transport.seekForward10x", () => seekSteps(10), { allowRepeat: true }),
  transport("transport.seekFrameBack", () => seekFrames(-1), { allowRepeat: true }),
  transport("transport.seekFrameForward", () => seekFrames(1), { allowRepeat: true }),
  transport("transport.returnToStart", () => {
    returnToStart();
    announcePlayhead();
  }),
  transport("transport.jumpToEnd", () => {
    seek(source()?.duration ?? 0);
    announcePlayhead();
  }),
  transport("transport.windowPrevious", () => previousWindow()),
  transport("transport.windowNext", () => nextWindow()),
  transport("transport.setWindowStartHere", () => setWindowStart(transportPosition())),
  transport("transport.setWindowEndHere", () => setWindowEnd(transportPosition())),
  transport("transport.followPlayhead", () => toggleTransportFollow()),

  timelineCommand("timeline.zoomToWindow", () => zoomToWindow()),
  timelineCommand("timeline.fitAll", () => fitAll()),
  timelineCommand("timeline.zoomIn", () => zoomIn()),
  timelineCommand("timeline.zoomOut", () => zoomOut()),

  command({
    id: "annotations.addAtPlayhead",
    categoryId: "Annotations",
    scope: "global",
    when: hasSource,
    run: () => {
      createAnnotation({ timeSecs: transportPosition(), tool: defaultAnnotationTool() });
    },
  }),
  command({
    id: "annotations.togglePanel",
    categoryId: "Annotations",
    scope: "global",
    run: () => toggleAnnotationsPanel(),
  }),
  annotationCommand("annotations.analyzeSelected", () => {
    const id = selectedAnnotationId();
    if (id) analyzeAnnotation(id);
  }),
  annotationCommand("annotations.editSelected", () => {
    const id = selectedAnnotationId();
    if (id) setEditingAnnotationId(id);
  }),
  annotationCommand("annotations.deleteSelected", () => {
    const id = selectedAnnotationId();
    if (id) deleteAnnotation(id);
  }),

  command({
    id: "navigate.commandPalette",
    categoryId: "Navigate",
    scope: "global",
    allowInInput: true,
    run: () => openCommandPalette(),
  }),
  navigate("navigate.keyboardShortcuts", () => openShortcutsWindow()),
  command({
    id: "navigate.nextRegion",
    categoryId: "Navigate",
    scope: "global",
    when: () => annotations().length > 0,
    run: () => selectNextAnnotation(),
  }),
  command({
    id: "navigate.previousRegion",
    categoryId: "Navigate",
    scope: "global",
    when: () => annotations().length > 0,
    run: () => selectPreviousAnnotation(),
  }),
  command({
    id: "navigate.focusAnalyzerSearch",
    categoryId: "Navigate",
    scope: "global",
    when: () => sidebarOpen(),
    run: () => focusAnalyzerSearch(),
  }),
  navigate("navigate.nextWorkbenchTab", () => cycleWorkbenchTab(1)),
  navigate("navigate.previousWorkbenchTab", () => cycleWorkbenchTab(-1)),
  ...ACTIVATE_TAB_IDS.map((id, index) => activateWorkbenchTab(id, index)),

  command({
    id: "graph.renderSynth",
    categoryId: "Graph",
    scope: "graph",
    when: () => !rendering(),
    run: () => void renderSynth(5),
  }),
];

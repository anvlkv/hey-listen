import type { McpTool } from "../../bindings/McpTool";
import { deepClone } from "../../lib/clone";
import { invoke } from "../../lib/ipc";
import { exportAllOpenAnalyses, exportAnalysis, exportChart } from "../../lib/export";
import { playRegion, playWindow, stop as stopTransport } from "../../audio/preview";
import { previewSpeed } from "../../audio/transportSpeed";
import { applySharedParams, sharedParams, type SharedParamsDto } from "../analysis";
import {
  analyzerById,
  applyOptionPatch,
  isAnalyzerId,
  setToolOption,
  toolOptions,
  type AnalyzerId,
} from "../analyzer";
import {
  applyGain,
  recording,
  setChoice,
  setDeviceId,
  setMixMicDeviceId,
  setMixSystemDeviceId,
  setTargetPid,
  startCapture,
  stopCapture,
  type SourceChoice,
} from "../capture";
import { loadSpec } from "../graph";
import * as graphs from "./graphs";
import {
  createAnnotation,
  deleteAnnotation,
  selectedAnnotationId,
  annotationById,
  annotationsSorted,
  setSelectedAnnotation,
  updateAnnotation,
  type AnnotationPatch,
} from "../annotations";
import { applyOutputGain, outputGain } from "../output";
import {
  dirty,
  loadProject,
  newProject,
  projectDisplayName,
  projectPath,
  saveProject,
  saveProjectTo,
} from "../project";
import { closeSource, openPath } from "../source";
import { resolveStorage, setSourceStorage } from "../sourceStorage";
import { renderSynth } from "../synth";
import { setView, viewEnd, viewStart, windowEnd, windowStart } from "../timeline";
import {
  activeThemeId,
  exportThemeFile,
  importThemeFile,
  isBuiltinTheme,
  listThemeSummaries,
  setThemePreference,
  themeById,
  themePreference,
  type ThemeMode,
  type ThemePreference,
} from "../themes";
import { dockApi, openTool, openTools, workbenchGroups } from "../workbench";
import { clampSet, runAnalysis, setAnalysisWindow } from "./analyze";
import {
  applyNullable,
  applyPid,
  analyzerId,
  asArgs,
  num,
  optionalBool,
  optionalNum,
  optionalStr,
  rangeArg,
  requireAnnotation,
  slotThemeId,
  str,
  toolId,
  toolPosition,
  type Args,
} from "./args";
import { getState, annotationSummary, sourceSummary } from "./inspect";
import { exportAudio, exportFormat, exportFormats, exportTools } from "./export";
import { compareAnalysis } from "./compare";
import { graphSpecArg } from "./graphArgs";
import { followsView, type CallContext } from "./context";

/** One window handler: runs a tool against the live stores and returns its result. */
export type Handler = (args: Args, context: CallContext) => unknown;

/**
 * Every tool the project window answers (the core server answers `list_projects`).
 *
 * The table is keyed by the generated `McpTool` union, so a tool the catalog adds is a
 * type error here until it has a handler — and a handler the catalog does not name is
 * an error too (M49.A: the catalog and the implementation cannot drift).
 */
export const HANDLERS = {
  // --- observe ---------------------------------------------------------------
  get_state: (_args, context) => getState(context.target),
  list_analyzers: () => invoke("analyzer_catalog"),
  get_analyzer: async (args) => {
    const id = str(args, "id");
    if (!isAnalyzerId(id)) throw new Error(`unknown analyzer: ${id}`);
    // The Rust catalog owns the option metadata; the webview overlays the longer `about`.
    const detail = await invoke<Record<string, unknown>>("analyzer_detail", { id });
    return { ...detail, about: analyzerById(id).about };
  },

  // --- source ----------------------------------------------------------------
  open_audio_file: async (args) => {
    await openPath(
      str(args, "path"),
      !optionalBool(args, "replace"),
      resolveStorage(optionalStr(args, "storage")),
    );
    return sourceSummary();
  },
  close_source: () => {
    closeSource();
    return { source: null };
  },
  render_synth: async (args) => {
    const spec = await graphSpecArg(args);
    if (spec) loadSpec("synth", spec);
    await renderSynth(optionalNum(args, "seconds") ?? 5, !optionalBool(args, "replace"));
    return sourceSummary();
  },

  // --- analysis --------------------------------------------------------------
  run_analysis: (args, context) => runAnalysis(args, context.backend, context.signal),
  compare_analysis: (args, context) => compareAnalysis(args, context.signal),
  export_analysis: async (args) => {
    const id = analyzerId(args);
    const format = exportFormat(args);
    const path = optionalStr(args, "path");
    if (!path) throw new Error("`path` is required — the bridge never opens a save dialog");
    const outcome = await exportAnalysis(id, format, {
      path,
      includeSidecar: optionalBool(args, "includeSidecar") ?? true,
    });
    return outcome ?? { cancelled: true };
  },
  export_chart: async (args) => {
    const id = analyzerId(args);
    const path = optionalStr(args, "path");
    if (!path) throw new Error("`path` is required — the bridge never opens a save dialog");
    const target = await exportChart(id, path);
    return { tool: id, format: "png", path: target, cancelled: target == null };
  },
  export_all: async (args) => {
    const dir = optionalStr(args, "dir");
    if (!dir) throw new Error("`dir` is required");
    const result = await exportAllOpenAnalyses({
      dir,
      formats: exportFormats(args),
      tools: exportTools(args),
    });
    return result ?? { cancelled: true };
  },
  export_audio: (args) => exportAudio(args),
  set_analysis_window: (args) => ({
    window: setAnalysisWindow(num(args, "start"), num(args, "end")),
  }),
  set_view: (args, context) => {
    const start = num(args, "start");
    const end = num(args, "end");
    // The viewport is a view side effect (M49.B): silent-live leaves the user's zoom
    // alone and reports the view that is still showing.
    if (!followsView(context.backend)) {
      return { view: { start: viewStart(), end: viewEnd() } };
    }
    return { view: clampSet(start, end, setView) };
  },
  set_shared_params: (args) => {
    applySharedParams(asArgs(args.params) as Partial<SharedParamsDto>);
    return { params: sharedParams() };
  },
  set_tool_options: (args) => {
    const id = analyzerId(args);
    const patch = applyOptionPatch(id, asArgs(args.options));
    for (const [key, value] of Object.entries(patch)) setToolOption(id, key, value);
    return { tool: id, options: deepClone(toolOptions[id]) };
  },

  // --- workbench -------------------------------------------------------------
  open_tool: async (args, context) => {
    await openTool(toolId(str(args, "tool")), toolPosition(args), {
      focus: followsView(context.backend),
    });
    return { openTools: openTools(), workbench: { groups: workbenchGroups() } };
  },
  close_tool: (args) => {
    const id = toolId(str(args, "tool"));
    dockApi()?.getPanel(id)?.api.close();
    return { openTools: openTools() };
  },

  // --- graphs ----------------------------------------------------------------
  list_nodes: (args) => graphs.listNodes(args),
  get_node: (args) => graphs.getNode(args),
  get_graph: (args) => graphs.getGraph(args),
  set_filter_graph: (args) => graphs.setFilterGraph(args),
  set_synth_graph: (args) => graphs.setSynthGraph(args),
  set_analysis_graph: (args) => graphs.setAnalysisGraph(args),
  run_analysis_graph: (args, context) =>
    graphs.runAnalysisGraph(args, context.backend, context.signal),

  // --- playback --------------------------------------------------------------
  preview: (args) => {
    const startArg = optionalNum(args, "start");
    const endArg = optionalNum(args, "end");
    const start = startArg ?? windowStart();
    const end = endArg ?? windowEnd();
    const loop = optionalBool(args, "loop") ?? true;
    const speed = optionalNum(args, "speed");
    // The bare verb auditions the analysis window; an explicit range stays put.
    if (startArg == null && endArg == null) playWindow();
    else playRegion(start, end, loop, speed);
    return { start, end, speed: previewSpeed() };
  },
  stop_preview: () => {
    stopTransport();
    return { playing: false };
  },
  set_output_gain: (args) => {
    applyOutputGain(num(args, "gain"));
    return { gain: outputGain() };
  },

  // --- enumeration -----------------------------------------------------------
  list_output_devices: () => invoke("list_output_devices"),
  list_input_devices: () => invoke("list_devices"),
  list_processes: () => invoke("list_processes"),

  // --- capture ---------------------------------------------------------------
  start_capture: async (args) => {
    const kind = str(args, "kind");
    if (!["mic", "system", "process", "mix"].includes(kind)) {
      throw new Error(`unknown capture kind: ${kind}`);
    }
    setChoice(kind as SourceChoice);
    applyNullable(args, "deviceId", setDeviceId);
    applyNullable(args, "mixMicDeviceId", setMixMicDeviceId);
    applyNullable(args, "mixSystemDeviceId", setMixSystemDeviceId);
    applyPid(args, "targetPid", setTargetPid);
    if (optionalNum(args, "gain") != null) await applyGain(num(args, "gain"));
    await startCapture();
    return { recording: recording() };
  },
  stop_capture: async () => {
    await stopCapture();
    return { recording: recording() };
  },

  // --- project ---------------------------------------------------------------
  save_project: async (args) => {
    if ("annotations" in args || "openTools" in args) {
      throw new Error(
        "`annotations` and `openTools` are headless-only; in the app the live annotations and Workbench tabs are saved",
      );
    }
    const path = optionalStr(args, "path");
    const mode = resolveStorage(optionalStr(args, "storage"), optionalBool(args, "embedSource"));
    if (mode) setSourceStorage(mode);
    if (path) {
      const ok = await saveProjectTo(path);
      if (!ok) throw new Error("could not save the project");
    } else {
      await saveProject();
    }
    return { path: projectPath(), name: projectDisplayName(), dirty: dirty() };
  },
  open_project: async (args) => {
    await loadProject(str(args, "path"));
    return getState();
  },
  open_project_window: (args, context) => {
    // A new window at a project file (M25.D); the core raises one already showing that
    // path, so the label can `target` it (or the caller's `compare_analysis` `with`).
    // Silent-live (M49.B) opens or reuses it without raising it.
    const path = str(args, "path");
    return invoke<{ label: string; path: string; reused: boolean }>("open_project_window_at_path", {
      path,
      focus: followsView(context.backend),
    });
  },
  new_project: async () => {
    await newProject();
    return getState();
  },

  // --- annotations (app-only; an annotation lives in a project) ----------------
  list_annotations: (args) => ({
    annotations:
      (optionalBool(args, "full") ?? false)
        ? annotationsSorted()
        : annotationsSorted().map(annotationSummary),
  }),
  get_annotation: (args) => ({ annotation: requireAnnotation(str(args, "id")) }),
  create_annotation: (args) => {
    const tool = optionalStr(args, "tool");
    if (tool && !isAnalyzerId(tool)) throw new Error(`unknown analyzer: ${tool}`);
    const annotation = createAnnotation({
      timeSecs: num(args, "time"),
      range: "range" in args ? rangeArg(args.range) : null,
      tool: (tool as AnalyzerId | null) ?? null,
      title: optionalStr(args, "title"),
      body: typeof args.body === "string" ? args.body : "",
      // The tool creates data, it does not steal the UI selection (use set_selected_annotation).
      select: false,
    });
    return { annotation };
  },
  update_annotation: (args) => {
    const id = str(args, "id");
    requireAnnotation(id);
    const patch: AnnotationPatch = {};
    if ("title" in args) patch.title = optionalStr(args, "title");
    if ("body" in args) {
      if (typeof args.body !== "string") throw new Error("`body` must be a string");
      patch.body = args.body;
    }
    if ("time" in args) patch.timeSecs = num(args, "time");
    if ("range" in args) patch.range = rangeArg(args.range);
    if ("tool" in args) {
      const tool = optionalStr(args, "tool");
      if (tool && !isAnalyzerId(tool)) throw new Error(`unknown analyzer: ${tool}`);
      patch.tool = (tool as AnalyzerId | null) ?? null;
    }
    if (optionalBool(args, "recomputeValues")) patch.recomputeValues = true;
    return { annotation: updateAnnotation(id, patch) };
  },
  delete_annotation: (args) => {
    const id = str(args, "id");
    deleteAnnotation(id);
    return { id };
  },
  set_selected_annotation: (args) => {
    // Sets the persisted selection; the name matches the state (`selectedAnnotationId`).
    const id = optionalStr(args, "id");
    if (id && !annotationById(id)) throw new Error(`unknown annotation: ${id}`);
    setSelectedAnnotation(id);
    return { selectedAnnotationId: selectedAnnotationId() };
  },

  // --- themes (app chrome) -----------------------------------------------------
  list_themes: () => ({
    themes: listThemeSummaries(),
    active: { ...themePreference(), activeId: activeThemeId() },
  }),
  get_theme: (args) => {
    const id = optionalStr(args, "id") ?? activeThemeId();
    const theme = themeById(id);
    if (!theme) throw new Error(`unknown theme: ${id}`);
    return {
      theme: deepClone(theme),
      builtin: isBuiltinTheme(id),
      active: { ...themePreference(), activeId: activeThemeId() },
    };
  },
  set_theme: (args) => {
    const patch: Partial<ThemePreference> = {};
    if ("mode" in args) {
      const mode = str(args, "mode");
      if (!["auto", "dark", "light"].includes(mode)) {
        throw new Error(`unknown theme mode: ${mode}`);
      }
      patch.mode = mode as ThemeMode;
    }
    if ("darkThemeId" in args) patch.darkThemeId = slotThemeId(args, "darkThemeId");
    if ("lightThemeId" in args) patch.lightThemeId = slotThemeId(args, "lightThemeId");
    setThemePreference(patch);
    return { ...themePreference(), activeId: activeThemeId() };
  },
  import_theme: async (args) => ({ theme: await importThemeFile(str(args, "path")) }),
  export_theme: async (args) => {
    const id = optionalStr(args, "id") ?? activeThemeId();
    const path = str(args, "path");
    await exportThemeFile(id, path);
    return { id, path };
  },
} satisfies Record<Exclude<McpTool, "list_projects">, Handler>;

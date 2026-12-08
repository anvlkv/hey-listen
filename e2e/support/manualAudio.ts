/**
 * IPC-free audio capture for the **manual video guide** (M35.B).
 *
 * The film's soundtrack is rendered from fundsp synth graphs (one graph per chapter,
 * composed with the `audio-analysis` skill) through the app's own `render_synth` →
 * `export_audio` commands, so the audio is the same engine the rest of the app uses.
 *
 * Rendering adopts the graph as the source and `export_audio` writes the whole source as
 * a WAV, which `merge-manual.mjs` then records on the chapter and `stage-manual.mjs` copies
 * under `public/manual/`.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { invokeCore } from "./ipc.ts";

/** Monotonic source tokens: `render_synth` ignores a token smaller than the last one. */
let token = Date.now();

/**
 * Render one DOT graph for `seconds` and export it to `path` as 32-bit float WAV.
 *
 * The graph is parsed by the app (`graph_from_dot`), rendered to the source
 * (`render_synth`), then written by `export_audio` with every output channel — so a graph
 * with two `output` nodes lands as a true stereo file.
 */
export async function renderGraphToAudio(
  dot: string,
  seconds: number,
  path: string,
): Promise<void> {
  const spec = await invokeCore("graph_from_dot", { dot });
  token += 1;
  await browser.tauri.execute(
    (tauri, graph, secs, requestId) => {
      const core = (
        window as unknown as {
          __TAURI__?: {
            core?: {
              Channel?: new () => { onmessage: ((message: unknown) => void) | null };
            };
          };
        }
      ).__TAURI__?.core;
      if (!core?.Channel) throw new Error("__TAURI__.core.Channel is missing");
      const onChunk = new core.Channel();
      onChunk.onmessage = () => {};
      return tauri.core.invoke("render_synth", {
        spec: graph,
        seconds: secs,
        sampleRate: 48_000,
        requestId,
        onChunk,
      });
    },
    spec,
    seconds,
    token,
  );
  await invokeCore("export_audio", {
    args: {
      path,
      start: 0,
      end: seconds,
      format: "wav",
      depth: "f32",
      channels: "all",
      channel: null,
      applyFilter: false,
      filter: null,
    },
  });
}

/** The three graphs a film composes, and how long each is rendered by default. */
const CHAPTER_GRAPHS = [
  { name: "music", seconds: 90 },
  { name: "click", seconds: 0.2 },
  { name: "ding", seconds: 1.5 },
] as const;

/**
 * Render one film's whole soundtrack from its committed `music`/`click`/`ding` DOT
 * graphs into WAVs beside them. The bed is rendered longer than the film so it never
 * restarts; the accents are short one-shots the film places from the timetable.
 *
 * `musicSeconds` covers the long tutorial, whose bed is twice a chapter's length.
 */
export async function renderChapterSoundtrack(
  chapterDir: string,
  musicSeconds: number = CHAPTER_GRAPHS[0].seconds as number,
): Promise<void> {
  for (const graph of CHAPTER_GRAPHS) {
    const dot = await readFile(path.join(chapterDir, `${graph.name}.dot`), "utf8");
    const seconds = graph.name === "music" ? musicSeconds : graph.seconds;
    await renderGraphToAudio(dot, seconds, path.join(chapterDir, `${graph.name}.wav`));
  }
}

/**
 * Every film directory that carries a soundtrack (`music.dot`): the `001`…`011`
 * chapters and the standalone `tutorial`. Order is the directory name's.
 */
export async function chaptersWithSoundtrack(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const dirs: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const files = await readdir(path.join(root, entry.name));
    if (files.includes("music.dot")) dirs.push(path.join(root, entry.name));
  }
  return dirs.sort();
}

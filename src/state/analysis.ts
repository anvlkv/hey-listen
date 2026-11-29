import { createSignal } from "solid-js";
import type { ChannelPick } from "../lib/waveform";
import type { SharedParams } from "../bindings/SharedParams";
import type { WindowKind } from "../bindings/WindowKind";

/**
 * Shared analysis params (ADR-6): one frontend store the Timeline and every
 * analyzer tab read, so signal conditioning stays consistent across the app, and
 * every `run_analysis` call carries the same values. Per-tool params live in each
 * tool's own params popover, not here.
 *
 *.md`.
 */

/**
 * Which lane to analyse: `"mix"` downmixes every lane to mono, a number selects a
 * 0-based lane. The source's channels are the base lanes; while a filter is applied the
 * graph's **output** channels are drawn (and selected) on top of them, and the graph's
 * `input` nodes choose what it reads — one pick for the Timeline, the preview and every
 * analyzer (ADR-6).
 */
export const [channel, setChannel] = createSignal<ChannelPick>("mix");

/** The pick clamped to a source's channel count (out-of-range falls back to the mix). */
export function channelFor(channels: number): ChannelPick {
  const pick = channel();
  return typeof pick === "number" && pick >= 0 && pick < channels ? pick : "mix";
}

/** A channel pick as it crosses the IPC boundary: a 0-based index, or `null` to downmix. */
export function channelArg(pick: ChannelPick): number | null {
  return typeof pick === "number" ? pick : null;
}

export interface ChannelOption {
  value: ChannelPick;
  label: string;
}

/** Selector options for the analysis channel: the downmix entry, then one per lane.
 *
 * `lanes` is how many lane rows the Timeline shows (see `laneChannels`): one per source
 * channel, plus any filter output channels beyond them. `filterOutputs` says how many of
 * the **leading** rows are the filter graph's outputs, so a row is labelled for what it
 * actually shows. One pick serves both, so a graph that splits its input into more
 * branches than the source has channels is still reachable lane by lane.
 */
export function channelOptions(lanes: number, filterOutputs = 0): ChannelOption[] {
  const count = Math.max(1, lanes);
  const outputs = Math.min(count, Math.max(0, filterOutputs));
  const options: ChannelOption[] = [{ value: "mix", label: "Downmix (mono)" }];
  for (let i = 0; i < count; i++) {
    options.push({ value: i, label: laneLabel(i, count, outputs) });
  }
  return options;
}

/** The picker's label for lane `index`: named for what that lane shows. */
function laneLabel(index: number, count: number, filterOutputs: number): string {
  if (index < filterOutputs) return `Output ${index + 1}`;
  // Only name the sides when the whole view really is a stereo source.
  const stereo = count === 2 && filterOutputs === 0;
  return stereo ? (index === 0 ? "Left" : "Right") : `Channel ${index + 1}`;
}

// --- frame analysis params -------------------------------------------------

/** FFT window sizes offered in the UI. */
export const FFT_SIZES = [512, 1024, 2048, 4096, 8192] as const;
export const [fftSize, setFftSize] = createSignal<number>(2048);

/**
 * Hop as a fraction of the FFT window; 0.25 = 75% overlap. Display copy is keyed by
 * `key` and lives in the `analyzers` catalogue (`shared.hopOptions.<key>`), so the store
 * holds no prose.
 */
export const HOP_OPTIONS = [
  { value: 0.25, key: "p25" },
  { value: 0.5, key: "p50" },
  { value: 0.75, key: "p75" },
  { value: 1, key: "p100" },
] as const;
export const [hop, setHop] = createSignal<number>(0.25);

/** Optional overlap randomization (break the fixed frame grid). */
export const [randomizedOverlap, setRandomizedOverlap] = createSignal(false);

/** Window function for spectral/pitch tools (ts-rs binding). Prose lives in the catalogue. */
export type WindowFn = WindowKind;
export const WINDOW_FNS: { value: WindowFn; key: WindowFn }[] = [
  { value: "hann", key: "hann" },
  { value: "hamming", key: "hamming" },
  { value: "blackman", key: "blackman" },
  { value: "rectangular", key: "rectangular" },
];
export const [windowFn, setWindowFn] = createSignal<WindowFn>("hann");

/** Optional analysis sample rate (resample before analysis). `null` = source rate. */
export const ANALYSIS_RATES: { value: number | null; key: string }[] = [
  { value: null, key: "source" },
  { value: 22_050, key: "r22050" },
  { value: 44_100, key: "r44100" },
  { value: 48_000, key: "r48000" },
];
export const [resampleTo, setResampleTo] = createSignal<number | null>(null);

/**
 * Band limit for **spectral** tools, in Hz. `0` max means "up to Nyquist". Pitch
 * tools have their own per-tool `minF0Hz` / `maxF0Hz` range instead.
 */
export const [freqMinHz, setFreqMinHz] = createSignal(0);
export const [freqMaxHz, setFreqMaxHz] = createSignal(0);

/** The shared params as they cross the IPC boundary (ts-rs binding). */
export type SharedParamsDto = SharedParams;

/** Snapshot the shared params for a `run_analysis` call. */
export function sharedParams(): SharedParamsDto {
  const pick = channel();
  return {
    fftSize: fftSize(),
    hop: hop(),
    randomizedOverlap: randomizedOverlap(),
    windowFn: windowFn(),
    channel: channelArg(pick),
    resampleTo: resampleTo(),
    freqMinHz: freqMinHz(),
    freqMaxHz: freqMaxHz(),
  };
}

/**
 * Merge a shared-params patch over a base snapshot.
 *
 * A key that is **absent** is left alone; `channel`/`resampleTo` are nullable, so an
 * explicit `null` there clears them ("Downmix" / no resample). Treating absent as null
 * would make every partial patch — `set_shared_params {fftSize}`, a `run_analysis`
 * `params` override — silently reset the channel the caller chose.
 */
export function mergeParams(
  base: SharedParamsDto,
  patch: Partial<SharedParamsDto>,
): SharedParamsDto {
  const next = { ...base };
  if (patch.fftSize != null) next.fftSize = patch.fftSize;
  if (patch.hop != null) next.hop = patch.hop;
  if (patch.randomizedOverlap != null) next.randomizedOverlap = patch.randomizedOverlap;
  if (patch.windowFn != null) next.windowFn = patch.windowFn;
  if ("channel" in patch) next.channel = patch.channel ?? null;
  if ("resampleTo" in patch) next.resampleTo = patch.resampleTo ?? null;
  if (patch.freqMinHz != null) next.freqMinHz = patch.freqMinHz;
  if (patch.freqMaxHz != null) next.freqMaxHz = patch.freqMaxHz;
  return next;
}

/** Apply a shared-params patch to the stores (see [`mergeParams`] for the rule). */
export function applySharedParams(shared: Partial<SharedParamsDto>) {
  if (shared.fftSize != null) setFftSize(shared.fftSize);
  if (shared.hop != null) setHop(shared.hop);
  if (shared.randomizedOverlap != null) setRandomizedOverlap(shared.randomizedOverlap);
  if (shared.windowFn != null) setWindowFn(shared.windowFn);
  if ("channel" in shared) setChannel(shared.channel ?? "mix");
  if ("resampleTo" in shared) setResampleTo(shared.resampleTo ?? null);
  if (shared.freqMinHz != null) setFreqMinHz(shared.freqMinHz);
  if (shared.freqMaxHz != null) setFreqMaxHz(shared.freqMaxHz);
}

/** Reset the shared params to their defaults (New Project). */
export function resetAnalysisParams() {
  setChannel("mix");
  setFftSize(2048);
  setHop(0.25);
  setRandomizedOverlap(false);
  setWindowFn("hann");
  setResampleTo(null);
  setFreqMinHz(0);
  setFreqMaxHz(0);
}

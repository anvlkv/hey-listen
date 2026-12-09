import type { AudioExportArgs } from "../../bindings/AudioExportArgs";
import type { AudioExportChannels } from "../../bindings/AudioExportChannels";
import type { AudioExportDepth } from "../../bindings/AudioExportDepth";
import type { AudioExportFormat } from "../../bindings/AudioExportFormat";
import type { ExportedAudio } from "../../bindings/ExportedAudio";
import type { ExportFormatName } from "../../lib/export";
import { invoke } from "../../lib/ipc";
import { isAnalyzerId, type AnalyzerId } from "../analyzer";
import { CHANNEL_MODE_LABELS, DEPTH_LABELS, FORMAT_LABELS } from "../exportAudio";
import { filterComposed, filterSpec } from "../graph";
import { windowEnd, windowStart } from "../timeline";
import { optionalBool, optionalNum, optionalStr, type Args } from "./args";

/** `format` for `export_analysis`: `json` (default) or `csv`. */
export function exportFormat(args: Args): ExportFormatName {
  const format = optionalStr(args, "format") ?? "json";
  if (format !== "json" && format !== "csv") {
    throw new Error(`unknown format: ${format} (use json or csv)`);
  }
  return format;
}

/** `formats` for `export_all`: both when omitted. */
export function exportFormats(args: Args): ExportFormatName[] | undefined {
  const value = args.formats;
  if (value == null) return undefined;
  if (!Array.isArray(value)) throw new Error("`formats` must be an array");
  return value.map((item) => {
    if (item !== "json" && item !== "csv") {
      throw new Error(`unknown format: ${String(item)} (use json or csv)`);
    }
    return item;
  });
}

/** Whether `key` names one of `record`'s own variants (the label maps are the list). */
function hasKey<T extends string>(record: Record<T, string>, key: string): key is T {
  return Object.prototype.hasOwnProperty.call(record, key);
}

/** `format` for `export_audio`, defaulting to `wav`. The enum's label map is the list. */
function audioExportFormat(args: Args): AudioExportFormat {
  const format = optionalStr(args, "format") ?? "wav";
  if (!hasKey(FORMAT_LABELS, format)) {
    throw new Error(`unknown format: ${format} (use ${Object.keys(FORMAT_LABELS).join(", ")})`);
  }
  return format;
}

/** `depth` for `export_audio`, defaulting to `f32` (FLAC / AIFF take `i16` or `i24`). */
function audioExportDepth(args: Args): AudioExportDepth {
  const depth = optionalStr(args, "depth") ?? "f32";
  if (!hasKey(DEPTH_LABELS, depth)) {
    throw new Error(`unknown depth: ${depth} (use ${Object.keys(DEPTH_LABELS).join(", ")})`);
  }
  return depth;
}

/** `channels` for `export_audio`, defaulting to every source / graph channel. */
function audioExportChannels(args: Args): AudioExportChannels {
  const channels = optionalStr(args, "channels") ?? "all";
  if (!hasKey(CHANNEL_MODE_LABELS, channels)) {
    throw new Error(
      `unknown channel mode: ${channels} (use ${Object.keys(CHANNEL_MODE_LABELS).join(", ")})`,
    );
  }
  return channels;
}

/** `tools` for `export_all`: the open tabs when omitted. */
export function exportTools(args: Args): AnalyzerId[] | undefined {
  const value = args.tools;
  if (value == null) return undefined;
  if (!Array.isArray(value)) throw new Error("`tools` must be an array");
  return value.map((item) => {
    if (typeof item !== "string" || !isAnalyzerId(item)) {
      throw new Error(`unknown analyzer: ${String(item)}`);
    }
    return item;
  });
}

/**
 * `export_audio`: write the analysis window of the source to a lossless file, through
 * the composed filter graph when asked. Shares the Rust engine with headless dispatch
 * (both build the same `AudioExportArgs` the `export_audio` command takes).
 */
export function exportAudio(args: Args): Promise<ExportedAudio> {
  const path = optionalStr(args, "path");
  if (!path) throw new Error("`path` is required — the bridge never opens a save dialog");
  const channels = audioExportChannels(args);
  const rawChannel = optionalNum(args, "channel");
  if (rawChannel != null && (!Number.isInteger(rawChannel) || rawChannel < 0)) {
    throw new Error("`channel` must be a non-negative integer");
  }
  const applyFilter = optionalBool(args, "applyFilter") ?? false;
  // An explicit `filter` wins; otherwise the composed editor graph, when there is one.
  const explicit = (args.filter ?? null) as AudioExportArgs["filter"];
  const request: AudioExportArgs = {
    path,
    start: optionalNum(args, "start") ?? windowStart(),
    end: optionalNum(args, "end") ?? windowEnd(),
    format: audioExportFormat(args),
    depth: audioExportDepth(args),
    channels,
    channel: channels === "single" ? (rawChannel ?? 0) : null,
    applyFilter,
    filter: applyFilter ? (explicit ?? (filterComposed() ? filterSpec() : null)) : null,
  };
  return invoke<ExportedAudio>("export_audio", { args: request });
}

import type { CaptureKind as GeneratedCaptureKind } from "../../bindings/CaptureKind";
import type { DeviceDto } from "../../bindings/DeviceDto";
import type { ProcessDto } from "../../bindings/ProcessDto";
import type { SourceKind } from "../../bindings/SourceKind";
import { translate } from "../../lib/i18nT";

/** Live source kinds, generated from the Rust `CaptureKind` (M15.B / ADR-28). */
export type CaptureKind = GeneratedCaptureKind;
/** Everything the source picker can choose, generated from the Rust `SourceKind`. */
export type SourceChoice = SourceKind;

/** The localised display name of a capture kind (`projects.kinds.<kind>`). */
export function captureKindLabel(kind: CaptureKind): string {
  return translate("projects", `kinds.${kind}`);
}

/** Enumerated capture devices / processes (ts-rs bindings). */
export type DeviceInfo = DeviceDto;
export type ProcessInfo = ProcessDto;

/**
 * Kinds whose inputs list devices (see `LiveSourceInputs`); the rest need none.
 * Also the kinds that can only be enumerated once microphone consent is decided.
 */
export function usesDevices(kind: SourceChoice): boolean {
  return kind === "mic" || kind === "system" || kind === "mix";
}

import { createSignal } from "solid-js";
import type { Translate } from "../../lib/i18nT";
import type { MismatchDto, Span } from "./types";

/**
 * A compare view's **notices** (M25): the small facts a comparison has to report — a
 * saved reference, a closed one, a failed run, a delta that only covers the common span,
 * a clipped waveform, and settings that differ.
 *
 * They are transient UI state: never written to the project file, never persisted. Each
 * one is dismissible **per comparison id**, so dismissing today's warning does not hide a
 * new one on the same view; a re-targeted view starts clean ([`resetNotices`]).
 *
 * The copy lives in the `compare` i18next namespace; these helpers only compose it from
 * the typed ids and the numbers, so no English prose is restated in a store.
 */

/** One kind of notice a comparison can raise. */
export type NoticeKind =
  | "saved"
  | "closed"
  | "error"
  | "span"
  | "clipped"
  | "mismatch"
  | "regridded"
  | "no-fragment"
  | "update";

/** Comparison id → the notice kinds the user has dismissed on it. */
const [dismissed, setDismissed] = createSignal<Record<string, NoticeKind[]>>({});

export function isDismissed(id: string, kind: NoticeKind): boolean {
  return dismissed()[id]?.includes(kind) ?? false;
}

export function dismissNotice(id: string, kind: NoticeKind) {
  setDismissed((all) => {
    const current = all[id] ?? [];
    if (current.includes(kind)) return all;
    return { ...all, [id]: [...current, kind] };
  });
}

/** Forget a comparison's dismissals, so a re-targeted view gets a fresh notice surface. */
export function resetNotices(id: string) {
  setDismissed((all) => {
    if (!all[id]) return all;
    const next = { ...all };
    delete next[id];
    return next;
  });
}

/** One comparison's notice surface, keyed by its id. */
export interface CompareNoticeState {
  isDismissed: (kind: NoticeKind) => boolean;
  dismiss: (kind: NoticeKind) => void;
  /** Dismiss several at once (the strip's "Dismiss all"). */
  dismissAll: (kinds: readonly NoticeKind[]) => void;
}

export function compareNotices(id: string): CompareNoticeState {
  return {
    isDismissed: (kind) => isDismissed(id, kind),
    dismiss: (kind) => dismissNotice(id, kind),
    dismissAll: (kinds) => kinds.forEach((kind) => dismissNotice(id, kind)),
  };
}

/** The dismiss button's catalogue key, per notice kind (never the prose). */
export function dismissKey(kind: NoticeKind): string {
  return `notices.dismiss.${kind}`;
}

/**
 * The badge tooltip and the mismatch notice's summary: **one line**, never a dump. The
 * per-key detail is [`mismatchDetail`], rendered once in the strip.
 */
export function mismatchSummary(mismatches: readonly MismatchDto[], t: Translate): string {
  if (mismatches.length === 0) return t("notices.mismatchAligned");
  return t("notices.mismatch", { count: mismatches.length });
}

/** One `key: a → b` line per differing setting. */
export function mismatchDetail(mismatches: readonly MismatchDto[], t: Translate): string[] {
  return mismatches.map((mismatch) =>
    t("notices.mismatchLine", {
      key: mismatch.key,
      a: formatValue(mismatch.a),
      b: formatValue(mismatch.b),
    }),
  );
}

/**
 * The common-span line: the delta covers only the part both shifted windows share.
 * `span` is `null` when they do not meet at all.
 */
export function commonSpanNote(span: Span | null, t: Translate): string {
  if (!span) return t("notices.noMeeting");
  return t("notices.commonSpan", { span: spanLabel(span) });
}

/** A span in source seconds (`0.50–1.20 s`) — the compare surfaces' one spelling of it. */
export function spanLabel(span: Span): string {
  return `${span.start.toFixed(2)}–${span.end.toFixed(2)} s`;
}

function formatValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(String).join("–");
  if (value == null) return "—";
  return String(value);
}

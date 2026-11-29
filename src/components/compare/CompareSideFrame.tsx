import { Show, type JSX } from "solid-js";

/**
 * The shell every compare "side by side" plot shares (M25.A): a coloured side label,
 * then the plot — or the view's empty line when that side has no result for the window.
 *
 * Extracted so the series / spectrum / waveform / events / matrix / modulation side
 * plots keep one layout and one empty-state treatment instead of six copies.
 */
export default function CompareSideFrame<T>(props: {
  label: string;
  /** The side's colour (the header chip's); omitted when the side has no chip. */
  color?: string;
  /** The side's result; `null`/`undefined`/`false` renders `empty`. */
  when: T | null | undefined | false;
  /** The one-line empty state for this family. */
  empty: string;
  children: JSX.Element;
}) {
  return (
    <div class="compare-side">
      <div class="compare-side-label" style={props.color ? { color: props.color } : undefined}>
        {props.label}
      </div>
      <Show when={props.when} fallback={<div class="analyzer-empty">{props.empty}</div>}>
        {props.children}
      </Show>
    </div>
  );
}

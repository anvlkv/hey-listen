import { createMemo } from "solid-js";
import SelectTrigger, { type SelectOption } from "./SelectTrigger";

export type { SelectOption };

/**
 * SelectField — a labeled Kobalte `Select` over `{ value, label }` options, shared
 * by the analyzer params popovers. Keyboard support, typeahead and ARIA wiring come
 * from Kobalte (ADR-8); we only supply appearance via the existing `select-*` /
 * `pop-*` classes. The markup itself lives in `SelectTrigger`.
 */
export default function SelectField<T>(props: {
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  class?: string;
  ariaLabel?: string;
  testId?: string;
  disabled?: boolean;
  /** Match the popup width to the trigger (default true); a narrow trigger can opt out. */
  sameWidth?: boolean;
  /** Extra class(es) for the trigger (e.g. a compact borderless composer picker). */
  triggerClass?: string;
  /** Called when the listbox opens (e.g. to lazily fetch the model list). */
  onOpen?: () => void;
}) {
  // A memo, not a plain function, so the lookup (and the option the `Select` receives as
  // its value) keeps its identity between unrelated re-renders.
  const current = createMemo(
    () => props.options.find((option) => option.value === props.value) ?? props.options[0],
  );

  return (
    <SelectTrigger
      class={`select-field ${props.class ?? ""}`}
      options={props.options}
      value={current()}
      onChange={props.onChange}
      placeholder=""
      ariaLabel={props.ariaLabel ?? props.label}
      testId={props.testId}
      disabled={props.disabled}
      sameWidth={props.sameWidth}
      triggerClass={props.triggerClass}
      onOpen={props.onOpen}
    />
  );
}

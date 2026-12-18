import { createEffect, onCleanup, onMount, untrack } from "solid-js";
import { basicSetup } from "codemirror";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { indentWithTab } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import type { CompletionContext, CompletionResult } from "@codemirror/autocomplete";
import { syntaxHighlighting } from "@codemirror/language";
import { classHighlighter } from "@lezer/highlight";
import { activeThemeId, chartTheme, resolvedTheme } from "../../state/themes";
import { portCompletionOptions, rhaiEditorTheme } from "../../lib/rhaiEditor";

export interface RhaiEditorProps {
  /** The script source (controlled: an external change replaces the document). */
  value: string;
  /** Called with the full script text after every user edit. */
  onChange: (value: string) => void;
  /** Declared input port names, offered as identifier completions. */
  ports: string[];
}

/**
 * Rhai script editor (M48.C.3): a thin Solid wrapper around CodeMirror 6.
 *
 * - **Language** — `@codemirror/lang-javascript` (Rhai is JS-like; no first-party
 *   Rhai grammar), with `basicSetup` for line numbers, history and keymaps.
 * - **Hints** — the declared input ports complete as identifiers (live from `ports`)
 *   alongside the JS grammar's own keyword/local completions.
 * - **Theming** — `rhaiEditorTheme(chartTheme())` inside a `Compartment`, reconfigured
 *   by an effect that reads `activeThemeId()` so light/dark follow the active theme.
 *
 * The editor owns the document while focused; an external `value` change is applied
 * when it differs, and user edits are reported through `onChange`.
 */
export default function RhaiEditor(props: RhaiEditorProps) {
  let host!: HTMLDivElement;
  const themeCompartment = new Compartment();

  /** The CodeMirror theme extension for the active palette (dark flag from the base). */
  const themeExtension = () =>
    EditorView.theme(rhaiEditorTheme(chartTheme()), { dark: resolvedTheme() === "dark" });

  /** Completion source: declared ports as identifiers; JS keywords come from the grammar. */
  function portSource(context: CompletionContext): CompletionResult | null {
    const word = context.matchBefore(/\w*/);
    if (!word || (word.from === word.to && !context.explicit)) return null;
    const options = portCompletionOptions(props.ports);
    return options.length ? { from: word.from, options } : null;
  }

  onMount(() => {
    let syncing = false;

    const view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: props.value,
        extensions: [
          basicSetup,
          javascript(),
          EditorState.languageData.of(() => [{ autocomplete: portSource }]),
          // A non-fallback highlight style overrides basicSetup's default colours with
          // the `tok-*` classes the theme maps (JS grammar tags still provide the rest).
          syntaxHighlighting(classHighlighter),
          themeCompartment.of(themeExtension()),
          keymap.of([indentWithTab]),
          EditorView.updateListener.of((update) => {
            if (!update.docChanged || syncing) return;
            // Read the current callback without subscribing CodeMirror to the prop.
            untrack(() => props.onChange)(update.state.doc.toString());
          }),
        ],
      }),
    });
    onCleanup(() => view.destroy());

    // External `value` updates replace the document; a matching value is a no-op and
    // the edit that caused it is not echoed back through `onChange`.
    createEffect(() => {
      const next = props.value;
      const current = view.state.doc.toString();
      if (next === current) return;
      syncing = true;
      try {
        view.dispatch({ changes: { from: 0, to: current.length, insert: next } });
      } finally {
        syncing = false;
      }
    });

    // Re-apply the theme on any theme switch (keyed on the theme id, like every chart).
    createEffect(() => {
      activeThemeId();
      view.dispatch({ effects: themeCompartment.reconfigure(themeExtension()) });
    });
  });

  return <div class="rhai-editor" ref={(el) => (host = el)} data-testid="rhai.editor" />;
}

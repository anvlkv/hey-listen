import { getCurrentWindow } from "@tauri-apps/api/window";
import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import { useNsT } from "../lib/i18nT";
import { DEFAULT_BINDINGS } from "../state/keybindings/defaults";
import {
  findConflict,
  formatBinding,
  normalizeBinding,
  type Platform,
} from "../state/keybindings/parse";
import { COMMANDS } from "../state/keybindings/registry";
import { getBinding, isModified, resetAllBindings, setBinding } from "../state/keybindings/store";
import type { CommandCategory, CommandDef, CommandId } from "../state/keybindings/types";
import ScrollArea from "./ScrollArea";

/**
 * The **Keyboard Shortcuts** window: every command grouped by category, with its
 * default and
 * current binding, plus the native menu's fixed accelerators.
 *
 * It renders in its own app-wide Tauri window (see [`ShortcutsApp`](../ShortcutsApp.tsx)),
 * not a modal: opening it leaves the project window usable. The list scrolls inside the
 * shared [`ScrollArea`], whose bar sits in its own gutter.
 *
 * *Edit* records the next chord: Escape cancels, a bare Backspace/Delete unbinds, a
 * chord already claimed by another command in an overlapping scope is refused, and
 * anything else is normalized and saved. The recorder listens in the **capture** phase
 * so no other handler (the search field, the window's own Escape) sees the keys while it
 * is armed. Otherwise Escape closes the window.
 */

/** `Mod` is ⌘ on macOS and Ctrl elsewhere. */
const PLATFORM: Platform = /Mac|iPhone|iPad/.test(navigator.platform) ? "mac" : "other";

/** The window's group order. */
const CATEGORY_ORDER: CommandCategory[] = [
  "Transport",
  "Timeline",
  "Navigate",
  "Annotations",
  "Graph",
  "App",
];

/** Fixed native-menu accelerators (text only: the OS menu owns these). */
const NATIVE_MENU: { key: string; binding: string }[] = [
  { key: "newProject", binding: "Mod+N" },
  { key: "openProject", binding: "Mod+O" },
  { key: "save", binding: "Mod+S" },
  { key: "saveAs", binding: "Shift+Mod+S" },
  { key: "newWindow", binding: "Shift+Mod+N" },
  { key: "manual", binding: "F1" },
  { key: "quit", binding: "Mod+Q" },
];

/** Modifier keys carry no chord of their own. */
const MODIFIER_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "OS"]);
/** A bare Tab belongs to focus traversal. */
const RESERVED_KEYS = new Set(["Tab"]);

/** Whether Shift/Ctrl/Alt/Meta is held (otherwise the key is bare). */
function hasModifier(event: KeyboardEvent): boolean {
  return event.shiftKey || event.altKey || event.ctrlKey || event.metaKey;
}

/**
 * Turn a `KeyboardEvent` into a portable chord, or `null` when it is not one we accept.
 * `Mod` is ⌘ on macOS and Ctrl elsewhere; off macOS the Windows/Meta key is rejected
 * because it has no portable spelling.
 */
function candidateBinding(event: KeyboardEvent): string | null {
  const parts: string[] = [];
  if (PLATFORM === "mac") {
    if (event.metaKey) parts.push("Mod");
    if (event.ctrlKey) parts.push("Ctrl");
  } else {
    if (event.metaKey) return null;
    if (event.ctrlKey) parts.push("Mod");
  }
  if (event.shiftKey) parts.push("Shift");
  if (event.altKey) parts.push("Alt");
  parts.push(event.key.length === 1 ? event.key.toUpperCase() : event.key);
  return normalizeBinding(parts.join("+"));
}

/** Display a binding for the current platform, or an em dash when unbound. */
function display(binding: string | null): string {
  return binding ? formatBinding(binding, PLATFORM) : "—";
}

export default function ShortcutsWindow() {
  const t = useNsT("projects");
  const [search, setSearch] = createSignal("");
  const [recording, setRecording] = createSignal<CommandId | null>(null);
  const [notice, setNotice] = createSignal<string | null>(null);

  const groups = createMemo(() => {
    const matches = (text: string) => {
      const needle = search().trim().toLowerCase();
      return !needle || text.toLowerCase().includes(needle);
    };
    return CATEGORY_ORDER.map((category) => ({
      title: t(`commands.categories.${category}`),
      commands: COMMANDS.filter(
        (command) =>
          command.categoryId === category && matches(`${command.title} ${command.category}`),
      ),
    })).filter((group) => group.commands.length > 0);
  });

  const nativeRows = createMemo(() =>
    NATIVE_MENU.map((entry) => ({
      ...entry,
      label: t(`shortcuts.nativeLabels.${entry.key}`),
    })).filter((entry) => {
      const needle = search().trim().toLowerCase();
      return !needle || entry.label.toLowerCase().includes(needle);
    }),
  );

  /** The others' current chords, for the conflict check (unbound commands skipped). */
  function otherBindings(command: CommandDef) {
    return COMMANDS.flatMap((other) => {
      if (other.id === command.id) return [];
      const binding = getBinding(other.id);
      return binding ? [{ id: other.id, binding, scope: other.scope }] : [];
    });
  }

  /** Handle one keydown while `command` is recording. */
  function record(event: KeyboardEvent, command: CommandDef) {
    event.preventDefault();
    event.stopPropagation();

    if (event.key === "Escape") {
      setRecording(null);
      setNotice(null);
      return;
    }
    if (MODIFIER_KEYS.has(event.key)) {
      setNotice(t("shortcuts.notice.modifiers"));
      return;
    }
    // A bare Backspace/Delete unbinds; with a modifier it is an ordinary chord.
    if ((event.key === "Backspace" || event.key === "Delete") && !hasModifier(event)) {
      setBinding(command.id, null);
      setRecording(null);
      setNotice(t("shortcuts.notice.unbound", { title: command.title }));
      return;
    }
    if (RESERVED_KEYS.has(event.key) && !hasModifier(event)) {
      setNotice(t("shortcuts.notice.reserved", { key: event.key }));
      return;
    }

    const candidate = candidateBinding(event);
    if (!candidate) {
      setNotice(t("shortcuts.notice.cannotUse"));
      return;
    }

    const conflict = findConflict(
      { id: command.id, binding: candidate },
      otherBindings(command),
      command.scope,
      PLATFORM,
    );
    if (conflict) {
      const title = COMMANDS.find((other) => other.id === conflict.id)?.title ?? conflict.id;
      setNotice(t("shortcuts.notice.usedBy", { title }));
      return;
    }

    setBinding(command.id, candidate);
    setRecording(null);
    setNotice(t("shortcuts.notice.bound", { title: command.title, binding: display(candidate) }));
  }

  // Arm the capture-phase recorder only while a row is recording.
  createEffect(() => {
    const id = recording();
    if (!id) return;
    const command = COMMANDS.find((entry) => entry.id === id);
    if (!command) return;
    const onKeyDown = (event: KeyboardEvent) => record(event, command);
    window.addEventListener("keydown", onKeyDown, true);
    onCleanup(() => window.removeEventListener("keydown", onKeyDown, true));
  });

  // Escape closes the window, except while recording, where the recorder owns it.
  createEffect(() => {
    if (recording()) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      void getCurrentWindow().close();
    };
    window.addEventListener("keydown", onKeyDown);
    onCleanup(() => window.removeEventListener("keydown", onKeyDown));
  });

  return (
    <section class="shortcuts-dialog" data-testid="shortcuts.dialog">
      <header class="shortcuts-head">
        <div class="shortcuts-identity">
          <h2 class="shortcuts-title">{t("shortcuts.title")}</h2>
          <p class="shortcuts-hint">{t("shortcuts.hint")}</p>
        </div>
        <button
          type="button"
          class="about-link-button"
          data-testid="shortcuts.resetAll"
          onClick={() => {
            resetAllBindings();
            setRecording(null);
            setNotice(t("shortcuts.notice.resetAll"));
          }}
        >
          {t("shortcuts.resetAll")}
        </button>
      </header>

      <input
        class="palette-input shortcuts-search"
        data-testid="shortcuts.search"
        type="search"
        placeholder={t("shortcuts.searchPlaceholder")}
        value={search()}
        onInput={(event) => setSearch(event.currentTarget.value)}
      />

      <Show when={notice()}>
        {(message) => (
          <p class="shortcuts-notice" data-testid="shortcuts.notice">
            {message()}
          </p>
        )}
      </Show>

      <ScrollArea class="shortcuts-list" resetKey={search()}>
        <For each={groups()}>
          {(group) => (
            <section class="shortcuts-group">
              <h3 class="shortcuts-group-title">{group.title}</h3>
              <For each={group.commands}>
                {(command) => {
                  const current = () => getBinding(command.id);
                  const initial = DEFAULT_BINDINGS[command.id];
                  const isRecording = () => recording() === command.id;
                  return (
                    <div class="shortcuts-row" data-testid={`shortcuts.row.${command.id}`}>
                      <span class="shortcuts-row-main">
                        <span class="shortcuts-row-title">{command.title}</span>
                        <span class="shortcuts-row-scope">
                          {t(`shortcuts.scopes.${command.scope}`)}
                        </span>
                      </span>
                      <span class="shortcuts-chips">
                        <kbd class="shortcuts-chip" title={t("shortcuts.default")}>
                          {display(initial)}
                        </kbd>
                        <kbd
                          class="shortcuts-chip shortcuts-chip-current"
                          title={t("shortcuts.current")}
                          classList={{ "shortcuts-chip-changed": isModified(command.id) }}
                        >
                          {display(current())}
                        </kbd>
                        <Show when={isModified(command.id)}>
                          <span class="shortcuts-modified">{t("shortcuts.modified")}</span>
                        </Show>
                      </span>
                      <button
                        type="button"
                        class="about-link-button shortcuts-record"
                        data-testid={`shortcuts.record.${command.id}`}
                        classList={{ "shortcuts-record-active": isRecording() }}
                        onClick={() => {
                          setRecording(command.id);
                          setNotice(null);
                        }}
                      >
                        {isRecording() ? t("shortcuts.pressKeys") : t("shortcuts.edit")}
                      </button>
                    </div>
                  );
                }}
              </For>
            </section>
          )}
        </For>

        <Show when={nativeRows().length > 0}>
          <section class="shortcuts-group">
            <h3 class="shortcuts-group-title">{t("shortcuts.native")}</h3>
            <For each={nativeRows()}>
              {(entry) => (
                <div class="shortcuts-row shortcuts-row-native">
                  <span class="shortcuts-row-main">
                    <span class="shortcuts-row-title">{entry.label}</span>
                    <span class="shortcuts-row-scope">{t("shortcuts.nativeScope")}</span>
                  </span>
                  <span class="shortcuts-chips">
                    <kbd class="shortcuts-chip">{display(entry.binding)}</kbd>
                  </span>
                </div>
              )}
            </For>
          </section>
        </Show>
      </ScrollArea>
    </section>
  );
}

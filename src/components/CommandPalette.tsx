import { Dialog } from "@kobalte/core/dialog";
import { createEffect, createMemo, createSignal, For, on, Show } from "solid-js";
import { useAnalyzerT } from "../lib/analyzerText";
import ScrollArea, { type ScrollAreaApi } from "./ScrollArea";
import { analyzerById, isAnalyzerId } from "../state/analyzer/lookup";
import { analyzerDescription, analyzerTitle, sectionLabel } from "../state/analyzer/catalog";
import { paletteOpen, setPaletteOpen } from "../state/keybindings/dialogs";
import { formatBinding, type Platform } from "../state/keybindings/parse";
import { rankPaletteItems, type PaletteItem } from "../state/keybindings/palette";
import { COMMANDS } from "../state/keybindings/registry";
import { getBinding } from "../state/keybindings/store";
import { openTool, openTools, TOOLS, type ToolId } from "../state/workbench";

/**
 * The **Command Palette**: one fuzzy list over the command registry, the Workbench
 * tools, and the
 * tabs already open. Mouse and keyboard share one highlight, Enter runs the highlighted
 * row, and running anything closes the dialog.
 *
 * The dialog self-controls through the `paletteOpen` signal (the registry's
 * `navigate.commandPalette` command flips it), so `App` only mounts it. Ranking lives
 * in [`rankPaletteItems`](../state/keybindings/palette.ts) so it can be unit-tested.
 */

/** `Mod` is ⌘ on macOS and Ctrl elsewhere. */
const PLATFORM: Platform = /Mac|iPhone|iPad/.test(navigator.platform) ? "mac" : "other";

/** A searchable row plus the action it runs. */
interface PaletteRow {
  /** Unique DOM/ARIA key — a tool id can appear under both Tools and Open tabs. */
  key: string;
  item: PaletteItem;
  run: () => void;
}

/** The localised tool title, description and category a palette row shows. */
interface ToolText {
  title: string;
  description: string;
  category: string;
}

/** One row per command, with its current binding as a display chip. */
function commandRows(): PaletteRow[] {
  return COMMANDS.map((command) => {
    const binding = getBinding(command.id);
    return {
      key: `command:${command.id}`,
      item: {
        id: command.id,
        title: command.title,
        category: command.category,
        keywords: command.keywords,
        binding: binding ? formatBinding(binding, PLATFORM) : null,
        kind: "command",
      },
      run: () => void command.run(),
    };
  });
}

/** One row per Workbench tool (the graph editors plus every analyzer). */
function toolRows(localize: (id: ToolId) => ToolText): PaletteRow[] {
  return TOOLS.map((tool) => {
    const text = localize(tool.id);
    return {
      key: `tool:${tool.id}`,
      item: {
        id: tool.id,
        title: text.title,
        category: text.category,
        description: text.description,
        kind: "tool",
      },
      run: () => void openTool(tool.id),
    };
  });
}

/** One row per tab already open in the Workbench. */
function tabRows(localize: (id: ToolId) => ToolText): PaletteRow[] {
  return openTools().flatMap((id) => {
    const tool = TOOLS.find((entry) => entry.id === id);
    if (!tool) return [];
    const text = localize(tool.id);
    return [
      {
        key: `tab:${tool.id}`,
        item: {
          id: tool.id,
          title: text.title,
          category: text.category,
          kind: "tool" as const,
        },
        run: () => void openTool(tool.id),
      },
    ];
  });
}

/** Rank one section's rows, preserving the section's own id space. */
function rankRows(query: string, rows: PaletteRow[]): PaletteRow[] {
  const byId = new Map(rows.map((row) => [row.item.id, row]));
  return rankPaletteItems(
    query,
    rows.map((row) => row.item),
  ).map((item) => byId.get(item.id)!);
}

/** The DOM id of a row — also the input's `aria-activedescendant` target. */
const optionId = (key: string | undefined) => `palette-option-${key ?? ""}`;

export default function CommandPalette() {
  const t = useAnalyzerT();
  const [search, setSearch] = createSignal("");
  const [highlight, setHighlight] = createSignal(0);
  let input!: HTMLInputElement;
  let listApi: ScrollAreaApi | undefined;

  // Reset on every open (and focus after Kobalte's focus trap has run).
  createEffect(() => {
    if (!paletteOpen()) return;
    setSearch("");
    setHighlight(0);
    queueMicrotask(() => input?.focus());
  });

  // Sections keep their fixed order (Commands, Tools, Open tabs) and are ranked
  // independently; `start` is the row's index in the flattened highlight order.
  const localize = (id: ToolId): ToolText => {
    if (id === "filter" || id === "synth" || id === "analysis") {
      const tool = TOOLS.find((entry) => entry.id === id)!;
      return { title: tool.title, description: tool.description, category: t("palette.graph") };
    }
    if (isAnalyzerId(id)) {
      return {
        title: analyzerTitle(id),
        description: analyzerDescription(id),
        category: sectionLabel(analyzerById(id).section),
      };
    }
    return { title: id, description: "", category: "" };
  };

  const groups = createMemo(() => {
    const query = search();
    const sections = [
      { title: t("palette.commands"), rows: rankRows(query, commandRows()) },
      { title: t("palette.tools"), rows: rankRows(query, toolRows(localize)) },
      { title: t("palette.openTabs"), rows: rankRows(query, tabRows(localize)) },
    ].filter((section) => section.rows.length > 0);

    let offset = 0;
    return sections.map((section) => {
      const start = offset;
      offset += section.rows.length;
      return { ...section, start };
    });
  });

  const flatRows = createMemo(() => groups().flatMap((group) => group.rows));

  /** The highlighted row, clamped when the filtered list shrinks under it. */
  const activePosition = () => {
    const length = flatRows().length;
    return length === 0 ? -1 : Math.min(highlight(), length - 1);
  };

  // Keep the highlighted row inside the scroll area as the selection moves (arrow
  // keys, hovering). The row is rendered by the time this effect runs; the microtask
  // lets the list settle before measuring.
  createEffect(
    on(
      activePosition,
      () => {
        if (activePosition() < 0) return;
        const id = optionId(flatRows()[activePosition()]?.key);
        queueMicrotask(() => {
          const row = document.getElementById(id);
          if (row instanceof HTMLElement) listApi?.ensureVisible(row);
        });
      },
      { defer: true },
    ),
  );

  /** Run a row after closing the palette (so the action sees no modal). */
  function run(row: PaletteRow | undefined) {
    if (!row) return;
    setPaletteOpen(false);
    row.run();
  }

  function onKeyDown(event: KeyboardEvent) {
    const length = flatRows().length;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (length > 0) setHighlight((activePosition() + 1) % length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (length > 0) setHighlight((activePosition() - 1 + length) % length);
    } else if (event.key === "Enter") {
      // A focused row button already runs itself on Enter; only the input needs this.
      if (event.target !== input) return;
      event.preventDefault();
      run(flatRows()[activePosition()]);
    }
  }

  return (
    <Dialog open={paletteOpen()} onOpenChange={setPaletteOpen}>
      <Dialog.Portal>
        <Dialog.Overlay class="about-overlay" />
        <Dialog.Content class="palette-dialog" data-testid="palette.dialog" onKeyDown={onKeyDown}>
          <Dialog.Title class="palette-title">{t("palette.title")}</Dialog.Title>
          <Dialog.Description class="palette-hint">{t("palette.hint")}</Dialog.Description>

          <input
            ref={(node) => (input = node)}
            class="palette-input"
            data-testid="palette.input"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-listbox"
            aria-activedescendant={
              activePosition() >= 0 ? optionId(flatRows()[activePosition()]?.key) : undefined
            }
            aria-autocomplete="list"
            placeholder={t("palette.placeholder")}
            value={search()}
            onInput={(event) => {
              setSearch(event.currentTarget.value);
              setHighlight(0);
            }}
          />

          <ScrollArea class="palette-list" resetKey={search()} apiRef={(api) => (listApi = api)}>
            {/* `aria-controls` targets this inner listbox; the ScrollArea owns the scroll. */}
            <div class="palette-listbox" id="palette-listbox" role="listbox">
              <For each={groups()}>
                {(group) => (
                  <>
                    <div class="palette-section-title" role="presentation">
                      {group.title}
                    </div>
                    <For each={group.rows}>
                      {(row, index) => {
                        const position = () => group.start + index();
                        return (
                          <button
                            type="button"
                            id={optionId(row.key)}
                            class="palette-item"
                            classList={{ "palette-item-active": position() === activePosition() }}
                            data-testid={`palette.item.${row.item.id}`}
                            role="option"
                            aria-selected={position() === activePosition()}
                            onMouseEnter={() => setHighlight(position())}
                            onClick={() => run(row)}
                          >
                            <span class="palette-item-title">{row.item.title}</span>
                            <Show when={row.item.category}>
                              {(category) => (
                                <span class="palette-item-category">{category()}</span>
                              )}
                            </Show>
                            <Show when={row.item.binding}>
                              {(binding) => <kbd class="palette-chip">{binding()}</kbd>}
                            </Show>
                          </button>
                        );
                      }}
                    </For>
                  </>
                )}
              </For>
              <Show when={flatRows().length === 0}>
                <div class="palette-empty">{t("palette.empty")}</div>
              </Show>
            </div>
          </ScrollArea>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}

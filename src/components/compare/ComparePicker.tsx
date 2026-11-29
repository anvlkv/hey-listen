import { Dialog } from "@kobalte/core/dialog";
import { For, Show } from "solid-js";
import Icon from "../Icon";
import { useNsT } from "../../lib/i18nT";
import {
  closeComparePicker,
  compareNotice,
  compareSaved,
  compareTargets,
  pickCompareTarget,
  pickSavedComparison,
  pickerTool,
  savedWindowLabel,
  shapeLabel,
  targetWindowLabel,
} from "../../state/compare/picker";

/**
 * The **Compare with…** picker (M23 Phase 3).
 *
 * A modal dialog over the projects the comparison can reference: each shows its name,
 * source shape and analysis window; a project with no source is listed but disabled.
 * The project's **saved comparisons** are listed per pair too, so several of them stay
 * distinguishable. Picking one opens a new compare tab (or retargets the comparison the
 * picker was opened from). With one project open and no saved comparison the caller
 * shows a notice instead.
 */
export default function ComparePicker() {
  const t = useNsT("compare");
  const open = () => pickerTool() != null;
  /** An open project whose display name matches a saved reference (a reconnect hint). */
  const openMatch = (name: string) =>
    compareTargets().find((target) => target.name === name) ?? null;

  return (
    <Dialog open={open()} onOpenChange={(next) => !next && closeComparePicker()}>
      <Dialog.Portal>
        <Dialog.Overlay class="compare-overlay" />
        <Dialog.Content class="compare-dialog" data-testid="compare.picker">
          <header class="compare-dialog-head">
            <Dialog.Title class="compare-dialog-title">{t("picker.title")}</Dialog.Title>
            <Dialog.CloseButton class="about-close" aria-label={t("picker.close")}>
              <Icon name="xmark" />
            </Dialog.CloseButton>
          </header>
          <Dialog.Description class="compare-dialog-hint">{t("picker.hint")}</Dialog.Description>
          <ul class="compare-targets">
            <For each={compareSaved()}>
              {(saved) => (
                <li>
                  <button
                    type="button"
                    class="compare-target compare-target-saved"
                    data-testid={`compare.target.saved.${saved.id}`}
                    onClick={() => {
                      const tool = pickerTool();
                      if (tool) void pickSavedComparison(tool, saved);
                    }}
                  >
                    <span class="compare-target-name">
                      {t("picker.saved", { name: saved.referenceName })}
                    </span>
                    <span class="compare-target-meta">
                      {shapeLabel(saved.source)} · {savedWindowLabel(saved)} · {saved.id}
                    </span>
                  </button>
                  <Show when={openMatch(saved.referenceName)}>
                    {(target) => (
                      <p class="compare-dialog-hint" data-testid="compare.saved.hint">
                        {t("picker.savedHint", { name: target().name })}
                      </p>
                    )}
                  </Show>
                </li>
              )}
            </For>
            <For each={compareTargets()}>
              {(target) => (
                <li>
                  <button
                    type="button"
                    class="compare-target"
                    data-testid={`compare.target.${target.label}`}
                    disabled={!target.ready}
                    title={target.ready ? undefined : t("picker.noSourceTitle")}
                    onClick={() => {
                      const tool = pickerTool();
                      if (tool) void pickCompareTarget(tool, target);
                    }}
                  >
                    <span class="compare-target-name">{target.name}</span>
                    <span class="compare-target-meta">
                      {shapeLabel(target.source)} · {targetWindowLabel(target)}
                      {target.hasFilter ? ` · ${t("picker.filtered")}` : ""}
                    </span>
                  </button>
                </li>
              )}
            </For>
          </ul>
          <Show when={compareTargets().length === 0 && compareSaved().length === 0}>
            <p class="compare-dialog-hint">{t("picker.empty")}</p>
          </Show>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}

/** The transient hint shown when a comparison cannot open (no analyzer focused, or
 *  only one project open). Rendered by the Workbench. */
export function CompareNotice() {
  return (
    <Show when={compareNotice()}>
      {(text) => (
        <div class="compare-hint" role="status" data-testid="compare.notice">
          {text()}
        </div>
      )}
    </Show>
  );
}

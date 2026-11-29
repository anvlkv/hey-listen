import { createResource, createSignal, Show, type JSX } from "solid-js";
import { useAnalyzerT } from "../../lib/analyzerText";
import Hint from "../Hint";
import Popover from "../Popover";
import CompareMenu from "./CompareMenu";
import ExportMenu from "./ExportMenu";
import { markdownPlain, renderMarkdown } from "../../lib/markdown";
import { analyzerById, type AnalyzerId } from "../../state/analyzer";
import { analyzerTitle } from "../../state/analyzer/catalog";

/**
 * Analyzer tab shell: a toolbar (title, run status, **params** and **about**
 * popovers) over the tool's chart body. Each analyzer supplies its own result via
 * [`createAnalysis`](./state/analyzer/) and renders its chart as `children`;
 * per-tool params are passed as the `params` slot into the params popover.
 *
 * The **shared** analysis params (ADR-6) are global and synced, so they live in the
 * app Toolbar's "Analysis params" popover, not here. See
 *
 * Busy indication: while the **first** result is computing, the body's empty state is
 * hidden (`analyzer-first-load`) and a spinner is centred over it — the children stay
 * mounted, so a chart's canvas and its interactions are not torn down and rebuilt
 * mid-run. While a result is being **recomputed** (a previous one is still shown), a
 * small spinner sits in the bottom-right corner.
 *
 * When the run streams its stages (D-21) the toolbar's `computing…` status becomes a
 * compact phase label with the percentage, a thin bar and a **Cancel** button; a run
 * that reports no progress keeps the plain `computing…` text, so the spinners above are
 * unaffected either way.
 */
export default function AnalyzerTab(props: {
  id: AnalyzerId;
  loading: boolean;
  error: string | null;
  /** Whether a result is already shown (drives first-run vs recompute spinner). */
  hasResult: boolean;
  /** The in-flight run's stage, when the core streams one (`null` = report nothing). */
  progress?: { phase: string; fraction: number } | null;
  /** Stop the in-flight run; wired to the progress chip's Cancel button. */
  onCancel?: () => void;
  /** Extra per-tool params, rendered in the params popover. */
  params?: JSX.Element;
  children: JSX.Element;
}) {
  const t = useAnalyzerT();
  const def = () => analyzerById(props.id);
  const title = () => analyzerTitle(props.id);
  // The per-tool params subtree is built **at tab mount**, not when the popover opens.
  // Its form is a component of its own, and a namespace hook's first render reads a
  // pending resource; created lazily inside the popover it would suspend, swapping this
  // tab — the popover trigger included — for the Workbench's `<Suspense>` fallback, so
  // the popover would close the instant it opened. (The About copy below is guarded for
  // the same reason.)
  // eslint-disable-next-line solid/reactivity -- a one-shot read: this prop never changes
  const params = props.params;
  /** The about copy from the catalogue, with the registry's English prose as fallback. */
  const aboutText = () => t(`about.${props.id}`, { defaultValue: def().about });

  /** The run's completion as a whole percentage, clamped to the bar's 0…100 range. */
  const percent = () => Math.round(Math.min(Math.max(props.progress?.fraction ?? 0, 0), 1) * 100);

  // The About panel renders the catalogue's markdown copy. The renderer is a
  // dynamic import, so it is only loaded once the panel is first opened.
  const [aboutOpen, setAboutOpen] = createSignal(false);
  const [aboutHtml] = createResource(
    () => (aboutOpen() ? aboutText() : false),
    (source) => renderMarkdown(source),
  );

  // The rendered copy, but only once it is ready: **reading a pending resource suspends**,
  // and this tab sits inside the Workbench's `<Suspense>` (the lazy graph tabs), so a
  // suspended read would swap the whole tab — the open popover included — for the loading
  // fallback. While the import is in flight the panel shows the same copy as plain text.
  const aboutReady = () => !aboutHtml.loading && aboutHtml();

  return (
    <div
      class="analyzer"
      classList={{ "analyzer-first-load": props.loading && !props.hasResult }}
      data-testid={`analyzer.${props.id}`}
    >
      <div class="analyzer-toolbar">
        <span class="analyzer-title">{title()}</span>
        <Show when={props.loading}>
          <Show
            when={props.progress}
            fallback={<span class="analyzer-status">{t("tab.computing")}</span>}
          >
            {(progress) => (
              <div class="analyzer-progress" data-testid="analyzer.progress">
                <span class="analyzer-progress-label">
                  {progress().phase} · {percent()}%
                </span>
                <div
                  class="analyzer-progress-track"
                  data-testid="analyzer.progress-bar"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent()}
                  aria-label={t("tab.progress", { title: title() })}
                >
                  <div class="analyzer-progress-fill" style={{ width: `${percent()}%` }} />
                </div>
                <Show when={props.onCancel}>
                  {(cancel) => (
                    <button
                      type="button"
                      class="analyzer-cancel"
                      data-testid="analyzer.cancel"
                      title={t("tab.cancelTitle")}
                      onClick={cancel()}
                    >
                      {t("tab.cancel")}
                    </button>
                  )}
                </Show>
              </div>
            )}
          </Show>
        </Show>
        <Show when={props.error}>
          {(message) => (
            <span class="analyzer-error" data-testid="analyzer.error" title={message()}>
              {message()}
            </span>
          )}
        </Show>

        <div class="analyzer-actions">
          <CompareMenu id={props.id} />
          <Show when={params != null}>
            <Popover
              label={t("tab.toolParams")}
              title={t("tab.toolParams")}
              icon="sliders"
              testid={`analyzer.params.${props.id}`}
            >
              {props.params}
              <Hint>{t("tab.sharedInToolbar")}</Hint>
            </Popover>
          </Show>
          <Popover
            label={t("tab.about", { title: title() })}
            title={t("tab.about", { title: title() })}
            icon="circle-question"
            panelClass="pop-panel-about"
            testid={`analyzer.about.${props.id}`}
            onOpen={() => setAboutOpen(true)}
          >
            <div class="about-title">{title()}</div>
            <Show
              when={aboutReady()}
              fallback={<p class="about-body">{markdownPlain(aboutText())}</p>}
            >
              {(html) => (
                <div
                  class="about-body markdown-body"
                  // `renderMarkdown` output (marked + DOMPurify sanitized).
                  // eslint-disable-next-line solid/no-innerhtml -- sanitized registry copy
                  innerHTML={html()}
                />
              )}
            </Show>
          </Popover>
          <ExportMenu id={props.id} />
        </div>
      </div>
      <div class="analyzer-body" data-testid="analyzer.body">
        {props.children}
      </div>

      <Show when={props.loading && !props.hasResult}>
        <div
          class="analyzer-busy analyzer-busy-center"
          data-testid="analyzer.busy"
          role="status"
          aria-label={t("tab.busyComputing")}
        >
          <span class="spinner" />
        </div>
      </Show>
      <Show when={props.loading && props.hasResult}>
        <div
          class="analyzer-busy analyzer-busy-corner"
          data-testid="analyzer.busy"
          role="status"
          aria-label={t("tab.busyRecomputing")}
        >
          <span class="spinner spinner-sm" />
        </div>
      </Show>
    </div>
  );
}

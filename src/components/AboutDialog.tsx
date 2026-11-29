import { Dialog } from "@kobalte/core/dialog";
import { createResource } from "solid-js";
import Icon from "./Icon";
import AboutUpdates from "./AboutUpdates";
import { invoke } from "../lib/ipc";
import { useNsT } from "../lib/i18nT";
import { APP_NAME, APP_VERSION } from "../lib/appInfo";
import { FONT_AWESOME } from "../lib/attributions";
import type { BuildInfo } from "../bindings/BuildInfo";

/**
 * The **About** dialog: app identity, the running build's identity (app version, `.heyl`
 * format version, commit/profile/target) and the required Font Awesome attribution,
 * linking to `ACKNOWLEDGEMENTS.md` for the full dependency contributor list. Opened from
 * the native **Help → About** menu item.
 *
 * It is a modal Kobalte `Dialog` (ADR-8) rendered by `App`, so it exists in project
 * windows only. License URLs are opened in the system browser by the core
 * (`open_external_url`) — a webview anchor would not leave the app.
 */
export default function AboutDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useNsT("projects");
  const openLink = (url: string) => {
    void invoke("open_external_url", { url }).catch((err) =>
      console.error("could not open the link", err),
    );
  };

  // Fetched when the dialog opens (the running core knows the format version and the
  // build identity embedded at compile time).
  const [build] = createResource(
    () => props.open,
    async (open) => (open ? invoke<BuildInfo>("build_info") : null),
  );
  const pending = () => (build.error ? t("about.unavailable") : "…");
  const appVersion = () => `v${build()?.version ?? APP_VERSION}`;
  const formatVersion = () => (build() ? `v${build()!.formatVersion}` : pending());
  const commit = () => {
    const info = build();
    if (!info) return pending();
    return info.commitDirty ? t("about.dirty", { commit: info.commit }) : info.commit;
  };
  const buildLabel = () => {
    const info = build();
    return info ? `${info.profile} · ${info.target}` : pending();
  };

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay class="about-overlay" />
        <Dialog.Content class="about-dialog" data-testid="about.dialog">
          <header class="about-head">
            <Icon name="font-awesome" class="about-logo" />
            <div class="about-identity">
              <Dialog.Title class="about-name">{APP_NAME}</Dialog.Title>
              <div class="about-version">
                v{APP_VERSION} · {t("about.tagline")}
              </div>
            </div>
            <Dialog.CloseButton class="about-close" aria-label={t("about.close")}>
              <Icon name="xmark" />
            </Dialog.CloseButton>
          </header>

          <Dialog.Description class="about-blurb">{t("about.blurb")}</Dialog.Description>

          <section class="about-section" data-testid="about.build">
            <h3 class="about-heading">{t("about.build")}</h3>
            <dl class="about-meta">
              <dt>{t("about.app")}</dt>
              <dd data-testid="about.version">{appVersion()}</dd>
              <dt>{t("about.projectFormat")}</dt>
              <dd data-testid="about.formatVersion">{formatVersion()}</dd>
              <dt>{t("about.commit")}</dt>
              <dd class="about-meta-value" data-testid="about.commit">
                {commit()}
              </dd>
              <dt>{t("about.buildLabel")}</dt>
              <dd class="about-meta-value">{buildLabel()}</dd>
            </dl>
          </section>

          <section class="about-section">
            <h3 class="about-heading">{t("about.updates")}</h3>
            <AboutUpdates />
          </section>

          <section class="about-section">
            <h3 class="about-heading">{FONT_AWESOME.name}</h3>
            <p class="about-text">{FONT_AWESOME.annotation}</p>
            <p class="about-text">
              {FONT_AWESOME.license} ·{" "}
              <button type="button" class="about-link" onClick={() => openLink(FONT_AWESOME.url)}>
                {FONT_AWESOME.url}
              </button>
            </p>
          </section>

          <section class="about-section">
            <p class="about-text">{t("about.acknowledgements")}</p>
            <button
              type="button"
              class="about-link about-link-button"
              onClick={() =>
                openLink("https://github.com/anvlkv/hey-listen/blob/main/ACKNOWLEDGEMENTS.md")
              }
            >
              {t("about.viewAcknowledgements")}
            </button>
          </section>

          <p class="about-foot">
            {t("about.fontAwesomeLicense")}{" "}
            <span class="about-mono">public/fonts/fontawesome/LICENSE.txt</span> · {t("about.foot")}
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}

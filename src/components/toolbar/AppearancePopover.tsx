import { createSignal, For, onMount, Show } from "solid-js";
import Button from "../Button";
import Icon from "../Icon";
import Popover from "../Popover";
import SelectField from "../SelectField";
import Tooltip from "../Tooltip";
import {
  activeSlot,
  activeTheme,
  activeThemeId,
  deleteTheme,
  exportThemeFile,
  importThemeFile,
  isBuiltinTheme,
  listThemeSummaries,
  pickThemeExportPath,
  pickThemeImportPath,
  refreshThemes,
  revealThemeDir,
  setSlotTheme,
  setThemeMode,
  THEME_MODES,
  themeDir,
  themePreference,
  type ThemeMode,
} from "../../state/themes";
import { FONT_SCALE_MAX, FONT_SCALE_MIN, fontScale, nudgeFontScale } from "../../state/settings";
import { useNsT } from "../../lib/i18nT";
import type { IconName } from "../../lib/icons";

const MODE_LABEL: Record<ThemeMode, "auto" | "dark" | "light"> = {
  auto: "auto",
  dark: "dark",
  light: "light",
};

/** The icon for each theme mode. */
const MODE_ICON: Record<ThemeMode, IconName> = {
  auto: "circle-half-stroke",
  dark: "moon",
  light: "sun",
};

/**
 * The toolbar **Appearance** popover: UI scale and theme (mode, per-slot theme,
 * import/export/delete, and the theme folder). The core owns the theme state (see
 * `state/themes/`); this is the view plus the file-dialog actions.
 */
export default function AppearancePopover() {
  const t = useNsT("projects");
  const [themeMessage, setThemeMessage] = createSignal<string | null>(null);
  const [themePath, setThemePath] = createSignal("");

  onMount(() => {
    void themeDir()
      .then(setThemePath)
      .catch(() => setThemePath(""));
  });

  const themeOptions = () =>
    listThemeSummaries().map((theme) => ({ value: theme.id, label: theme.name }));

  async function onImportTheme() {
    setThemeMessage(null);
    const path = await pickThemeImportPath();
    if (!path) return;
    try {
      const summary = await importThemeFile(path);
      // Adopt the imported theme in the slot the user is currently looking at.
      setSlotTheme(activeSlot(), summary.id);
      setThemeMessage(t("appearance.imported", { name: summary.name }));
    } catch (err) {
      setThemeMessage(t("appearance.importFailed", { message: String(err) }));
    }
  }

  async function onExportTheme() {
    setThemeMessage(null);
    const theme = activeTheme();
    const path = await pickThemeExportPath(`${theme.meta.id}.heyltheme`);
    if (!path) return;
    try {
      await exportThemeFile(theme.meta.id, path);
      setThemeMessage(t("appearance.exported", { name: theme.meta.name }));
    } catch (err) {
      setThemeMessage(t("appearance.exportFailed", { message: String(err) }));
    }
  }

  async function onDeleteTheme() {
    const id = activeThemeId();
    if (isBuiltinTheme(id)) return;
    setThemeMessage(null);
    try {
      await deleteTheme(id);
      setThemeMessage(t("appearance.deleted"));
    } catch (err) {
      setThemeMessage(t("appearance.deleteFailed", { message: String(err) }));
    }
  }

  return (
    <Popover
      label={t("appearance.label")}
      title={t("appearance.title")}
      icon="circle-half-stroke"
      testid="toolbar.view"
      onOpen={() => void refreshThemes()}
    >
      <div class="params-form">
        <div class="params-heading">
          {t("appearance.uiScale")} <span class="params-dim">{Math.round(fontScale() * 100)}%</span>
        </div>
        <div class="params-field">
          <span class="params-label">{t("appearance.textSize")}</span>
          <div class="toolbar-group">
            <Tooltip label={t("appearance.decrease")}>
              <Button
                class="toolbar-btn toolbar-btn-scale icon-btn"
                disabled={fontScale() <= FONT_SCALE_MIN}
                aria-label={t("appearance.decrease")}
                onClick={() => nudgeFontScale(-1)}
              >
                <Icon name="minus" />
              </Button>
            </Tooltip>
            <Tooltip label={t("appearance.increase")}>
              <Button
                class="toolbar-btn toolbar-btn-scale icon-btn"
                disabled={fontScale() >= FONT_SCALE_MAX}
                aria-label={t("appearance.increase")}
                onClick={() => nudgeFontScale(1)}
              >
                <Icon name="plus" />
              </Button>
            </Tooltip>
          </div>
        </div>

        <div class="params-heading">
          {t("appearance.theme")} <span class="params-dim">{activeTheme().meta.name}</span>
        </div>
        <div class="params-field">
          <span class="params-label">{t("appearance.mode")}</span>
          <div class="toolbar-group">
            <For each={THEME_MODES}>
              {(mode) => (
                <Tooltip
                  label={t("appearance.modeName", {
                    mode: t(`appearance.modes.${MODE_LABEL[mode]}`),
                  })}
                >
                  <Button
                    class="toolbar-btn toolbar-btn-theme icon-btn"
                    aria-pressed={themePreference().mode === mode}
                    aria-label={t("appearance.modeName", {
                      mode: t(`appearance.modes.${MODE_LABEL[mode]}`),
                    })}
                    onClick={() => setThemeMode(mode)}
                  >
                    <Icon name={MODE_ICON[mode]} />
                  </Button>
                </Tooltip>
              )}
            </For>
          </div>
        </div>
        <div class="params-field">
          <span class="params-label">{t("appearance.darkTheme")}</span>
          <SelectField
            options={themeOptions()}
            value={themePreference().darkThemeId}
            onChange={(id) => setSlotTheme("dark", id)}
            ariaLabel={t("appearance.darkSlotAria")}
            disabled={themePreference().mode === "light"}
          />
        </div>
        <div class="params-field">
          <span class="params-label">{t("appearance.lightTheme")}</span>
          <SelectField
            options={themeOptions()}
            value={themePreference().lightThemeId}
            onChange={(id) => setSlotTheme("light", id)}
            ariaLabel={t("appearance.lightSlotAria")}
            disabled={themePreference().mode === "dark"}
          />
        </div>
        <div class="params-field">
          <span class="params-label">{t("appearance.themes")}</span>
          <div class="params-actions">
            <Tooltip label={t("appearance.importHint")}>
              <Button
                class="toolbar-btn icon-btn"
                aria-label={t("appearance.importAria")}
                onClick={() => void onImportTheme()}
              >
                <Icon name="file-import" />
              </Button>
            </Tooltip>
            <Tooltip label={t("appearance.exportHint")}>
              <Button
                class="toolbar-btn icon-btn"
                aria-label={t("appearance.exportAria")}
                onClick={() => void onExportTheme()}
              >
                <Icon name="file-export" />
              </Button>
            </Tooltip>
            <Tooltip
              label={
                isBuiltinTheme(activeThemeId())
                  ? t("appearance.deleteBuiltin")
                  : t("appearance.deleteHint")
              }
            >
              <Button
                class="toolbar-btn icon-btn"
                disabled={isBuiltinTheme(activeThemeId())}
                aria-label={t("appearance.deleteAria")}
                onClick={() => void onDeleteTheme()}
              >
                <Icon name="trash" />
              </Button>
            </Tooltip>
            <Tooltip label={t("appearance.revealHint")}>
              <Button
                class="toolbar-btn icon-btn"
                aria-label={t("appearance.revealAria")}
                onClick={() => void revealThemeDir()}
              >
                <Icon name="folder-open" />
              </Button>
            </Tooltip>
          </div>
        </div>
        <Show when={themePath()}>
          <div class="params-note params-dim params-path" title={themePath()}>
            {themePath()}
          </div>
        </Show>
        <Show when={themeMessage()}>
          <div class="params-note" data-testid="toolbar.theme.message">
            {themeMessage()}
          </div>
        </Show>
      </div>
    </Popover>
  );
}

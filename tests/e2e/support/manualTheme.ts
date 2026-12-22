/**
 * The manual capture's forced appearance (M44): the shipped look every manual screenshot
 * shares, driven through the localized Appearance popover so the locale loop reuses it.
 */
import type { AppLocale } from "../../../src/lib/locales.ts";
import { click, count, waitFor } from "./dom.ts";
import { uiString } from "./locale.ts";
import { dismissPopovers, openSelect, pickOption } from "./popups.ts";
import { SEL } from "./selectors.ts";

const aria = (label: string) => `[aria-label=${JSON.stringify(label)}]`;

/** Force the shipped look, so every screenshot in one run shares it. */
export async function forceDefaultTheme(locale: AppLocale): Promise<void> {
  const darkMode = uiString(locale, "projects", "appearance.modeName", {
    mode: uiString(locale, "projects", "appearance.modes.dark"),
  });
  await dismissPopovers();
  await click(SEL.toolbarView);
  await waitFor(async () => (await count(".pop-panel")) > 0, "the Appearance popover did not open");
  await click(`.pop-panel ${aria(darkMode)}`);
  await openSelect(`.pop-panel ${aria(uiString(locale, "projects", "appearance.darkSlotAria"))}`);
  await pickOption("Retrowave Neon");
  await dismissPopovers();
}

import { existsSync } from "node:fs";
import path from "node:path";

import { defaultLocale, type AppLocale } from "../i18n/locales";

/**
 * Locale-aware paths for captured screenshots.
 *
 * English lives at the root (`images/analyzers/time.png`, `manual-assets/001-shell.png`).
 * A locale's captures live beside it (`images/ja/analyzers/time.png`,
 * `manual-assets/ja/001-shell.png`); until a locale's capture exists the English image is
 * served, so a partial capture never leaves a broken image.
 *
 * The locations come from the build define in `astro.config.mjs`: a bundled SSR module's
 * `import.meta.url` points at the build chunk, not this source file, so resolving the
 * captures by `import.meta.url` always missed and served English.
 */
declare const __HEY_LISTEN_REPO_ROOT__: string;

const LANDING = path.join(__HEY_LISTEN_REPO_ROOT__, "landing");
const IMAGES_DIR = path.join(LANDING, "public", "images");
const MANUAL_ASSETS_DIR = path.join(__HEY_LISTEN_REPO_ROOT__, "docs", "manual", "assets");

/** A landing screenshot under `images/`, localized when that locale captured one. */
export function screenshotPath(locale: AppLocale, file: string): string {
  if (locale !== defaultLocale && existsSync(path.join(IMAGES_DIR, locale, file))) {
    return `images/${locale}/${file}`;
  }
  return `images/${file}`;
}

/** A manual screenshot (`004-filter.png` …), localized when that locale captured one. */
export function manualAssetPath(locale: AppLocale, file: string): string {
  if (locale !== defaultLocale && existsSync(path.join(MANUAL_ASSETS_DIR, locale, file))) {
    return `manual-assets/${locale}/${file}`;
  }
  return `manual-assets/${file}`;
}

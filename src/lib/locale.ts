/**
 * Locale detection and change wiring (M44).
 *
 * Detection order is **saved preference → OS locale → webview locale → English**. The
 * saved preference and the OS locale are resolved by the Rust core (it owns the store and
 * builds the native menu before any webview exists); this module only supplies the
 * webview's candidate languages for the final fallback and listens for changes.
 */
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { invoke } from "./ipc";
import { defaultLocale, normaliseLocale, type AppLocale } from "./locales";

/** The webview's language candidates, most preferred first. */
function candidates(): string[] {
  const languages = navigator.languages ?? [];
  const all = [...languages, navigator.language].filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  return [...new Set(all)];
}

/** The best webview-only guess (used when the core cannot answer, e.g. the browser preview). */
export function getWebviewLocale(): AppLocale {
  return normaliseLocale(candidates()[0]);
}

/**
 * The locale to render in, resolved by the core against the saved preference and the OS
 * locale, with the webview's candidates as the last fallback before English.
 */
export async function getInitialLocale(): Promise<AppLocale> {
  try {
    return normaliseLocale(await invoke<string>("initial_locale", { candidates: candidates() }));
  } catch {
    // The browser preview has no core; a rejected query must never block the first paint.
    return getWebviewLocale() || defaultLocale;
  }
}

/** Subscribe to `app:locale` (the native View → Language switch). Returns the unlistener. */
export function watchLocale(handler: (locale: AppLocale) => void): Promise<UnlistenFn> {
  return listen<string>("app:locale", (event) => handler(normaliseLocale(event.payload)));
}

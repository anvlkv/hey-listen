//! The **manual** window (Help → Hey Listen Manual).
//!
//! The chapters are the same ones the published site shows, built into the app bundle
//! (`help/{locale}/docs/`, written by `npm run help`) and rendered with docs-only chrome.
//! The window is a **reader**: it never leaves that tree, and an outside address is handed
//! to the system browser instead of replacing the page. It opens in the app's locale and
//! follows a language change by swapping only the locale segment of its current page.

use tauri::{AppHandle, Manager, Runtime, Url, WebviewUrl, WebviewWindowBuilder};

use super::raise;
use crate::i18n;

/// Label of the app-wide manual window.
pub(super) const HELP_LABEL: &str = "help";

/// Open (or raise) the **manual** window: the chapters the app ships with, rendered by
/// the same docs layout as the published site (M35).
///
/// A singleton like the Keyboard Shortcuts window, and equally app-wide: it is not a
/// project view, so it is never aliased and survives a project load. Every chapter and
/// screenshot works offline because the pages come from the bundle itself.
pub(crate) fn open_help_window_for<R: tauri::Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window(HELP_LABEL) {
        raise(&existing);
        return Ok(());
    }

    let locale = i18n::active();
    let path = format!("help/{locale}/docs/index.html");
    // In `tauri dev` the tree is served by Vite, so the app origin is the dev server.
    let dev = app.config().build.dev_url.clone();
    let opener_app = app.clone();
    WebviewWindowBuilder::new(app, HELP_LABEL, WebviewUrl::App(path.into()))
        .title(i18n::tr("help-window-title"))
        // Wide enough for the three-column docs layout (the landing hides the on-page
        // contents at 1080 px).
        .inner_size(1140.0, 820.0)
        .min_inner_size(620.0, 480.0)
        .on_navigation(move |url| manual_navigation(url, dev.as_ref(), &opener_app))
        .build()
        .map_err(|err| err.to_string())?;
    Ok(())
}

/// Keep an open manual window on the same page after a language change.
///
/// Called from the locale paths that already run off the menu/event thread; no window
/// exists means nothing to do. Only the locale segment changes, so a chapter and its
/// anchor survive the switch.
pub(crate) fn retarget_help_locale<R: Runtime>(app: &AppHandle<R>, locale: &str) {
    let Some(window) = app.get_webview_window(HELP_LABEL) else {
        return;
    };
    let Ok(url) = window.url() else {
        return;
    };
    let Some(path) = swap_locale_segment(url.path(), locale) else {
        return;
    };
    let mut target = url;
    target.set_path(&path);
    if let Err(err) = window.set_title(&i18n::tr("help-window-title")) {
        log::warn!("could not retitle the manual: {err}");
    }
    if let Err(err) = window.navigate(target) {
        log::warn!("could not switch the manual to {locale}: {err}");
    }
}

/// Swap the locale segment of a `/help/{locale}/…` path. Returns `None` when the path is
/// not a manual path or its second segment is not a supported locale.
fn swap_locale_segment(path: &str, locale: &str) -> Option<String> {
    let tail = path.strip_prefix("/help/")?;
    let (current, rest) = match tail.split_once('/') {
        Some(pair) => pair,
        None => (tail, ""),
    };
    if !i18n::SUPPORTED.contains(&current) {
        return None;
    }
    let next = i18n::normalise(locale);
    Some(if rest.is_empty() {
        format!("/help/{next}")
    } else {
        format!("/help/{next}/{rest}")
    })
}

/// Whether the manual window may load `url`.
///
/// It may only navigate inside the bundled `help/` tree. Anything else is refused: an
/// `http(s)` address (the repository, an article) opens in the user's browser instead of
/// replacing the manual, and every other scheme is simply blocked.
fn manual_navigation<R: tauri::Runtime>(url: &Url, dev: Option<&Url>, app: &AppHandle<R>) -> bool {
    if manual_url_allowed(url, dev) {
        return true;
    }
    if url.scheme() == "http" || url.scheme() == "https" {
        if let Err(err) = crate::commands::app::open_external_url_in(app, url.as_str()) {
            log::warn!("could not open {url} in the browser: {err}");
        }
    }
    false
}

/// The manual's pages, and only those: the bundled `help/` path on the app's own origin
/// (the asset protocol in a build, the dev server under `tauri dev`).
fn manual_url_allowed(url: &Url, dev: Option<&Url>) -> bool {
    url.path().starts_with("/help/") && is_app_origin(url, dev)
}

/// Whether `url` comes from the app itself rather than the network.
fn is_app_origin(url: &Url, dev: Option<&Url>) -> bool {
    if let Some(dev) = dev {
        if url.scheme() == dev.scheme()
            && url.host_str() == dev.host_str()
            && url.port_or_known_default() == dev.port_or_known_default()
        {
            return true;
        }
    }
    // tauri:// on macOS, http://tauri.localhost on Windows and Linux.
    matches!(
        (url.scheme(), url.host_str()),
        ("tauri", Some("localhost")) | ("http" | "https", Some("tauri.localhost"))
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse(raw: &str) -> Url {
        Url::parse(raw).expect("a valid url")
    }

    #[test]
    fn the_manual_window_stays_inside_the_bundled_tree() {
        // A build: the asset protocol serves the frontend (macOS, then Windows/Linux).
        assert!(manual_url_allowed(
            &parse("tauri://localhost/help/docs/index.html"),
            None
        ));
        assert!(manual_url_allowed(
            &parse("http://tauri.localhost/help/docs/001-shell/"),
            None
        ));
        // A dev run: the same tree, served by Vite.
        let dev = parse("http://localhost:1420");
        assert!(manual_url_allowed(
            &parse("http://localhost:1420/help/docs/001-shell/#the-simple-path"),
            Some(&dev)
        ));
    }

    #[test]
    fn the_manual_window_refuses_the_app_and_the_network() {
        // Not the manual's tree, even on the app's own origin.
        assert!(!manual_url_allowed(
            &parse("tauri://localhost/index.html"),
            None
        ));
        // Another site, however similar the path looks.
        assert!(!manual_url_allowed(
            &parse("https://example.com/help/docs/index.html"),
            None
        ));
        // Another port on the dev machine is not the dev server.
        let dev = parse("http://localhost:1420");
        assert!(!manual_url_allowed(
            &parse("http://localhost:9999/help/docs/index.html"),
            Some(&dev)
        ));
    }

    #[test]
    fn language_changes_keep_the_manual_page() {
        let path = "/help/en/docs/001-shell/index.html";
        assert_eq!(
            swap_locale_segment(path, "ru").as_deref(),
            Some("/help/ru/docs/001-shell/index.html")
        );
        assert_eq!(
            swap_locale_segment(path, "zh-Hans").as_deref(),
            Some("/help/zh-CN/docs/001-shell/index.html")
        );
        // An unsupported request still names a real locale.
        assert_eq!(
            swap_locale_segment(path, "xx-YY").as_deref(),
            Some("/help/en/docs/001-shell/index.html")
        );
        assert_eq!(
            swap_locale_segment("/help/ru", "en").as_deref(),
            Some("/help/en")
        );
    }

    #[test]
    fn only_a_manual_path_with_a_locale_is_retargeted() {
        assert_eq!(swap_locale_segment("/index.html", "ru"), None);
        assert_eq!(swap_locale_segment("/help/docs/index.html", "ru"), None);
        assert_eq!(swap_locale_segment("/help/xx/docs/index.html", "ru"), None);
        assert_eq!(swap_locale_segment("/other/en/docs/", "ru"), None);
    }
}

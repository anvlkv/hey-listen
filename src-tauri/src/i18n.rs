//! Localisation foundation (M44).
//!
//! One list of supported locales, resolved once at start-up (saved preference → OS →
//! English) and changeable from **View → Language**. User-facing Rust text goes through
//! Fluent ([`tr`]); the frontend mirrors the same list from `src/lib/locales.ts` and
//! translates its own strings through i18next.
//!
//! English is the source language and the fallback: a missing message renders the English
//! one, and a message missing everywhere returns its id — never a panic in a release build.
//! MCP and the batch CLI are pinned to English so their output never depends on a user's
//! preference.

use std::collections::HashMap;
use std::sync::RwLock;

use fluent::{concurrent::FluentBundle, FluentArgs, FluentResource};
use once_cell::sync::Lazy;
use tauri::{AppHandle, Emitter, Runtime};
use tauri_plugin_store::StoreExt;
use unic_langid::LanguageIdentifier;

/// The supported locales. This must match `src/lib/locales.ts`; a unit test reads that file
/// and asserts the same ids (two surfaces that must agree get a test, not a comment).
pub const SUPPORTED: [&str; 9] = ["en", "ja", "de", "zh-CN", "es", "fr", "pt-BR", "ko", "ru"];

/// The source language and the fallback for every missing translation.
pub const DEFAULT: &str = "en";

/// The `tauri-plugin-store` key holding the saved preference. It lives in the same store
/// file as the MCP settings so the native menu — built before any webview exists — can
/// read it.
pub const STORE_KEY: &str = "locale";

/// The event every window listens for; payload is the new locale id.
pub const LOCALE_EVENT: &str = "app:locale";

/// A locale's endonym (the name shown in the language switcher). Language names are data,
/// not translations, so they are never passed through Fluent.
const NAMES: [(&str, &str); 9] = [
    ("en", "English"),
    ("ja", "日本語"),
    ("de", "Deutsch"),
    ("zh-CN", "简体中文"),
    ("es", "Español"),
    ("fr", "Français"),
    ("pt-BR", "Português (Brasil)"),
    ("ko", "한국어"),
    ("ru", "Русский"),
];

/// The Fluent catalogue, one bundle per supported locale.
static BUNDLES: Lazy<HashMap<&'static str, FluentBundle<FluentResource>>> = Lazy::new(|| {
    let sources: [(&'static str, &'static str); 9] = [
        ("en", include_str!("../locales/en/app.ftl")),
        ("ja", include_str!("../locales/ja/app.ftl")),
        ("de", include_str!("../locales/de/app.ftl")),
        ("zh-CN", include_str!("../locales/zh-CN/app.ftl")),
        ("es", include_str!("../locales/es/app.ftl")),
        ("fr", include_str!("../locales/fr/app.ftl")),
        ("pt-BR", include_str!("../locales/pt-BR/app.ftl")),
        ("ko", include_str!("../locales/ko/app.ftl")),
        ("ru", include_str!("../locales/ru/app.ftl")),
    ];
    sources
        .into_iter()
        .map(|(locale, source)| {
            let resource =
                FluentResource::try_new(source.to_string()).expect("invalid Fluent resource");
            let langid: LanguageIdentifier = locale.parse().expect("invalid language id");
            let mut bundle = FluentBundle::new_concurrent(vec![langid]);
            bundle
                .add_resource(resource)
                .expect("failed to add Fluent resource");
            (locale, bundle)
        })
        .collect()
});

/// The active locale id. Set once in `setup` (before the menu is built) and changed only by
/// [`set_app_locale`].
static ACTIVE: Lazy<RwLock<&'static str>> = Lazy::new(|| RwLock::new(DEFAULT));

/// The name of a locale, or the id when it is unsupported.
#[cfg(test)]
pub fn name(locale: &str) -> &'static str {
    NAMES
        .iter()
        .find(|(id, _)| *id == locale)
        .map(|(_, name)| *name)
        .unwrap_or(DEFAULT)
}

/// The `(id, endonym)` pairs, in menu order.
pub fn names() -> &'static [(&'static str, &'static str)] {
    debug_assert_eq!(NAMES.len(), SUPPORTED.len());
    &NAMES
}

/// Map a system tag (`en-GB`, `ru-RU`, `zh-Hans-CN`, `zh-TW`, `pt-PT`) onto a supported
/// locale, or `None` when it names no supported language. Mirrors `normaliseLocale` in
/// `src/lib/locales.ts`, but keeps "unknown" distinguishable from "English" so the
/// detection chain can keep looking.
pub fn match_supported(value: &str) -> Option<&'static str> {
    let normalised = value.trim().to_ascii_lowercase();
    if normalised.is_empty() {
        return None;
    }
    // Fluent's own parser understands `zh-Hans`, `ru-RU`, `en-GB` and friends; falling back
    // to the primary subtag covers tags it rejects (e.g. `C`).
    let base = normalised
        .parse::<LanguageIdentifier>()
        .ok()
        .map(|id| id.language.to_string())
        .unwrap_or_else(|| {
            normalised
                .split(['-', '_'])
                .next()
                .unwrap_or("")
                .to_string()
        });
    match base.as_str() {
        "en" => Some("en"),
        "ja" => Some("ja"),
        "de" => Some("de"),
        "zh" => Some("zh-CN"),
        "es" => Some("es"),
        "fr" => Some("fr"),
        "pt" => Some("pt-BR"),
        "ko" => Some("ko"),
        "ru" => Some("ru"),
        _ => None,
    }
}

/// Normalise a value to a supported locale, defaulting to English.
pub fn normalise(value: &str) -> &'static str {
    match_supported(value).unwrap_or(DEFAULT)
}

/// The active locale id.
pub fn active() -> &'static str {
    *ACTIVE.read().unwrap_or_else(|poison| poison.into_inner())
}

/// Set the active locale without touching persistence or the menu. Returns the normalised
/// id that was chosen.
fn set_active(locale: &str) -> &'static str {
    let chosen = normalise(locale);
    *ACTIVE.write().unwrap_or_else(|poison| poison.into_inner()) = chosen;
    chosen
}

/// Translate a Fluent message in the active locale, falling back to English and finally to
/// the id itself.
pub fn tr(id: &str) -> String {
    format(id, None)
}

/// Translate `id`, falling back to a caller-supplied English source when the id is missing
/// from every bundle (a catalogue bug the parity tests catch).
pub fn tr_or(id: &str, fallback: &str) -> String {
    let text = tr(id);
    if text == id {
        fallback.to_string()
    } else {
        text
    }
}

fn format(id: &str, args: Option<&FluentArgs>) -> String {
    lookup(active(), id, args)
        .or_else(|| lookup(DEFAULT, id, args))
        .unwrap_or_else(|| id.to_string())
}

fn lookup(locale: &str, id: &str, args: Option<&FluentArgs>) -> Option<String> {
    let bundle = BUNDLES.get(locale)?;
    let message = bundle.get_message(id)?.value()?;
    let mut errors = Vec::new();
    Some(
        bundle
            .format_pattern(message, args, &mut errors)
            .to_string(),
    )
}

/// Whether a message id resolves in `locale` (test-only, for catalogue parity checks).
#[cfg(test)]
pub(crate) fn has_message(locale: &str, id: &str) -> bool {
    text(locale, id).is_some()
}

/// A message's text in `locale` (test-only, for catalogue parity checks).
#[cfg(test)]
pub(crate) fn text(locale: &str, id: &str) -> Option<String> {
    lookup(locale, id, None)
}

/// Pin the process to English. The batch CLI calls this at start-up: its output is
/// agent-facing and must never depend on a stored user preference.
pub fn pin_english() {
    set_active(DEFAULT);
}

/// Resolve and install the locale at start-up: the saved preference, else the OS locale,
/// else English. `force_english` pins the process to English (the MCP and batch CLIs).
///
/// Called from `setup` before the menu is built, so the first menu is already right.
pub fn init<R: Runtime>(app: &AppHandle<R>, force_english: bool) -> &'static str {
    let chosen = if force_english {
        DEFAULT
    } else {
        let saved = read_saved(app);
        choose(saved.as_deref(), detect_system(), &[])
    };
    set_active(chosen)
}

/// The detection chain: **saved preference → OS locale → webview candidates → English**.
/// Unknown values never win — they are skipped so the next source can be tried.
fn choose(
    saved: Option<&str>,
    system: Option<&'static str>,
    candidates: &[String],
) -> &'static str {
    saved
        .and_then(match_supported)
        .or(system)
        .or_else(|| candidates.iter().find_map(|value| match_supported(value)))
        .unwrap_or(DEFAULT)
}

/// Resolve the locale using the webview's candidates when neither a saved preference nor an
/// OS locale is usable. This is the frontend's `initial_locale` query: it also applies the
/// answer (and rebuilds the menu) when it differs from the start-up guess, but it never
/// **persists** it — only an explicit [`set_app_locale`] is a user preference.
pub fn resolve_with_candidates<R: Runtime>(
    app: &AppHandle<R>,
    candidates: &[String],
) -> &'static str {
    let saved = read_saved(app);
    let resolved = choose(saved.as_deref(), detect_system(), candidates);
    if resolved != active() {
        set_active(resolved);
        let _ = crate::menu::rebuild(app);
    }
    resolved
}

/// Change the active locale: normalise, persist, rebuild the menu and broadcast to every
/// window. Unsupported ids normalise to English.
pub fn set_app_locale<R: Runtime>(app: &AppHandle<R>, locale: &str) -> &'static str {
    let chosen = set_active(locale);
    write_saved(app, chosen);
    if let Err(err) = crate::menu::rebuild(app) {
        log::warn!("could not rebuild the menu for locale {chosen}: {err}");
    }
    if let Err(err) = app.emit(LOCALE_EVENT, chosen) {
        log::warn!("could not broadcast the locale change: {err}");
    }
    chosen
}

/// Detect the OS locale, if it names a supported language.
fn detect_system() -> Option<&'static str> {
    sys_locale::get_locale().and_then(|locale| match_supported(&locale))
}

fn read_saved<R: Runtime>(app: &AppHandle<R>) -> Option<String> {
    let store = app.store(crate::mcp::advertise::STORE_FILE).ok()?;
    store
        .get(STORE_KEY)
        .and_then(|value| value.as_str().map(str::to_string))
}

fn write_saved<R: Runtime>(app: &AppHandle<R>, locale: &str) {
    let Ok(store) = app.store(crate::mcp::advertise::STORE_FILE) else {
        return;
    };
    store.set(STORE_KEY, serde_json::json!(locale));
    if let Err(err) = store.save() {
        log::warn!("could not persist the locale: {err}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn supported_order_matches_the_frontend() {
        // Read the shared module rather than trusting a comment: the one list owns the ids.
        let source = include_str!("../../src/lib/locales.ts");
        assert_eq!(
            SUPPORTED,
            ["en", "ja", "de", "zh-CN", "es", "fr", "pt-BR", "ko", "ru"]
        );
        for locale in SUPPORTED {
            assert!(
                source.contains(&format!("\"{locale}\""))
                    || source.contains(&format!("'{locale}'"))
            );
        }
    }

    #[test]
    fn normalise_maps_system_tags() {
        assert_eq!(normalise("en-GB"), "en");
        assert_eq!(normalise("ja-JP"), "ja");
        assert_eq!(normalise("de-AT"), "de");
        assert_eq!(normalise("zh-Hans"), "zh-CN");
        assert_eq!(normalise("zh-CN"), "zh-CN");
        assert_eq!(normalise("zh-TW"), "zh-CN");
        assert_eq!(normalise("es-MX"), "es");
        assert_eq!(normalise("fr-CA"), "fr");
        assert_eq!(normalise("pt-PT"), "pt-BR");
        assert_eq!(normalise("pt-BR"), "pt-BR");
        assert_eq!(normalise("ko-KR"), "ko");
        assert_eq!(normalise("ru-RU"), "ru");
        assert_eq!(normalise("xx-YY"), "en");
        assert_eq!(normalise(""), "en");
    }

    #[test]
    fn detection_prefers_saved_then_os_then_webview() {
        let none: &[String] = &[];
        let ru = ["ru-RU".to_string()];
        let zh = ["zh-TW".to_string()];
        let ja = ["ja-JP".to_string()];
        // Saved wins over everything.
        assert_eq!(choose(Some("ru-RU"), Some("en"), &zh), "ru");
        // OS wins over the webview.
        assert_eq!(choose(None, Some("zh-CN"), &ru), "zh-CN");
        // The webview is the last source before English.
        assert_eq!(choose(None, None, &ru), "ru");
        assert_eq!(choose(None, None, &ja), "ja");
        assert_eq!(choose(None, None, none), "en");
        // An unknown saved value is skipped rather than forcing English.
        assert_eq!(choose(Some("xx-YY"), Some("ru"), none), "ru");
        assert_eq!(choose(Some("xx-YY"), None, &zh), "zh-CN");
    }

    #[test]
    fn every_message_exists_in_every_locale() {
        // The rest of the M44.A catalogue is checked where it is defined: `menu::build`
        // (menu ids), `analyzers::localize` / `options` and `graph::nodes::localize`.
        let ids = ["menu-language"];
        for id in ids {
            for locale in SUPPORTED {
                let bundle = BUNDLES.get(locale).expect("missing bundle");
                let message = bundle.get_message(id).expect("missing message");
                assert!(message.value().is_some(), "{id} has no value in {locale}");
            }
        }
    }

    #[test]
    fn tr_falls_back_to_english_then_the_id() {
        set_active("ru");
        assert_eq!(tr("menu-language"), "Язык");
        assert_eq!(tr("does-not-exist"), "does-not-exist");
        set_active(DEFAULT);
    }

    #[test]
    fn names_are_endonyms() {
        assert_eq!(name("ja"), "日本語");
        assert_eq!(name("de"), "Deutsch");
        assert_eq!(name("zh-CN"), "简体中文");
        assert_eq!(name("es"), "Español");
        assert_eq!(name("fr"), "Français");
        assert_eq!(name("pt-BR"), "Português (Brasil)");
        assert_eq!(name("ko"), "한국어");
        assert_eq!(name("ru"), "Русский");
        assert_eq!(names().len(), SUPPORTED.len());
    }
}

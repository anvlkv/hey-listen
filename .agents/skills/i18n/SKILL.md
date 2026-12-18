---
name: i18n
description: Build and maintain localisation for Hey Listen across the SolidJS frontend, the Tauri/Rust backend, the Astro landing + in-app manual, and the Markdown docs. Defines the supported locales (en, ja, de, zh-CN, es, fr, pt-BR, ko, ru), the shared locale module, i18next setup, the saved → OS → webview → English detection chain, Fluent messages in Rust, Astro i18n routing and hreflang, translation front matter, and the pre-release checks. Use when adding a locale, wiring locale detection, translating UI strings or manual pages, or reviewing a translation change.
---

# Localisation

One system, four surfaces: SolidJS frontend, Rust backend, Astro site, Markdown docs.

## Locale policy

| Locale | Language | Direction | URL prefix |
| --- | --- | --- | --- |
| `en` | English | LTR | `/en/` |
| `ja` | Japanese | LTR | `/ja/` |
| `de` | German | LTR | `/de/` |
| `zh-CN` | Simplified Chinese | LTR | `/zh-CN/` |
| `es` | Spanish | LTR | `/es/` |
| `fr` | French | LTR | `/fr/` |
| `pt-BR` | Brazilian Portuguese | LTR | `/pt-BR/` |
| `ko` | Korean | LTR | `/ko/` |
| `ru` | Russian | LTR | `/ru/` |

- Use these exact identifiers everywhere: code, URLs, front matter, Fluent, storage.
- English is the source language and the fallback for every missing translation.
- Use `zh-CN`, never bare `zh`.
- One list owns the locales. Derive every consumer (i18next, Astro, switcher,
  Fluent) from the shared module below; never restate the array.

## Shared locale module

Lives at `src/lib/locales.ts`; the landing gets an identical copy at
`landing/src/i18n/locales.ts`. Keep the copies byte-identical.

```ts
export const locales = [
  'en', 'ja', 'de', 'zh-CN', 'es', 'fr', 'pt-BR', 'ko', 'ru',
] as const;
export type AppLocale = (typeof locales)[number];
export const defaultLocale: AppLocale = 'en';

// Maps system tags (en-GB, ru-RU, zh-Hans-CN, pt-PT) onto a supported locale.
export function normaliseLocale(value: string | null | undefined): AppLocale {
  if (!value) return defaultLocale;
  const base = value.trim().toLowerCase().split(/[-_]/)[0];
  if (base === 'zh') return 'zh-CN';
  if (base === 'pt') return 'pt-BR';
  if (['en', 'ja', 'de', 'es', 'fr', 'ko', 'ru'].includes(base)) return base as AppLocale;
  return defaultLocale;
}

// Every current locale is LTR; kept so RTL support is a data change, not a redesign.
export function isRtl(_locale: AppLocale): boolean {
  return false;
}
```

## Detection order

```text
saved preference → OS locale → webview locale → English
```

```ts
// src/lib/locale.ts
import { locale as osLocale } from '@tauri-apps/plugin-os';
import { defaultLocale, normaliseLocale, type AppLocale } from './locales';

export const LOCALE_STORAGE_KEY = 'app.locale';

export function getSavedLocale(): AppLocale | null {
  const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
  return raw === null ? null : normaliseLocale(raw);
}

export function getWebviewLocale(): AppLocale {
  const candidates = navigator.languages ?? [navigator.language];
  return normaliseLocale(candidates[0]);
}

export async function getSystemLocale(): Promise<AppLocale> {
  try {
    return normaliseLocale(await osLocale());
  } catch {
    return getWebviewLocale();
  }
}

export async function getInitialLocale(): Promise<AppLocale> {
  const saved = getSavedLocale();
  if (saved) return saved;
  const system = await getSystemLocale();
  return system ?? defaultLocale;
}

export function saveLocale(locale: AppLocale) {
  localStorage.setItem(LOCALE_STORAGE_KEY, locale);
}
```

Rules:

- Resolve the locale **once, before first render**; `getInitialLocale` is async.
- On every change, write `document.documentElement.lang = locale` and
  `.dir` from `isRtl(locale)`, then `saveLocale(locale)`.
- Never let an unsupported value reach the UI — normalise at every boundary
  (storage, OS, `navigator`, URL, IPC).

## SolidJS frontend

Install `i18next` and `solid-i18next`.

```text
src/i18n/
  locales/{en,ja,de,zh-CN,es,fr,pt-BR,ko,ru}.json
  index.ts
```

```ts
// src/i18n/index.ts
import i18next from 'i18next';
import { initSolidI18next } from 'solid-i18next';
import en from './locales/en.json';
import ru from './locales/ru.json';
import zhCN from './locales/zh-CN.json';
import { defaultLocale, normaliseLocale } from '../lib/locales';

export const resources = {
  en: { translation: en },
  ru: { translation: ru },
  'zh-CN': { translation: zhCN },
} as const;

export function initI18n(initialLocale?: string | null) {
  return i18next.use(initSolidI18next).init({
    resources,
    lng: normaliseLocale(initialLocale),
    fallbackLng: defaultLocale,
    interpolation: { escapeValue: false },
    returnEmptyString: false,
  });
}
```

- `useTranslation()` returns `[t, i18n, ready]`; `t` is reactive.
- **Call `t(...)` inside JSX.** A translated string assigned to a plain `const`
  outside a reactive scope will not update on language change.
- Change language with `i18n.changeLanguage(next)`, then persist and update
  `html[lang]`/`dir`; never persist without changing, or vice versa.
- Key structure is by surface (`app.*`, `nav.*`, `files.*`, `errors.*`), not by
  component.

Plural keys per locale:

```json
{ "files": { "one": "{{count}} file", "other": "{{count}} files" } }
```

```json
{ "files": { "one": "{{count}} файл", "few": "{{count}} файла", "many": "{{count}} файлов", "other": "{{count}} файла" } }
```

```json
{ "files": { "other": "{{count}} 个文件" } }
```

Russian needs `one`/`few`/`many`/`other`; Chinese keeps `other` for i18next.
Always test Russian with counts `1`, `2`, `5`, `21`.

Format values with `Intl`, seeded with the active `AppLocale` — never hand-roll
month names or unit words:

```ts
new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(date);
new Intl.NumberFormat(locale, { style: 'unit', unit: 'second', unitDisplay: 'long' }).format(seconds);
```

## Rust backend

User-facing text goes through Fluent; logs, error codes, tracing fields and IPC
panic text stay English.

```toml
# src-tauri/Cargo.toml
fluent = "0.17"
unic-langid = "0.9"
once_cell = "1"
```

```text
src-tauri/locales/{en,ru,zh-CN}/app.ftl
```

```ftl
save-failed = Could not save { $filename }.
analysis-complete = Analysis complete: { $duration } seconds.
```

```rust
// src-tauri/src/i18n.rs
use fluent::{FluentArgs, FluentBundle, FluentResource};
use once_cell::sync::Lazy;
use std::collections::HashMap;
use std::sync::RwLock;
use unic_langid::LanguageIdentifier;

const SOURCES: [(&str, &str); 3] = [
    ("en", include_str!("../locales/en/app.ftl")),
    ("ru", include_str!("../locales/ru/app.ftl")),
    ("zh-CN", include_str!("../locales/zh-CN/app.ftl")),
];

static BUNDLES: Lazy<HashMap<String, FluentBundle<FluentResource>>> = Lazy::new(|| {
    SOURCES
        .iter()
        .map(|(locale, source)| {
            let resource = FluentResource::try_new((*source).to_string())
                .expect("invalid Fluent resource");
            let langid: LanguageIdentifier = locale.parse().expect("invalid language id");
            let mut bundle = FluentBundle::new(vec![langid]);
            bundle.add_resource(resource).expect("failed to add Fluent resource");
            ((*locale).to_string(), bundle)
        })
        .collect()
});

static ACTIVE_LOCALE: Lazy<RwLock<String>> = Lazy::new(|| RwLock::new("en".to_string()));

pub fn set_locale(locale: &str) {
    let supported = if BUNDLES.contains_key(locale) { locale } else { "en" };
    *ACTIVE_LOCALE.write().unwrap() = supported.to_string();
}

pub fn tr(id: &str, args: Option<FluentArgs>) -> String {
    let locale = ACTIVE_LOCALE.read().unwrap().clone();
    let bundle = BUNDLES.get(&locale).expect("missing locale bundle");
    let message = bundle
        .get_message(id)
        .and_then(|message| message.value())
        .expect("missing Fluent message");
    let mut errors = Vec::new();
    bundle.format_pattern(message, args.as_ref(), &mut errors).to_string()
}
```

- Every command returning display text takes the active `locale` from the
  frontend and calls `set_locale` first. Frontend sends `i18n.language`.
- Message ids are identical across all three `.ftl` files. A missing id is a bug
  caught by tests, never a runtime panic in a release build.

## Astro landing + in-app manual

The site is plain Astro with Solid islands and a `rehypeDocs` plugin; it renders
`docs/manual/*.md` twice — the public landing (`build:landing`, base
`/hey-listen`) and the in-app manual (`help`, base `/help`). Do **not** add
Starlight.

```js
// landing/astro.config.mjs
i18n: {
  defaultLocale: 'en',
  locales: ['en', 'ru', 'zh-CN'],
  routing: { prefixDefaultLocale: true },
}
```

- UI copy: `landing/src/i18n/ui.ts` with a flat key dictionary per locale and
  `export type UiKey = keyof typeof ui.en`. The translator normalises the locale
  before lookup, so every locale must have every `UiKey`.
- `html lang={Astro.currentLocale}` and `dir` from `isRtl`.
- Language switcher replaces only the locale path segment and sets
  `aria-current` on the active link.
- Emit alternates for each locale plus `x-default` → `en`:

```astro
<link rel="alternate" hreflang="en" href={`https://anvlkv.github.io/hey-listen/en${rest}`} />
<link rel="alternate" hreflang="x-default" href={`https://anvlkv.github.io/hey-listen/en${rest}`} />
```

## Markdown

- The user manual is English-only by default: `docs/manual/en/` is the source, and
  untranslated locales fall back to it under their own `/docs/` routes (landing and the
  in-app Help window). Machine-translating the manual is opt-in
  (`scripts/i18n/translate_docs.py --include-manual`); if a translated tree is added,
  mirror English **identical filenames and slugs** under `docs/manual/{locale}/`.
- Translate `title`, `description`, headings, prose, lists, image alt text.
- Never translate commands, code, API names, JSON keys, HTTP headers, status
  codes, or product names without an approved localised brand name.
- Keep heading levels and section order aligned across languages.
- Front matter: `slug`, `locale`, `sourceCommit` (English commit translated
  from), `status` — one of `source`, `machine-translated`, `translated`,
  `reviewed`.
- Editing English prose makes every translation stale until `sourceCommit` is
  refreshed.

## Quality checks

- Every UI key exists in every locale, with no extras.
- The English manual exists and any translated manual tree mirrors its Markdown slugs.
- Every route resolves for every locale; `html[lang]` matches.
- Every Fluent message id exists in every `.ftl` file.
- The saved locale survives restart and wins over OS detection.
- Russian plurals are correct at `1`, `2`, `5`, `21`.
- Chinese has no bad line breaks, broken font fallback or missing CJK/Latin
  spacing.
- A missing translation renders English, never a raw key.

Gates: `npm run typecheck` (frontend), `cargo check` in `src-tauri/` (Rust),
`npm run check:landing` + `npm run build:landing` (site/manual). A new IPC type
also needs `cargo test`, which regenerates `src/bindings/`.

## Release order

1. English strings and English Markdown first.
2. Run the missing-translation checks.
3. Translate `ru` and `zh-CN`.
4. Build landing, typecheck frontend, test Rust, bundle Tauri.
5. Switch language manually in the app; verify fallback.
6. Verify OS-locale detection on Windows, macOS and Linux.
7. Review Russian plurals and Chinese typography.
8. Refresh `sourceCommit` in translated Markdown.

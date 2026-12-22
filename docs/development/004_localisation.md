# Localisation: nine locales (M44)

> **Status: implemented (M44, M44.A–D), expanded to nine locales.** English is the
> source language; `ja`, `de`, `zh-CN`, `es`, `fr`, `pt-BR`, `ko` and `ru` are shipped
> machine translations, reworked with DeepL CLI against the controlled glossary in
> `translation-glossary.tsv`. Nothing here changes project content: a `.heyl` file, an
> export, or an MCP/CLI response stays in its canonical English form.

## The goal

The whole app — window chrome, every analyzer, graphs, compare, annotations, dialogs,
the in-app manual and the landing — reads in the user's language, chosen once from the
OS and changeable from a quiet corner. English is the source of truth and the fallback:
a missing translation renders the English string, never a raw key.

Out of scope: translating stored data (project names, annotation bodies), analyzer
results and exports, MCP/CLI responses, log lines, and add-on theme files. The built-in
agent's chat chrome is localised like the rest of the frontend; MCP/CLI output stays
English (see *Who owns which string*).

## Locale policy and the one list

`src/lib/locales.ts` holds the only list, exactly as the `i18n` skill defines it:
`['en', 'ja', 'de', 'zh-CN', 'es', 'fr', 'pt-BR', 'ko', 'ru']`,
`defaultLocale = 'en'`, `normaliseLocale()` and `isRtl()`.
Every consumer (i18next, the Rust catalog, the help window, the landing) derives from it.

The landing needs the same values in its own package, so `landing/src/i18n/locales.ts`
is a byte-identical copy; `npm run check:landing` gains a comparison that fails when the
two files differ. The Rust side cannot import TypeScript, so `src-tauri/src/i18n.rs`
declares `SUPPORTED: [&str; 9]` and a unit test reads `../src/lib/locales.ts` and asserts
the same ids — two surfaces that must agree get a test, not a comment.

## Where the switch lives

**View → Language** (a radio `CheckMenuItem` group in the native menu), with the entries
named in their own language — `English`, `日本語`, `Deutsch`, `简体中文`, `Español`,
`Français`, `Português (Brasil)`, `한국어`, `Русский` — which is the convention
for language pickers and avoids translating them. That is the only place the choice
appears: no toolbar control, no onboarding prompt, no per-chart toggle. The menu rebuilds
itself in the new language immediately after the click.

Language names are data, not translations: they live beside the locale list (a
`LocaleName` map in `locales.ts`, mirrored in Rust) and are never `t()`-ed.

## Detection and persistence

```text
saved preference → OS locale → webview locale → English
```

- The saved preference lives in the app-level `tauri-plugin-store` file (the same store
  the MCP settings use), key `locale`, written by the core only. It is not in
  `localStorage`: the native menu is built before any webview exists and must read it.
- `src-tauri/src/i18n.rs` resolves at startup with `sys-locale` (new, small dependency),
  so the first menu is already correct. The frontend then asks `initial_locale` with its
  `navigator.languages` candidates; a differing answer (only when OS detection failed)
  calls `set_app_locale`, which persists, retranslates, rebuilds the menu and broadcasts.
- `set_app_locale(locale)` is the one mutation: normalises, persists, sets the Fluent
  bundle, rebuilds the menu, emits `app:locale` to every window. The frontend reacts by
  `i18n.changeLanguage`, writing `document.documentElement.lang` and `.dir`, and the help
  window navigating to the same page under the new prefix.
- A new window starts from the store, so windows cannot disagree.
- Unsupported values are normalised at every boundary (store, OS, `navigator`, docs URL).

The app has no `@tauri-apps/plugin-os` today and the menu needs the locale in Rust
before the webview boots, so `sys-locale` is the single detector on both sides rather
than adding the plugin and duplicating the logic.

## Frontend

New dependencies: `i18next` and `solid-i18next`. Layout:

```text
src/i18n/
  index.ts               init + change + persist helpers
  locales/en/{shell,analyzers,graphs,compare,annotations,projects,errors}.json
  locales/{ja,de,zh-CN,es,fr,pt-BR,ko,ru}/…   same namespaces, same keys
```

Namespaces follow the surface, not the component (`shell`, `analyzers`, `graphs`,
`compare`, `annotations`, `projects`, `errors`), so a file stays small and a translator
works on one area. A vitest suite walks the namespaces and fails on a key present in one
locale and missing elsewhere (or extra), and on an empty string.

The GUI does not restate Rust-owned metadata. Analyzer `title`/`description`, `Section`
labels and engine option `label`/`help` arrive over IPC (`analyzer_catalog`,
`analyzer_detail`); node and node-parameter labels do too (`graph_node_detail`). The
stores fall back to the English Rust table while the IPC answers and after a locale
change refresh themselves, so nothing freezes at boot. `i18next` holds only the prose the
Rust core does not declare (about copy, view-only parameters, chart and dialog chrome).

Rules that the codebase has to keep:

- `useTranslation()` returns reactive `t`; call `t(...)` **inside JSX** or a memo, never
  in a module-level `const` (it would freeze at boot).
- English source strings are written in the JSON, not left inline in JSX, so the
  translated catalogue is the only place prose is restated.
- Enum-shaped text derives its key from the typed id:
  `t(\`analyzers.${tool}.title\`)`, `t(\`section.${section}\`)`,
  `t(\`nodes.${kind}.label\`)`. No parallel hand-written English map.
- Russian plurals get `one/few/many/other`; Chinese uses `other`.
- Prose values (durations, dates, counts) go through `Intl` seeded with the active
  locale in `src/lib/format.ts`. Chart axes, readout numerals and any value a test or an
  export compares stay invariant (`1234.5`, not `1 234,5`): the grid is data, the
  sentence around it is language.
- Unit symbols (`Hz`, `dBFS`, `s`, `%`) stay as symbols in both locales; long unit words
  appear only in prose and come from the catalogue.
- CSS: `html[lang]` already switches font selection; `src/styles/shared.css` gains a
  script-aware font stack (system CJK fonts) and CJK-friendly line-height. No bundled
  CJK font unless QA finds tofu on a supported OS — then a Noto Sans SC subset is a
  deliberate size decision.
- `dir` is applied from `isRtl()` even though every current locale is LTR.

## Who owns which string

The split matters, because the same catalogue feeds agents and the GUI.

| Surface | Owner |
| --- | --- |
| Frontend structure: buttons, panel titles, empty states, hints, form labels, TS-raised errors | i18next JSON |
| Rust-declared display data: menu items, `Section` names, analyzer `title`/`description`, option `label`/`help`, graph node `label`, core notices raised into the UI | Fluent (`src-tauri/locales/{en,ja,de,zh-CN,es,fr,pt-BR,ko,ru}/app.ftl`) |
| Analyzer results: `ResultSummary.text`, `SummaryItem.label`, result arrays | English, always |
| MCP and CLI output, `about`, `keywords`, error details, logs, panic text | English, always |

Two consequences, both deliberate:

1. **The Rust catalog translates, agents do not.** `list_analyzers` / `get_analyzer`
   read the active locale; the MCP server and `hey-listen-cli` set the locale to `en` at
   start-up so tool selection and batch output never depend on a user's preference. The
   GUI gets translated metadata because `set_app_locale` ran in the same process.
2. **Results stay canonical.** `SummaryItem.key` (already stable) lets the UI localise a
   label it displays (`t(\`summary.${key}\`)`) and fall back to the English `label`, while
   the stored result, the JSON export and the MCP envelope keep the English text. The
   English `text` line remains the agent-facing line; the UI prefers its own composed,
   localised readout.

IPC error *details* stay English this milestone; the frontend translates the frame
("Could not save the project") and shows the detail verbatim in its technical line. A
typed error code is the follow-up that would let the frame and the detail both localise
without rewriting every `Err(format!(…))`.

Fluent mechanics: bundles are built once from `include_str!`; `tr()` resolves in the
active locale and falls back to `en` before returning the id (never a panic in a release
build). Message ids derive from the typed ids — `analyzer-<id>-title`,
`analyzer-<id>-description`, `option-<analyzerId>-<key>-label`/`-help`,
`node-<kind>-label`, `node-param-<key>-label` (with a kind-qualified
`node-param-<kind>-<key>-label` override for the few keys whose meaning is node-specific,
and the Rust table's own label as the last fallback), `section-<id>` — so a new enum
variant needs one message per locale and nothing else. Tests assert every message id
exists in all three files, that each `AnalyzerId`, `Section`, option pair, node kind and
node parameter has one in every locale, and that the English catalogue matches the Rust
table (the English source cannot drift).

## The help window and the manual

The Astro source is already the in-app manual. It gains i18n:

- `landing/astro.config.mjs`: `i18n` with `defaultLocale: 'en'`,
  `locales: [...locales]` (every supported locale), `routing.prefixDefaultLocale: true`, plus `hreflang`
  alternates and `x-default → /en/`.
- `docs/manual/` holds the English source under `docs/manual/en/`; translated trees
  (`docs/manual/{locale}/`, identical filenames and slugs) are optional and excluded from
  the default translation pipeline. `landing/src/lib/docs.ts` resolves a locale to its
  own tree when present and falls back to English otherwise, keeping the requested
  locale's `/docs/` routes and chrome. The agent reference stays English-only: the
  `audio-analysis` symlink lives under `en/`, and translated pages link to it with a
  one-line "reference is in English" notice — translating the skill would fork the API
  reference from the code.
- Front matter on every chapter: `slug`, `locale`, `sourceCommit`, `status`
  (`source` for English, `machine-translated` for a translated tree, when present).
- Help window: `open_help_window_for` opens `help/{locale}/docs/index.html`; the
  navigation guard already accepts the whole `/help/` tree. On `app:locale` the window
  swaps only the locale segment of the current path, and untranslated locales serve the
  English manual under that locale's route.
- Screenshots: `npm run capture:manual` and `npm run capture:landing` loop every
  supported locale. English writes the existing root paths (`docs/manual/assets/*.png`,
  `landing/public/images/**`); other locales write `docs/manual/assets/{locale}/` and
  `landing/public/images/{locale}/`. The manual rehype transform and landing image
  helpers prefer the localized capture and fall back to English when it is absent, so a
  progressive pass never leaves a broken image.

## The landing

- `landing/src/i18n/ui.ts`: flat key dictionary per locale with
  `export type UiKey = keyof typeof ui.en`, so a missing key is a type error. `tl()`
  normalises the requested locale first.
- `SiteHeader`, `SiteFooter`, hero, feature sections, roadmap labels, support,
  acknowledgements and 404 all read through it. `feature-content.ts` and
  `roadmap.ts` become keyed rather than prose.
- `<html lang={Astro.currentLocale}>`, `dir` from `isRtl`, and the language switcher
  replacing only the locale segment with `aria-current` on the active link.

## Milestones

| Milestone | Scope |
| --- | --- |
| **M44 — Locale foundation** | `locales.ts` + `sys-locale` + store persistence + `initial_locale` / `set_app_locale` / `app:locale`; Fluent skeleton; i18next wiring and `html[lang]`/`dir`; **View → Language**; shell strings (toolbar, sidebar, activity bar, timeline chrome, Workbench watermark, menus it echoes); parity and detection tests. |
| **M44.A — Rust catalogue** | Fluent for menu, `Section`, analyzer `title`/`description`, option `label`/`help`, node `label`, core notices; GUI reads the active locale; MCP/CLI pinned to English; enum-coverage tests. |
| **M44.B — Analysis surfaces** | Workbench tabs, every analyzer view and chart label, shared params, palette, readouts, drilldowns, empty and loading states. |
| **M44.C — Everything else in the app** | Filter and synth editors (node and parameter labels from the Rust catalogue), DOT/table/snoop panels, compare (A/B/Δ, alignment, saved comparisons), annotations and the note editor, export rail, projects/undo, About/updates/CLI dialogs, shortcuts sheet, log and error surfaces. |
| **M44.D — Site and manual** | Astro i18n routing, `ui.ts`, `{locale}` manual trees with front matter, agent-reference notice, hreflang, locale-aware help window, translations, landing checks. |

Only M44 is load-bearing for the others; A must precede B (the analyzer UI displays
Rust metadata), and D is independent of B/C.

## Tests

- **Unit (frontend)**: `normaliseLocale` (incl. `zh-Hans`, `zh-TW` → `zh-CN`), saved >
  OS > webview > English, catalogue parity per namespace, Russian plurals at `1/2/5/21`,
  `Intl` formatting seeded by locale, and that a missing key falls back to English.
- **Rust**: Fluent id parity across locales; `tr()` falls back to `en`; every
  `AnalyzerId` / `Section` / node kind has metadata in every locale; `SUPPORTED` matches
  `src/lib/locales.ts`; `set_app_locale` persists and rejects unsupported ids; MCP and CLI
  report English regardless of a stored preference.
- **E2E** (`tests/e2e/specs/u-locale.spec.ts`): one file, one surface per assertion — a
  language switch re-renders the Solid shell (`html[lang]`/`dir`, the Sidebar's search box
  and the Workbench watermark), the Rust catalogue lands over IPC (sidebar analyzer title,
  section label, engine option label from `analyzer_detail`) and the open tabs re-title,
  the saved preference wins over the webview's languages (via `initial_locale`, the boot
  query) and an unsupported id normalises to English, and the bundled manual ships every
  locale route with matching chapter slugs, falling back to English when untranslated.
  Expected strings are read from the shipped catalogues (`tests/e2e/support/locale.ts`), so an
  assertion says "the app shows what we ship" instead of restating a translation.
  `tests/e2e/support/localeHook.ts` pins **every** spec file to English first: the locale is
  persisted, process-global state, so a file must not inherit the previous file's — or the
  developer's own — preference.
  The native **View → Language** item and the Help window's menu entry are OS/app chrome
  the driver cannot click (menu accelerators are consumed before the webview), so the spec
  drives the same `set_app_locale` command the menu handler calls — exactly as `menuAction`
  stands in for the File/Edit items. Restart persistence is proven through `initial_locale`
  rather than a relaunch.
- **Landing**: `check:landing` verifies every `UiKey` exists per locale, English manual
  slugs exist and any translated manual tree present mirrors them, and the two
  `locales.ts` copies are identical.

## Translation workflow and policy

Translations are generated with the DeepL Python SDK (`deepl`) from English, in the order
the product surfaces matter. The maintained pipeline lives in `scripts/i18n/` — see
`scripts/i18n/README.md` for commands; both scripts support `--dry-run`, the controlled
glossary, placeholder protection and per-tier execution. Both are incremental: unchanged
keys (`translate_ui.py`) and unchanged manual segments aligned with each chapter's
`sourceCommit` (`translate_docs.py`) are reused, so a run only bills the diff. Every request carries a shared
style brief plus per-surface or per-chapter context, uses `formality: prefer_more` for a
consistent formal/polite register, and requests the quality-optimized model.

1. **Website** (landing UI dictionaries) and **application UI** (frontend `src/i18n`
   namespaces + Rust Fluent catalogue) for every locale. These are the default translated
   surfaces.
2. **Technical documentation** (`docs/manual/`) is excluded from the default pipeline:
   English is the manual source and every locale route falls back to it. `translate_docs.py`
   is opt-in via `--include-manual` if a manual translation is ever desired again.

The language expansion ran in three tiers so a bounded character quota is spent on the
highest-value surfaces first: **1** Japanese, German, Simplified Chinese; **2** Spanish,
French, Brazilian Portuguese; **3** Korean, Russian. Each tier translates the website and
application UI.

Policy applied to the generated pass:

| Layer | Policy |
| --- | --- |
| Website | Translate fully (UI copy, hero, accuracy, footer, docs chrome). |
| Application UI | Translate fully (shell, analyzers, graphs, compare, annotations, projects, errors, menus, options, node labels). |
| Technical documentation | English-only by default (not machine-translated); locale docs routes fall back to English. An opt-in pass preserves structure/code/links/URLs verbatim. |
| Analyzer names | Keep canonical English `analyzer-*-title`; translate descriptions and the rest. |
| API, CLI, MCP | English identifiers and output; console binaries pin English at start-up. |
| Measurement terminology | Controlled multilingual glossary (`translation-glossary.tsv`): Hz, kHz, dBFS, LUFS, RMS, FFT, STFT, MFCC, pYIN, YIN, BPM, LRA, ERB, Bark, Mel, sone, phon, … kept canonical. |

Implementation notes from the DeepL pass:

- i18next `{{placeholders}}` and landing `{placeholders}` are protected with sentinels
  before sending and restored after; DeepL otherwise inflects or translates inside them.
- The opt-in manual pass protects fenced/inline code, Markdown links/images and HTML
  tags; only headings, paragraphs, list items and table cells are sent, deduplicated per
  chapter. The previously generated translated manual trees were dropped.
- Russian needs `one/few/many/other` plural forms; those are curated per key because
  DeepL only produces the `one`/`other` pair. Other locales use the CLDR categories
  i18next selects.
- A glossary entry for the acronym `DOT` also matched the ordinary word "dot"; the two
  prose occurrences in the manual were corrected by hand and `DOT` is excluded from the
  repository glossary source.

## Validation

Per change, per `AGENTS.md`: `npm run typecheck` (+ `npm run test:unit -- src/tests/<suite>`)
for frontend work; `cargo check` in `src-tauri/` and a filtered `cargo test` for Rust;
`cargo test` once for a new IPC type (bindings regenerate); `npm run check:landing` and
`npm run build:landing` for the site and manual; `npm run test:e2e -- --spec …` for
visible behaviour; `npm run maid` once before handing off.

## Decisions to confirm

1. **Switch location** — View → Language radio group, language names untranslated;
   no toolbar or settings-row control. *(User asked for a quiet place.)*
2. **Persistence in the core store**, not `localStorage`, so the native menu is right on
   first paint; `sys-locale` instead of `@tauri-apps/plugin-os`.
3. **Rust metadata translated, agents pinned to English**, and **results/exports always
   English**. This is the split that keeps MCP/CLI deterministic.
4. **Manual directory move** to `docs/manual/{en,ru,zh-CN}/`, with the agent reference
   English-only under `en/`. It touches `capture:manual`, the docs index and every doc
   link, so it should land first inside M44.D.
5. **Numerals**: prose is `Intl`-formatted, chart axes and exported values are invariant.
6. **CJK fonts**: system stack by default; bundling a Noto subset only if QA finds tofu.

## Open questions

- The manual currently ships English-only with locale routes falling back to it; revisit
  translated manual trees only if a reviewed pass is planned.
- Do we translate the *About* attributions and licence names, or keep those English?
- Does the shortcuts sheet keep chord glyphs as-is across locales (proposed) or localise
  key names?
- Should the landing offer a locale switcher in the header, or follow the browser only?

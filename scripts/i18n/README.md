# Localisation translation scripts

Scripts used to (re)generate Hey Listen's DeepL translations. They write directly into
the repository's English-derived localisation surfaces, so review their diff before
committing.

## Requirements

- Node 22+ and the globally installed DeepL CLI: `npm install -g @deepl/cli`
- `DEEPL_API_KEY` in the environment or in the repository `.env`
- A DeepL glossary built from `docs/development/translation-glossary.tsv`:

```sh
deepl glossary create heylisten-terminology en ja,de,zh-hans,es,fr,pt-br,ko,ru \
  docs/development/translation-glossary.tsv
```

## Workflow

Translate in tiers, spending quota on the highest-value surfaces first:

1. Website + application UI for the locale tier (`translate_ui.py`)
2. Technical documentation progressively for that tier (`translate_docs.py`)

```sh
# Tier 1: Japanese, German, Simplified Chinese
python3 scripts/i18n/translate_ui.py ja de zh-CN
python3 scripts/i18n/translate_docs.py ja de zh-CN

# Tier 2: Spanish, French, Brazilian Portuguese
python3 scripts/i18n/translate_ui.py es fr pt-BR
python3 scripts/i18n/translate_docs.py es fr pt-BR

# Tier 3: Korean, Russian
python3 scripts/i18n/translate_ui.py ko ru
python3 scripts/i18n/translate_docs.py ko ru
```

Both scripts accept:

- `--dry-run` — print payload segment counts and character budgets without calling DeepL
- `--glossary NAME` — DeepL glossary name or id (default `heylisten-terminology`)

## What the scripts do

- **`translate_ui.py`** deduplicates every string in the frontend namespaces, the landing
  UI dictionaries and `src-tauri/locales/en/app.ftl`, protects i18next/Fluent
  placeholders, translates with DeepL, expands plural categories per locale (curated
  Russian `few`/`many` forms), and keeps `analyzer-*-title` canonical English.
- **`translate_docs.py`** parses `docs/manual/en/*.md` into headings, paragraphs, list
  items and table cells; protects fenced/inline code, links/images and HTML tags with
  sentinels; translates the deduplicated segments; and restores Markdown structure and
  front matter (`locale`, `sourceCommit`, `status: machine-translated`).
- Both scripts use the `deepl` CLI's local cache, so re-running with the same payload
  only bills new or changed strings.

After a run, validate with `npm run typecheck`, `npm run test:unit`, `cargo test`,
`npm run check:landing` and `npm run build:landing`, then review the translations.

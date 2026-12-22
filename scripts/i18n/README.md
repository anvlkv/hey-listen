# Localisation translation scripts

Scripts used to (re)generate Hey Listen's DeepL translations. They write directly into
the repository's English-derived localisation surfaces, so review their diff before
committing.

The **manual** (`docs/manual/en/*.md`) is excluded from the default translation pipeline.
English is the source and the landing/app fall back to it for every locale that has no
manual translation. `translate_docs.py` remains available as an explicit opt-in.

## Requirements

- [uv](https://docs.astral.sh/uv/) — the scripts form a uv project in this directory
  (`pyproject.toml` + `uv.lock`). Set it up once with:

  ```sh
  uv sync --project scripts/i18n
  ```

- `DEEPL_API_KEY` in the environment or in the repository `.env`
- A multilingual DeepL glossary named `heylisten-terminology` built from
  `docs/development/translation-glossary.tsv`, with an EN→target dictionary for every
  target language (`ja`, `de`, `zh-Hans`, `es`, `fr`, `pt-BR`, `ko`, `ru`).

The glossary is created or refreshed from the TSV with the dedicated script (the API key
comes from the environment or `.env`, not from the command line; re-running updates the
existing glossary in place):

```sh
uv run --project scripts/i18n python scripts/i18n/create_glossary.py
uv run --project scripts/i18n python scripts/i18n/create_glossary.py --dry-run
```

Both scripts resolve `--glossary` by name or id, and use `heylisten-terminology` by
default. Pass `--glossary ""` to translate without a glossary.

## Workflow

Translate the website + application UI per locale tier, spending quota on the
highest-value surfaces first:

```sh
# Preview the character budget (no API calls)
uv run --project scripts/i18n python scripts/i18n/translate_ui.py --dry-run ja de zh-CN

# Tier 1: Japanese, German, Simplified Chinese
uv run --project scripts/i18n python scripts/i18n/translate_ui.py ja de zh-CN

# Tier 2: Spanish, French, Brazilian Portuguese
uv run --project scripts/i18n python scripts/i18n/translate_ui.py es fr pt-BR

# Tier 3: Korean, Russian
uv run --project scripts/i18n python scripts/i18n/translate_ui.py ko ru
```

The manual is not part of this budget. To translate a manual chapter explicitly, opt in:

```sh
uv run --project scripts/i18n python scripts/i18n/translate_docs.py --include-manual ja de zh-CN
```

Both scripts accept:

- `--dry-run` — print unique string counts and total character budget for the requested
  locales without calling DeepL (works without `DEEPL_API_KEY`)
- `--glossary NAME` — DeepL glossary name or id (default `heylisten-terminology`;
  `--glossary ""` disables it)

`translate_docs.py` also accepts:

- `--include-manual` — required to translate the manual; without it the script exits
  with an explanatory message after the dry-run summary
- `--chapters ...` — translate only selected chapters, by number (`001`), stem or slug
  (`001_shell`, `001-shell`) or filename (`001_shell.md`), comma-separated and/or
  repeated (`--chapters 000,001,012`); omitted means every chapter:

  ```sh
  # translate only the install, shell and tutorial chapters
  uv run --project scripts/i18n python scripts/i18n/translate_docs.py --include-manual --chapters 000,001,012 ja
  ```

## Incremental by default

Both scripts reuse existing translations and only pay for what changed:

- **`translate_ui.py`** compares each English key with its committed value (`HEAD`). A
  key whose English is unchanged and already has a non-English translation is kept;
  new, edited or still-English keys are translated. `--dry-run` reports the per-locale
  count of new/changed strings and the reused remainder (`ui_reuse.py`).
- **`translate_docs.py`** aligns each locale chapter's existing translation with the
  English it was translated from (`sourceCommit` in its front matter) and reuses every
  unchanged segment. Only added or edited segments are sent to DeepL; a new chapter is
  translated in full (`docs_markdown.py`). `--dry-run` reports new/changed segments per
  locale.

Because only the diff is billed, a typical update of a few keys or one chapter costs a
handful of strings per locale rather than the whole catalogue.

## What the scripts do

- **`translate_ui.py`** groups every string by surface (frontend namespaces, landing UI
  dictionary, `src-tauri/locales/en/app.ftl`), deduplicates within each group, protects
  i18next/Fluent placeholders, translates through the DeepL Python SDK, expands plural
  categories per locale (curated Russian `few`/`many` forms), and keeps
  `analyzer-*-title` canonical English.
- **`translate_docs.py`** is the opt-in manual translator. It parses `docs/manual/en/*.md`
  chapter by chapter into headings, paragraphs, list items and table cells; protects
  fenced/inline code, links/images and HTML tags with sentinels; translates the
  deduplicated segments through the SDK; and restores Markdown structure and front matter
  (`locale`, `sourceCommit`, `status: machine-translated`).
- Both scripts send a shared **style brief** plus per-surface or per-chapter **context**
  with every request, use the controlled glossary, `formality: prefer_more` for a
  consistent formal/polite register, and `model_type: prefer_quality_optimized`.
- The Python SDK does not keep a local translation cache: each run bills the requested
  strings again. Use `--dry-run` to size a run before spending quota.
- `uv run --project scripts/i18n` uses the locked SDK version in `scripts/i18n/uv.lock`;
  `uv sync --project scripts/i18n` creates the local `.venv` (gitignored).

After a run, validate with `npm run typecheck`, `npm run test:unit`, `cargo test`,
`npm run check:landing` and `npm run build:landing`, then review the translations.

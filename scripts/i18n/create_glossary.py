#!/usr/bin/env python3
"""Create or refresh the Hey Listen multilingual DeepL glossary from the TSV source.

Usage:
    uv run --project scripts/i18n python scripts/i18n/create_glossary.py [--dry-run]

The glossary name and target locales come from `common.py`; the API key comes from the
environment or the repository `.env` (never typed into the command). Re-running is
idempotent: an existing glossary with the same name is updated in place.
"""

from __future__ import annotations

import argparse

from common import DEFAULT_GLOSSARY, DEEPL_TARGET, ROOT, make_client

GLOSSARY_TSV = ROOT / "docs" / "development" / "translation-glossary.tsv"

# Glossary language codes as DeepL expects them (see `get_glossary_languages`).
GLOSSARY_TARGET = {
    "ja": "ja",
    "de": "de",
    "zh-CN": "zh-Hans",
    "es": "es",
    "fr": "fr",
    "pt-BR": "pt-BR",
    "ko": "ko",
    "ru": "ru",
}


def load_terms() -> dict[str, str]:
    """Read source/target term pairs from the repository glossary TSV."""
    terms: dict[str, str] = {}
    for line in GLOSSARY_TSV.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        parts = stripped.split("\t")
        source = parts[0].strip()
        target = parts[1].strip() if len(parts) > 1 and parts[1].strip() else source
        if not source:
            continue
        if source in terms and terms[source] != target:
            raise SystemExit(f"conflicting glossary entries for {source!r}: {terms[source]!r} vs {target!r}")
        terms[source] = target
    if not terms:
        raise SystemExit(f"no glossary terms found in {GLOSSARY_TSV}")
    return terms


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="print the terms/targets only")
    parser.add_argument("--glossary", default=DEFAULT_GLOSSARY, help="glossary name")
    args = parser.parse_args()

    terms = load_terms()
    locales = [locale for locale in DEEPL_TARGET if locale in GLOSSARY_TARGET]
    print(
        f"{len(terms)} terms for {len(locales)} target locales "
        f"({', '.join(GLOSSARY_TARGET[loc] for loc in locales)})",
        flush=True,
    )
    if args.dry_run:
        return

    import deepl

    client = make_client()
    supported = {
        (pair.source_lang.lower(), pair.target_lang.lower())
        for pair in client.get_glossary_languages()
    }
    for locale in locales:
        target = GLOSSARY_TARGET[locale]
        if ("en", target.lower()) not in supported:
            raise SystemExit(f"DeepL glossary does not support EN→{target}")

    dictionaries = [
        deepl.MultilingualGlossaryDictionaryEntries("EN", GLOSSARY_TARGET[locale], terms)
        for locale in locales
    ]
    existing = next(
        (g for g in client.list_multilingual_glossaries() if g.name == args.glossary),
        None,
    )
    if existing is not None:
        glossary = client.update_multilingual_glossary(existing, dictionaries=dictionaries)
        action = "updated"
    else:
        glossary = client.create_multilingual_glossary(args.glossary, dictionaries)
        action = "created"
    print(
        f"{action} glossary {glossary.name!r} ({glossary.glossary_id}) with "
        f"{len(glossary.dictionaries)} dictionaries, {len(terms)} terms each",
        flush=True,
    )


if __name__ == "__main__":
    main()

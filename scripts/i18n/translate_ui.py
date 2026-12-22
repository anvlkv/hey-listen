#!/usr/bin/env python3
"""Translate the application UI, landing copy and Rust Fluent catalogue with DeepL.

Usage:
    python3 scripts/i18n/translate_ui.py [--dry-run] <locale> [<locale> ...]

The English sources are grouped by surface (each frontend namespace, the landing copy,
the Rust Fluent catalogue), deduplicated within the group, protected for i18next/Fluent
placeholders, and translated through the DeepL Python SDK with per-surface context, a
controlled glossary and a consistent formal register, then written back to:

- `src/i18n/locales/<locale>/*.json` (i18next namespaces)
- `landing/src/i18n/ui/<locale>.json` (Astro landing copy, flat dotted keys)
- `src-tauri/locales/<locale>/app.ftl` (Fluent display catalogue)

Plural keys are expanded per locale's CLDR categories. Russian's `few`/`many` forms are
curated in `RU_PLURALS` because DeepL only yields a one/other pair. Analyzer titles stay
canonical English (`analyzer-*-title`); their descriptions and everything else translate.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess

from common import (
    DEEPL_TARGET,
    DEFAULT_GLOSSARY,
    ROOT,
    make_client,
    resolve_glossary,
    translate_batch,
)
from ui_reuse import (
    APP_EN,
    FTL_EN,
    LANDING_EN,
    delete_leaf,
    leaves,
    needs_translation,
    pending_groups,
    previous_sources,
    reuse_map,
    set_leaf,
)
from ui_tables import PLURAL_CATEGORIES, RU_PLURALS, surface_context

APP_EN = ROOT / "src" / "i18n" / "locales" / "en"


LANDING_EN = ROOT / "landing" / "src" / "i18n" / "ui" / "en.json"


FTL_EN = ROOT / "src-tauri" / "locales" / "en" / "app.ftl"


PLACEHOLDER = re.compile(r"\{\{[^{}]+\}\}|\{[A-Za-z_][A-Za-z0-9_]*\}")
# The product name must never be translated as ordinary speech ("Hey, listen").


BRAND = re.compile(r"\bHey Listen\b")


def protect(text: str):
    tokens = []

    def sub(match):
        tokens.append(match.group(0))
        return f"⟦PH{len(tokens) - 1}⟧"

    protected = PLACEHOLDER.sub(sub, text)
    return BRAND.sub(sub, protected), tokens


def restore(text: str, tokens: list[str]) -> str:
    for i, token in enumerate(tokens):
        sentinel = f"⟦PH{i}⟧"
        if sentinel in text:
            text = text.replace(sentinel, token)
            continue
        pattern = re.compile(rf"⟦[^⟦⟧]*PH{i}[^⟦⟧]*⟧")
        if not pattern.search(text):
            raise RuntimeError(f"placeholder {token!r} lost (sentinel missing) in {text!r}")
        text = pattern.sub(token, text, count=1)
    return text


def load_en():
    app = {p.stem: json.loads(p.read_text()) for p in sorted(APP_EN.glob("*.json"))}
    landing = json.loads(LANDING_EN.read_text())
    lines = FTL_EN.read_text().splitlines()
    ftl_entries = []
    for index, line in enumerate(lines):
        match = re.match(r"^([a-zA-Z0-9_-]+) = (.*)$", line)
        if match:
            ftl_entries.append((index, match.group(1), match.group(2)))
    return app, landing, lines, ftl_entries


def build_groups(app, landing, ftl_entries):
    """Collect translatable strings per surface so each batch has its own context."""
    groups = {}
    for namespace, category in app.items():
        groups[f"app:{namespace}"] = [text for _, text in leaves(category)]
    groups["landing"] = [text for _, text in leaves(landing)]
    groups["ftl"] = [
        text
        for _, msg_id, text in ftl_entries
        if not re.match(r"^analyzer-.*-title$", msg_id)
    ]
    return groups


def count_chars(groups):
    """Return (unique string count, unique source character count) across groups."""
    strings = 0
    chars = 0
    for texts in groups.values():
        seen = {}
        for text in texts:
            if needs_translation(text):
                protected, _tokens = protect(text)
                seen.setdefault(text, len(protected))
        strings += len(seen)
        chars += sum(seen.values())
    return strings, chars


def translate_group(client, texts, target_lang, context, glossary_id):
    seen = {}
    for text in texts:
        if needs_translation(text):
            seen.setdefault(text, None)
    originals = []
    payload = []
    for text in seen:
        protected, tokens = protect(text)
        originals.append((text, tokens))
        payload.append(protected)
    if not payload:
        return {}
    values = translate_batch(client, payload, target_lang, context, glossary_id)
    mapping = {}
    for (original, tokens), value in zip(originals, values):
        mapping[original] = restore(value, tokens)
    return mapping


def translate_locale(client, groups, locale, glossary_id, reuse):
    target_lang = DEEPL_TARGET[locale]
    mappings = {}
    for name, texts in groups.items():
        translated = translate_group(
            client, texts, target_lang, surface_context(name), glossary_id
        )
        # Existing current translations win; only new and changed keys are translated.
        mappings[name] = {**translated, **reuse.get(name, {})}
    return mappings


def translate_text(mapping, text):
    return mapping.get(text, text) if isinstance(text, str) else text


def rebuild_flat_json(source, mapping):
    return {key: translate_text(mapping, value) for key, value in source.items()}


def rebuild_locale_json(source, mapping, locale):
    result = json.loads(json.dumps(source))
    flat = dict(leaves(source))
    bases = {p[:-4] for p in flat if p.endswith("_one") and f"{p[:-4]}_other" in flat}

    for base in sorted(bases):
        if locale == "ru" and base in RU_PLURALS:
            forms = RU_PLURALS[base]
        else:
            one = translate_text(mapping, flat[f"{base}_one"])
            other = translate_text(mapping, flat[f"{base}_other"])
            forms = {cat: one if cat == "one" else other for cat in PLURAL_CATEGORIES[locale]}
        delete_leaf(result, f"{base}_one")
        delete_leaf(result, f"{base}_other")
        for cat, value in forms.items():
            set_leaf(result, f"{base}_{cat}", value)

    if locale == "ru" and "activity.matches" in flat:
        for cat, value in RU_PLURALS["activity.matches"].items():
            set_leaf(result, f"activity.matches_{cat}", value)
        delete_leaf(result, "activity.matches")

    for path, value in list(leaves(result)):
        if not isinstance(value, str):
            continue
        if re.search(r"_(zero|one|two|few|many|other)$", path):
            base = re.sub(r"_(zero|one|two|few|many|other)$", "", path)
            if base in bases or (locale == "ru" and base == "activity.matches"):
                continue
        set_leaf(result, path, translate_text(mapping, value))
    return result


def rebuild_ftl(lines, entries, mapping):
    out = list(lines)
    for index, msg_id, value in entries:
        # Policy: analyzer names stay canonical English; descriptions localise.
        translated = value if re.match(r"^analyzer-.*-title$", msg_id) else translate_text(mapping, value)
        out[index] = f"{msg_id} = {translated.replace(chr(10), ' ').strip()}"
    return "\n".join(out) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("locales", nargs="+", help="app locale ids to generate (e.g. ja de zh-CN)")
    parser.add_argument("--dry-run", action="store_true", help="print payload statistics only")
    parser.add_argument("--glossary", default=DEFAULT_GLOSSARY, help="DeepL glossary name or id")
    args = parser.parse_args()

    unknown = [loc for loc in args.locales if loc not in DEEPL_TARGET]
    if unknown:
        raise SystemExit(f"unsupported locale(s): {', '.join(unknown)}")

    app, landing, ftl_lines, ftl_entries = load_en()
    groups = build_groups(app, landing, ftl_entries)
    previous = previous_sources(app, landing, ftl_entries)
    reuses = {}
    total_chars = 0
    for locale in args.locales:
        reuse = reuse_map(app, landing, ftl_entries, locale, previous)
        reuses[locale] = reuse
        pending = pending_groups(groups, reuse)
        strings, chars = count_chars(pending)
        reused = sum(
            len({text for text in texts if text in reuse.get(name, {})})
            for name, texts in groups.items()
        )
        total_chars += chars
        print(
            f"{locale}: {strings} new/changed unique strings ({chars} chars), "
            f"{reused} reused",
            flush=True,
        )
    if args.dry_run:
        return

    client = make_client()
    glossary_id = resolve_glossary(client, args.glossary)
    for locale in args.locales:
        reuse = reuses[locale]
        pending = pending_groups(groups, reuse)
        mappings = translate_locale(client, pending, locale, glossary_id, reuse)
        out_app = ROOT / "src" / "i18n" / "locales" / locale
        out_app.mkdir(parents=True, exist_ok=True)
        for ns, source in app.items():
            result = rebuild_locale_json(source, mappings[f"app:{ns}"], locale)
            (out_app / f"{ns}.json").write_text(
                json.dumps(result, ensure_ascii=False, indent=2) + "\n"
            )
        out_landing = ROOT / "landing" / "src" / "i18n" / "ui" / f"{locale}.json"
        result = rebuild_flat_json(landing, mappings["landing"])
        out_landing.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
        out_ftl = ROOT / "src-tauri" / "locales" / locale / "app.ftl"
        out_ftl.parent.mkdir(parents=True, exist_ok=True)
        out_ftl.write_text(rebuild_ftl(ftl_lines, ftl_entries, mappings["ftl"]))
        print(f"wrote {locale} catalogues", flush=True)


if __name__ == "__main__":
    main()

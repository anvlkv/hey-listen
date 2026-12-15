#!/usr/bin/env python3
"""Translate the application UI, landing copy and Rust Fluent catalogue with DeepL.

Usage:
    python3 scripts/i18n/translate_ui.py [--dry-run] <locale> [<locale> ...]

The English sources are deduplicated into one JSON payload per run, protected for
i18next/Fluent placeholders, translated once per target locale through the `deepl`
CLI with the controlled glossary, and written back to:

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
import tempfile
from pathlib import Path

from common import DEEPL_TARGET, DEFAULT_GLOSSARY, ROOT, run_deepl

APP_EN = ROOT / "src" / "i18n" / "locales" / "en"
LANDING_EN = ROOT / "landing" / "src" / "i18n" / "ui" / "en.json"
FTL_EN = ROOT / "src-tauri" / "locales" / "en" / "app.ftl"

PLURAL_CATEGORIES = {
    "ja": ["other"],
    "de": ["one", "other"],
    "zh-CN": ["other"],
    "es": ["one", "many", "other"],
    "fr": ["one", "many", "other"],
    "pt-BR": ["one", "many", "other"],
    "ko": ["other"],
    "ru": ["one", "few", "many", "other"],
}

# Russian needs separate few/many forms that DeepL cannot infer from the one/other pair.
RU_PLURALS = {
    "readout.frameCount": {
        "one": "{{count}} кадр",
        "few": "{{count}} кадра",
        "many": "{{count}} кадров",
        "other": "{{count}} кадра",
    },
    "readout.bucketCount": {
        "one": "{{count}} ведро",
        "few": "{{count}} ведра",
        "many": "{{count}} вёдер",
        "other": "{{count}} ведра",
    },
    "readout.binCount": {
        "one": "{{count}} бин",
        "few": "{{count}} бина",
        "many": "{{count}} бинов",
        "other": "{{count}} бина",
    },
    "legend.peaks": {
        "one": "{{count}} пик",
        "few": "{{count}} пика",
        "many": "{{count}} пиков",
        "other": "{{count}} пика",
    },
    "notices.mismatch": {
        "one": "{{count}} параметр отличается — откройте, чтобы увидеть его",
        "few": "{{count}} параметра отличаются — откройте, чтобы увидеть их",
        "many": "{{count}} параметров отличаются — откройте, чтобы увидеть их",
        "other": "{{count}} параметра отличаются — откройте, чтобы увидеть их",
    },
    "subsystem.nodeCount": {
        "one": "{{count}} узел",
        "few": "{{count}} узла",
        "many": "{{count}} узлов",
        "other": "{{count}} узла",
    },
    "subsystem.linkCount": {
        "one": "{{count}} связь",
        "few": "{{count}} связи",
        "many": "{{count}} связей",
        "other": "{{count}} связи",
    },
    "subsystem.open": {
        "one": "{{count}} узел · Открыть",
        "few": "{{count}} узла · Открыть",
        "many": "{{count}} узлов · Открыть",
        "other": "{{count}} узла · Открыть",
    },
    "table.rows": {
        "one": "{{count}} строка",
        "few": "{{count}} строки",
        "many": "{{count}} строк",
        "other": "{{count}} строки",
    },
    "table.open": {
        "one": "{{count}} строка · Открыть",
        "few": "{{count}} строки · Открыть",
        "many": "{{count}} строк · Открыть",
        "other": "{{count}} строки · Открыть",
    },
    "tabs.rowCount": {
        "one": "{{count}} строка",
        "few": "{{count}} строки",
        "many": "{{count}} строк",
        "other": "{{count}} строки",
    },
    "export.outputChannels": {
        "one": "{{count}} выходной канал из графа",
        "few": "{{count}} выходных канала из графа",
        "many": "{{count}} выходных каналов из графа",
        "other": "{{count}} выходных канала из графа",
    },
    "activity.matches": {
        "one": "{{count}} совпадение",
        "few": "{{count}} совпадения",
        "many": "{{count}} совпадений",
        "other": "{{count}} совпадения",
    },
}

# Pure symbols and canonical identifiers that need no API call.
INVARIANT = {
    "RMS", "RMS (lin)", "Peak (lin)", "dBFS", "LUFS", "Hz", "kHz", "MHz", "dB",
    "LU", "FFT", "STFT", "MFCC", "pYIN", "YIN", "BPM", "LRA", "ERB", "Bark",
    "Mel", "sone", "phon", "SMR", "SNR", "SDR", "DC", "MCP", "CLI", "API",
    "JSON", "CSV", "PNG", "WAV", "FLAC", "AIFF", "PCM", "DOT", "UI", "GitHub",
    "Unlicense", "Hey Listen", "Timeline", "Workbench", "Synth", "Filter",
    "macOS", "Windows", "Linux", "s", "ms", "%", "0", "—", "·",
}

PLACEHOLDER = re.compile(r"\{\{[^{}]+\}\}|\{[A-Za-z_][A-Za-z0-9_]*\}")
# The product name must never be translated as ordinary speech ("Hey, listen").
BRAND = re.compile(r"\bHey Listen\b")


def leaves(value, prefix=""):
    if isinstance(value, dict):
        for key, child in value.items():
            yield from leaves(child, f"{prefix}.{key}" if prefix else key)
    else:
        yield prefix, value


def set_leaf(tree, path, value):
    parts = path.split(".")
    node = tree
    for part in parts[:-1]:
        node = node.setdefault(part, {})
    node[parts[-1]] = value


def delete_leaf(tree, path):
    parts = path.split(".")
    node = tree
    for part in parts[:-1]:
        node = node[part]
    del node[parts[-1]]


def needs_translation(text: str) -> bool:
    if not isinstance(text, str) or text in INVARIANT:
        return False
    return any(ch.isalpha() for ch in text)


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


def build_unique(app, landing, ftl_entries):
    seen = {}

    def add(text):
        seen.setdefault(text, len(seen))

    for cat in app.values():
        for _, text in leaves(cat):
            add(text)
    for _, text in leaves(landing):
        add(text)
    for _, _, text in ftl_entries:
        add(text)

    payload = {}
    originals = {}
    for text, index in seen.items():
        if needs_translation(text):
            protected, tokens = protect(text)
            key = f"s{index}"
            payload[key] = protected
            originals[key] = (text, tokens)
    return payload, originals


def translate_locale(locale, payload, originals, glossary, tmp):
    src = Path(tmp) / "unique-en.json"
    out = Path(tmp) / f"unique-{locale}.json"
    src.write_text(json.dumps(payload, ensure_ascii=False, indent=2))
    args = [
        "translate", str(src), "--from", "en", "--to", DEEPL_TARGET[locale],
        "--preserve-code", "--output", str(out),
    ]
    if glossary:
        args += ["--glossary", glossary]
    run_deepl(args)
    translated = json.loads(out.read_text())
    mapping = {}
    for key, (original, tokens) in originals.items():
        value = translated.get(key)
        if value is None:
            raise RuntimeError(f"DeepL dropped {key}: {original!r}")
        mapping[original] = restore(value, tokens)
    return mapping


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
    payload, originals = build_unique(app, landing, ftl_entries)
    print(
        f"{len(payload)} strings to translate, {sum(len(v) for v in payload.values())} chars"
        f" per locale; {len(args.locales)} locale(s)",
        flush=True,
    )
    if args.dry_run:
        return

    with tempfile.TemporaryDirectory(prefix="heylisten-i18n-") as tmp:
        for locale in args.locales:
            mapping = translate_locale(locale, payload, originals, args.glossary, tmp)
            out_app = ROOT / "src" / "i18n" / "locales" / locale
            out_app.mkdir(parents=True, exist_ok=True)
            for ns, source in app.items():
                result = rebuild_locale_json(source, mapping, locale)
                (out_app / f"{ns}.json").write_text(
                    json.dumps(result, ensure_ascii=False, indent=2) + "\n"
                )
            out_landing = ROOT / "landing" / "src" / "i18n" / "ui" / f"{locale}.json"
            result = rebuild_flat_json(landing, mapping)
            out_landing.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
            out_ftl = ROOT / "src-tauri" / "locales" / locale / "app.ftl"
            out_ftl.parent.mkdir(parents=True, exist_ok=True)
            out_ftl.write_text(rebuild_ftl(ftl_lines, ftl_entries, mapping))
            print(f"wrote {locale} catalogues", flush=True)


if __name__ == "__main__":
    main()

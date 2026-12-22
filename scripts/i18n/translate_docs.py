#!/usr/bin/env python3
"""Translate the English manual with DeepL, preserving Markdown structure.

Usage:
    python3 scripts/i18n/translate_docs.py [--dry-run] [--include-manual]
        [--chapters 001 005 ...] <locale> [<locale> ...]

The manual is translated chapter by chapter (headings, paragraphs, list items, table
cells), deduplicated within each chapter so every request carries that chapter's title
and summary as DeepL context. Fenced code / inline code / URLs / HTML tags are replaced
with sentinels and never sent to the API. Markdown structure (headings, list markers,
table pipes, code fences, links) is restored verbatim.

Only new or changed segments are translated: each locale chapter is aligned with the
English it was translated from (the `sourceCommit` in its front matter) and unchanged
translations are reused.

The manual is excluded from the default translation pipeline (English is the source
and the site/app fall back to it). This script is opt-in: pass `--include-manual` to
translate a locale's manual deliberately. Front matter keeps the English slug and moves
locale/status/sourceCommit.
"""

from __future__ import annotations

import argparse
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
from docs_chapters import chapter_context, select_chapters
from docs_markdown import (
    parse_body,
    pending_segments,
    reuse_for_locale,
    rewrite_frontmatter,
    split_frontmatter,
)

MANUAL_EN = ROOT / "docs" / "manual" / "en"

INVARIANT = {
    "RMS", "RMS (lin)", "Peak (lin)", "dBFS", "LUFS", "Hz", "kHz", "MHz", "dB",
    "LU", "FFT", "STFT", "MFCC", "pYIN", "YIN", "BPM", "LRA", "ERB", "Bark",
    "Mel", "sone", "phon", "SMR", "SNR", "SDR", "DC", "MCP", "CLI", "API",
    "JSON", "CSV", "PNG", "WAV", "FLAC", "AIFF", "PCM", "DOT", "UI", "GitHub",
    "Unlicense", "Hey Listen", "Timeline", "Workbench", "Synth", "Filter",
    "macOS", "Windows", "Linux", "F6", "Cmd", "Ctrl", "Shift", "Tab",
}


SENTINEL = re.compile(r"⟦(\d+)⟧")


LOOSE_SENTINEL = re.compile(r"⟦[^⟦⟧]*?(\d+)[^⟦⟧]*?⟧")


BRAND = re.compile(r"\bHey Listen\b")


def source_commit() -> str:
    try:
        return subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=ROOT,
            check=True,
            capture_output=True,
            text=True,
        ).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return "unknown"


def stash_tokens(text: str):
    """Replace non-translatable inline Markdown with `⟦n⟧` sentinels."""
    tokens = []

    def stash(value: str) -> str:
        tokens.append(value)
        return f"⟦{len(tokens) - 1}⟧"

    text = re.sub(r"`[^`\n]*`", lambda m: stash(m.group(0)), text)
    text = re.sub(
        r"!\[([^\]]*)\]\(([^)]*)\)",
        lambda m: f"![{m.group(1)}]({stash(m.group(2))})",
        text,
    )
    text = re.sub(
        r"(?<!!)\[([^\]]+)\]\(([^)]*)\)",
        lambda m: f"[{m.group(1)}]({stash(m.group(2))})",
        text,
    )
    text = re.sub(r"<[^>\n]+>", lambda m: stash(m.group(0)), text)
    text = re.sub(r"https?://[^\s)\]]+", lambda m: stash(m.group(0)), text)
    text = re.sub(
        r"\{\{[^{}]+\}\}|\{[A-Za-z_][A-Za-z0-9_]*\}",
        lambda m: stash(m.group(0)),
        text,
    )
    # The product name must never be translated as ordinary speech ("Hey, listen").
    text = BRAND.sub(lambda m: stash(m.group(0)), text)
    return text, tokens


def restore_tokens(text: str, tokens: list[str]) -> str:
    def replace(match):
        index = int(match.group(1))
        if index >= len(tokens):
            raise RuntimeError(f"unknown sentinel {index} in {text!r}")
        return tokens[index]

    text = LOOSE_SENTINEL.sub(replace, text)
    if "⟦" in text or "⟧" in text:
        raise RuntimeError(f"unrestored sentinel in {text!r}")
    return text


def needs_translation(protected: str) -> bool:
    plain = SENTINEL.sub("", protected).strip()
    if not plain or plain in INVARIANT:
        return False
    # Pure markdown punctuation / numbers / acronym-only cells are left alone.
    return any(ch.islower() for ch in plain)


def collect_files(chapters: list[str] | None = None):
    selected = set(select_chapters(chapters))
    files = {}
    for path in sorted(MANUAL_EN.glob("*.md")):
        if path.name not in selected:
            continue
        front, body = split_frontmatter(path.read_text())
        protected_pieces = []
        seen = {}
        for kind, text in parse_body(body):
            if kind == "raw":
                protected_pieces.append((kind, text))
                continue
            protected, tokens = stash_tokens(text)
            if not needs_translation(protected):
                protected_pieces.append(("raw", text))
                continue
            seen.setdefault(text, (protected, tokens))
            protected_pieces.append(("seg", text))
        files[path.name] = (front, protected_pieces, seen, chapter_context(path.name, body), body)
    return files


def translate_files(client, files, locale, glossary_id, reuses=None):
    target_lang = DEEPL_TARGET[locale]
    mappings = {}
    for name, (_front, _pieces, seen, context, _body) in files.items():
        reuse = (reuses or {}).get(name, {})
        originals = [text for text in seen if text not in reuse]
        payload = [seen[text][0] for text in originals]
        translated = {}
        if payload:
            values = translate_batch(client, payload, target_lang, context, glossary_id)
            for text, value in zip(originals, values):
                _protected, tokens = seen[text]
                translated[text] = restore_tokens(value, tokens)
        mappings[name] = {**translated, **reuse}
    return mappings


def render_file(front, pieces, mapping, locale, commit):
    out = [rewrite_frontmatter(front, locale, commit)]
    for kind, text in pieces:
        out.append(mapping.get(text, text) if kind == "seg" else text)
    return "".join(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("locales", nargs="+", help="app locale ids to generate (e.g. ja de zh-CN)")
    parser.add_argument("--dry-run", action="store_true", help="print payload statistics only")
    parser.add_argument("--glossary", default=DEFAULT_GLOSSARY, help="DeepL glossary name or id")
    parser.add_argument("--source-commit", default=None, help="sourceCommit written to front matter")
    parser.add_argument(
        "--include-manual",
        action="store_true",
        help="confirm that the manual should be machine-translated (manual translation is off by default)",
    )
    parser.add_argument(
        "--chapters",
        action="append",
        help="comma-separated chapter numbers/stems/slugs/filenames, repeatable; default all",
    )
    args = parser.parse_args()

    unknown = [loc for loc in args.locales if loc not in DEEPL_TARGET]
    if unknown:
        raise SystemExit(f"unsupported locale(s): {', '.join(unknown)}")

    files = collect_files(args.chapters)
    print(f"chapters: {', '.join(files)}", flush=True)
    # Only the added/changed segments are billed: each locale's existing chapters are
    # aligned with the English they were translated from, and unchanged segments reused.
    reuses_by_locale = {}
    total_chars = 0
    for locale in args.locales:
        reuses = reuse_for_locale(locale, files)
        reuses_by_locale[locale] = reuses
        pending = pending_segments(files, reuses)
        segments = sum(len(entry) for entry in pending.values())
        chars = 0
        for name, (_front, _pieces, seen, _context, _body) in files.items():
            for text in pending[name]:
                chars += len(seen[text][0])
        total_chars += chars
        print(f"{locale}: {segments} new/changed segments ({chars} chars)", flush=True)
    if args.dry_run:
        return
    if not args.include_manual:
        raise SystemExit(
            "Manual translation is disabled by default (English is the manual source and "
            "untranslated locales fall back to it). Pass --include-manual to translate "
            "docs/manual explicitly."
        )

    commit = args.source_commit or source_commit()
    client = make_client()
    glossary_id = resolve_glossary(client, args.glossary)
    for locale in args.locales:
        mappings = translate_files(client, files, locale, glossary_id, reuses_by_locale[locale])
        out_dir = ROOT / "docs" / "manual" / locale
        out_dir.mkdir(parents=True, exist_ok=True)
        for name, (front, pieces, _seen, _context, _body) in files.items():
            (out_dir / name).write_text(
                render_file(front, pieces, mappings[name], locale, commit)
            )
        print(f"wrote docs/manual/{locale}/ ({len(files)} files)", flush=True)


if __name__ == "__main__":
    main()

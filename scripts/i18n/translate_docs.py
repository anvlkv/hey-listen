#!/usr/bin/env python3
"""Translate the English manual with DeepL, preserving Markdown structure.

Usage:
    python3 scripts/i18n/translate_docs.py [--dry-run] <locale> [<locale> ...]

The manual is translated chapter by chapter (headings, paragraphs, list items, table
cells), deduplicated within each chapter so every request carries that chapter's title
and summary as DeepL context. Fenced code / inline code / URLs / HTML tags are replaced
with sentinels and never sent to the API. Markdown structure (headings, list markers,
table pipes, code fences, links) is restored verbatim.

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


def split_frontmatter(text: str):
    if text.startswith("---\n"):
        end = text.find("\n---\n", 4)
        if end != -1:
            cut = end + len("\n---\n")
            return text[:cut], text[cut:]
    return "", text


def rewrite_frontmatter(front: str, locale: str, commit: str) -> str:
    out = []
    for line in front.splitlines(keepends=True):
        if line.startswith("locale:"):
            out.append(f"locale: {locale}\n")
        elif line.startswith("sourceCommit:"):
            out.append(f"sourceCommit: {commit}\n")
        elif line.startswith("status:"):
            out.append("status: machine-translated\n")
        else:
            out.append(line)
    return "".join(out)


LIST_ITEM = re.compile(r"^(\s*(?:[-*+]|\d+\.)\s+)(.*?)(\r?\n)?$")
HEADING = re.compile(r"^(#{1,6}\s+)(.*?)(\r?\n)?$")
HEADING_NUMBER = re.compile(r"^(\d{3}\s*[—–-]\s+)(.*)$")


def parse_body(body: str):
    """Split a Markdown body into raw/translatable pieces."""
    lines = body.splitlines(keepends=True)
    pieces = []
    index = 0
    in_code = False

    def add_raw(text):
        if text:
            pieces.append(("raw", text))

    while index < len(lines):
        line = lines[index]

        if line.lstrip().startswith("```"):
            in_code = not in_code
            add_raw(line)
            index += 1
            continue
        if in_code:
            add_raw(line)
            index += 1
            continue
        if not line.strip():
            add_raw(line)
            index += 1
            continue

        heading = HEADING.match(line)
        if heading:
            prefix, content, eol = heading.group(1), heading.group(2), heading.group(3) or ""
            number = HEADING_NUMBER.match(content)
            if number:
                add_raw(f"{prefix}{number.group(1)}")
                pieces.append(("seg", number.group(2)))
            else:
                add_raw(prefix)
                pieces.append(("seg", content))
            add_raw(eol)
            index += 1
            continue

        stripped = line.strip()
        if stripped in ("---", "***", "___"):
            add_raw(line)
            index += 1
            continue

        if stripped.startswith("|"):
            if re.fullmatch(r"\s*\|?[\s:|-]+\|?\s*\r?\n?", line) and "-" in line:
                add_raw(line)
                index += 1
                continue
            eol = "\r\n" if line.endswith("\r\n") else "\n" if line.endswith("\n") else ""
            row = line[: len(line) - len(eol)]
            for i, part in enumerate(row.split("|")):
                if i > 0:
                    add_raw("|")
                if not part:
                    continue
                core = part.strip()
                if not core:
                    add_raw(part)
                    continue
                lead = part[: len(part) - len(part.lstrip())]
                trail = part[len(part.rstrip()) :]
                add_raw(lead)
                pieces.append(("seg", core))
                add_raw(trail)
            add_raw(eol)
            index += 1
            continue

        item = LIST_ITEM.match(line)
        if item:
            prefix, content = item.group(1), item.group(2)
            index += 1
            while index < len(lines):
                nxt = lines[index]
                if not nxt.strip():
                    break
                if LIST_ITEM.match(nxt) or HEADING.match(nxt) or nxt.lstrip().startswith("```"):
                    break
                if nxt.strip().startswith("|") or nxt.startswith((" ", "\t")):
                    content = f"{content} {nxt.strip()}"
                    index += 1
                    continue
                break
            add_raw(prefix)
            pieces.append(("seg", content))
            add_raw("\n")
            continue

        content_lines = [line.strip()]
        index += 1
        while index < len(lines):
            nxt = lines[index]
            if not nxt.strip():
                break
            if (
                nxt.lstrip().startswith("```")
                or HEADING.match(nxt)
                or LIST_ITEM.match(nxt)
                or nxt.strip().startswith("|")
            ):
                break
            content_lines.append(nxt.strip())
            index += 1
        pieces.append(("seg", " ".join(content_lines)))
        add_raw("\n")

    return pieces


def chapter_context(name: str, body: str) -> str:
    """Build a chapter brief from its title and opening paragraph as DeepL context."""
    title = next(
        (line.lstrip("# ").strip() for line in body.splitlines() if line.startswith("#")),
        name,
    )
    paragraph = []
    for line in body.splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith(("#", "|", "```", "---")):
            if paragraph:
                break
            continue
        paragraph.append(stripped)
        if len(" ".join(paragraph)) > 300:
            break
    summary = " ".join(paragraph)[:400]
    brief = f"Chapter {title!r} ({name}) of the Hey Listen user manual. "
    if summary:
        brief += f"Opening summary: {summary}. "
    return brief + (
        "Translate each Markdown heading, paragraph, list item and table cell as prose in "
        "this chapter, keeping Markdown structure and sentinel tokens like ⟦0⟧ intact."
    )


def collect_files():
    files = {}
    for path in sorted(MANUAL_EN.glob("*.md")):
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
        files[path.name] = (front, protected_pieces, seen, chapter_context(path.name, body))
    return files


def translate_files(client, files, locale, glossary_id):
    target_lang = DEEPL_TARGET[locale]
    mappings = {}
    for name, (_front, _pieces, seen, context) in files.items():
        originals = list(seen)
        payload = [seen[text][0] for text in originals]
        values = translate_batch(client, payload, target_lang, context, glossary_id)
        mapping = {}
        for text, value in zip(originals, values):
            _protected, tokens = seen[text]
            mapping[text] = restore_tokens(value, tokens)
        mappings[name] = mapping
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
    args = parser.parse_args()

    unknown = [loc for loc in args.locales if loc not in DEEPL_TARGET]
    if unknown:
        raise SystemExit(f"unsupported locale(s): {', '.join(unknown)}")

    files = collect_files()
    segments = sum(len(entry[2]) for entry in files.values())
    chars = sum(
        len(protected)
        for _front, _pieces, seen, _context in files.values()
        for protected, _tokens in seen.values()
    )
    print(
        f"{segments} unique segments, {chars} chars per locale; "
        f"{len(args.locales)} locales = {chars * len(args.locales)} chars total",
        flush=True,
    )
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
        mappings = translate_files(client, files, locale, glossary_id)
        out_dir = ROOT / "docs" / "manual" / locale
        out_dir.mkdir(parents=True, exist_ok=True)
        for name, (front, pieces, _seen, _context) in files.items():
            (out_dir / name).write_text(
                render_file(front, pieces, mappings[name], locale, commit)
            )
        print(f"wrote docs/manual/{locale}/ ({len(files)} files)", flush=True)


if __name__ == "__main__":
    main()

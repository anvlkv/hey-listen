#!/usr/bin/env python3
"""Translate the English manual with DeepL, preserving Markdown structure.

Usage:
    python3 scripts/i18n/translate_docs.py [--dry-run] <locale> [<locale> ...]

The manual is translated segment by segment (headings, paragraphs, list items, table
cells) through one deduplicated JSON payload per locale, so repeated prose is billed
once and fenced code / inline code / URLs / HTML tags are replaced with sentinels and
never sent to the API. Markdown structure (headings, list markers, table pipes, code
fences, links) is restored verbatim.

This is the "technical documentation translated progressively" tier: call it only for
the locales whose manual should be advanced, after the website and app UI are done.
Front matter keeps the English slug and moves locale/status/sourceCommit.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path

from common import DEEPL_TARGET, DEFAULT_GLOSSARY, ROOT, run_deepl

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


def collect_segments():
    files = {}
    unique = {}
    for path in sorted(MANUAL_EN.glob("*.md")):
        front, body = split_frontmatter(path.read_text())
        protected_pieces = []
        for kind, text in parse_body(body):
            if kind == "raw":
                protected_pieces.append((kind, text))
                continue
            protected, tokens = stash_tokens(text)
            if not needs_translation(protected):
                protected_pieces.append(("raw", text))
                continue
            unique.setdefault(text, (protected, tokens))
            protected_pieces.append(("seg", text))
        files[path.name] = (front, protected_pieces)

    payload = {}
    originals = {}
    for i, (key, (protected, tokens)) in enumerate(unique.items()):
        skey = f"s{i}"
        payload[skey] = protected
        originals[skey] = (key, tokens)
    return files, payload, originals


def translate_segments(locale, payload, originals, glossary, tmp):
    src = Path(tmp) / "docs-en.json"
    out = Path(tmp) / f"docs-{locale}.json"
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
        mapping[original] = restore_tokens(value, tokens)
    return mapping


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
    args = parser.parse_args()

    unknown = [loc for loc in args.locales if loc not in DEEPL_TARGET]
    if unknown:
        raise SystemExit(f"unsupported locale(s): {', '.join(unknown)}")

    files, payload, originals = collect_segments()
    chars = sum(len(v) for v in payload.values())
    print(
        f"{len(payload)} unique segments, {chars} chars per locale; "
        f"{len(args.locales)} locales = {chars * len(args.locales)} chars",
        flush=True,
    )
    if args.dry_run:
        return

    commit = args.source_commit or source_commit()
    with tempfile.TemporaryDirectory(prefix="heylisten-i18n-docs-") as tmp:
        for locale in args.locales:
            mapping = translate_segments(locale, payload, originals, args.glossary, tmp)
            out_dir = ROOT / "docs" / "manual" / locale
            out_dir.mkdir(parents=True, exist_ok=True)
            for name, (front, pieces) in files.items():
                (out_dir / name).write_text(render_file(front, pieces, mapping, locale, commit))
            print(f"wrote docs/manual/{locale}/ ({len(files)} files)", flush=True)


if __name__ == "__main__":
    main()

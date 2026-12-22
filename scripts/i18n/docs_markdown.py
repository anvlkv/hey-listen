#!/usr/bin/env python3
"""Markdown structure and translation-reuse helpers for the manual translator.

`parse_body` splits a chapter into raw and translatable pieces so headings, code fences
and list markers are restored verbatim. `previous_translations` aligns the existing locale
chapter with the English it was translated from (recorded by `sourceCommit` in the locale
front matter), mapping each English segment to its current translation so a run only pays
for new or changed segments.
"""

from __future__ import annotations

import re
import subprocess

from common import ROOT

def git_show_text(rev: str, rel: str) -> str | None:
    """A committed file's text, or None when the revision does not contain it."""
    try:
        return subprocess.run(
            ["git", "show", f"{rev}:{rel}"],
            cwd=ROOT,
            check=True,
            capture_output=True,
            text=True,
        ).stdout
    except (OSError, subprocess.CalledProcessError):
        return None


def front_value(front: str, key: str) -> str | None:
    for line in front.splitlines():
        if line.startswith(f"{key}:"):
            return line.split(":", 1)[1].strip()
    return None


def previous_translations(name: str, front: str, locale_body: str) -> dict[str, str]:
    """English segment -> its existing translation, aligned at the chapter's sourceCommit.

    The parser is deterministic, so the old English and the current translation have the
    same piece structure; zipping the two pairs each English segment with what was
    translated from it. A chapter with no prior translation (or a reshaped one) maps to
    nothing and is translated in full.
    """
    commit = front_value(front, "sourceCommit")
    if not commit:
        return {}
    old_en = git_show_text(commit, f"docs/manual/en/{name}")
    if old_en is None:
        return {}
    _old_front, old_body = split_frontmatter(old_en)
    old_pieces = parse_body(old_body)
    locale_pieces = parse_body(locale_body)
    if len(old_pieces) != len(locale_pieces):
        return {}
    mapping = {}
    for (kind_a, text_a), (kind_b, text_b) in zip(old_pieces, locale_pieces):
        if kind_a != kind_b:
            return {}
        if kind_a == "seg" and text_b != text_a:
            mapping[text_a] = text_b
    return mapping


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


def reuse_for_locale(locale, files):
    """Per chapter: English segment -> existing translation (from the old sourceCommit)."""
    reuses = {}
    for name, (_front, _pieces, _seen, _context, _body) in files.items():
        out = ROOT / "docs" / "manual" / locale / name
        if not out.exists():
            reuses[name] = {}
            continue
        locale_front, locale_body = split_frontmatter(out.read_text())
        reuses[name] = previous_translations(name, locale_front, locale_body)
    return reuses


def pending_segments(files, reuse_maps):
    """Per chapter: translatable segments not already covered by an existing translation."""
    pending = {}
    for name, (_front, _pieces, seen, _context, _body) in files.items():
        reuse = reuse_maps.get(name, {})
        pending[name] = {text: entry for text, entry in seen.items() if text not in reuse}
    return pending

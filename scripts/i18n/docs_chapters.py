#!/usr/bin/env python3
"""Chapter selection and context helpers for the manual translation script."""

from __future__ import annotations

from common import ROOT

MANUAL_EN = ROOT / "docs" / "manual" / "en"


def select_chapters(requested: list[str] | None) -> list[str]:
    """Resolve chapter numbers, stems, slugs or filenames to sorted manual filenames."""
    names = sorted(path.name for path in MANUAL_EN.glob("*.md"))
    if not requested:
        return names
    by_key: dict[str, str] = {}
    for name in names:
        stem = name[:-3]
        keys = {name.lower(), stem.lower(), stem.replace("_", "-").lower()}
        number = stem.split("_", 1)[0]
        if number.isdigit():
            keys.add(number)
        for key in keys:
            by_key[key] = name
    selected: set[str] = set()
    for raw in requested:
        for token in raw.split(","):
            key = token.strip().lower().removesuffix(".md")
            match = by_key.get(key) or by_key.get(key.replace("-", "_"))
            if match is None:
                raise SystemExit(
                    f"unknown chapter {token.strip()!r}; available: {', '.join(names)}"
                )
            selected.add(match)
    return [name for name in names if name in selected]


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

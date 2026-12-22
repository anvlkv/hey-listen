#!/usr/bin/env python3
"""Incremental-translation helpers for the UI, landing and Fluent catalogues.

A locale's existing catalogue is reused wherever its English source is unchanged since
the last commit (`HEAD`), so a run only pays for new, changed or still-English strings.
The English sources are still the only keys; changed keys are detected against the
committed English files, which keeps the pipeline diff-only without storing a cache.
"""

from __future__ import annotations

import json
import re
import subprocess

from common import ROOT
from ui_tables import INVARIANT, PLURAL_CATEGORIES

APP_EN = ROOT / "src" / "i18n" / "locales" / "en"
LANDING_EN = ROOT / "landing" / "src" / "i18n" / "ui" / "en.json"
FTL_EN = ROOT / "src-tauri" / "locales" / "en" / "app.ftl"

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


def _git_head(path):
    """The file's committed text, or None when it cannot be read from git."""
    try:
        rel = path.relative_to(ROOT).as_posix()
        out = subprocess.run(
            ["git", "show", f"HEAD:{rel}"],
            cwd=ROOT,
            check=True,
            capture_output=True,
            text=True,
        ).stdout
        return out
    except (OSError, ValueError, subprocess.CalledProcessError):
        return None


def _parse_flat(raw):
    if raw is None:
        return {}
    try:
        return dict(leaves(json.loads(raw)))
    except json.JSONDecodeError:
        return {}


def _parse_ftl(raw):
    values = {}
    if raw is None:
        return values
    for line in raw.splitlines():
        match = re.match(r"^([a-zA-Z0-9_-]+) = (.*)$", line)
        if match:
            values[match.group(1)] = match.group(2)
    return values


def previous_sources(app, landing, ftl_entries):
    """The committed English values, so changed keys can be told from untouched ones."""
    prev_app = {}
    for name in app:
        raw = _git_head(APP_EN / f"{name}.json")
        prev_app[name] = _parse_flat(raw)
    prev_landing = _parse_flat(_git_head(LANDING_EN))
    prev_ftl = _parse_ftl(_git_head(FTL_EN))
    return prev_app, prev_landing, prev_ftl


def _plural_value(target, base, suffix, locale):
    if f"{base}_{suffix}" in target:
        return target[f"{base}_{suffix}"]
    for category in PLURAL_CATEGORIES[locale]:
        if f"{base}_{category}" in target:
            return target[f"{base}_{category}"]
    return None


def _reuse_app(category, target, previous, locale):
    """Source text -> existing translation for keys that are unchanged in English."""
    reuse = {}
    for path, value in leaves(category):
        if not isinstance(value, str) or not needs_translation(value):
            continue
        base = re.sub(r"_(one|other)$", "", path)
        plural = base != path
        if plural:
            suffix = path.rsplit("_", 1)[1]
            existing = _plural_value(target, base, suffix, locale)
        else:
            existing = target.get(path)
        if (
            isinstance(existing, str)
            and existing
            and existing != value
            and previous.get(path) == value
        ):
            reuse.setdefault(value, existing)
    return reuse


def reuse_map(app, landing, ftl_entries, locale, previous):
    """Every English string that already has a current translation for `locale`."""
    prev_app, prev_landing, prev_ftl = previous
    out_app = ROOT / "src" / "i18n" / "locales" / locale
    reuse_app = {}
    for name, category in app.items():
        path = out_app / f"{name}.json"
        target = _parse_flat(path.read_text()) if path.exists() else {}
        reuse_app[f"app:{name}"] = _reuse_app(category, target, prev_app[name], locale)
    landing_path = ROOT / "landing" / "src" / "i18n" / "ui" / f"{locale}.json"
    landing_target = _parse_flat(landing_path.read_text()) if landing_path.exists() else {}
    reuse_landing = _reuse_app(landing, landing_target, prev_landing, locale)
    ftl_path = ROOT / "src-tauri" / "locales" / locale / "app.ftl"
    ftl_target = _parse_ftl(ftl_path.read_text() if ftl_path.exists() else None)
    reuse_ftl = {}
    for _index, msg_id, value in ftl_entries:
        if re.match(r"^analyzer-.*-title$", msg_id) or not needs_translation(value):
            continue
        existing = ftl_target.get(msg_id)
        if existing and existing != value and prev_ftl.get(msg_id) == value:
            reuse_ftl.setdefault(value, existing)
    return {
        **reuse_app,
        "landing": reuse_landing,
        "ftl": reuse_ftl,
    }


def pending_groups(groups, reuse):
    """Drop strings that already have a current translation for this locale."""
    return {
        name: [text for text in texts if text not in reuse.get(name, {})]
        for name, texts in groups.items()
    }

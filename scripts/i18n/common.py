#!/usr/bin/env python3
"""Shared helpers for the DeepL localisation scripts in this directory."""

from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# App locale ids -> DeepL target codes. Keep in step with `src/lib/locales.ts`.
DEEPL_TARGET = {
    "ja": "ja",
    "de": "de",
    "zh-CN": "zh-hans",
    "es": "es",
    "fr": "fr",
    "pt-BR": "pt-br",
    "ko": "ko",
    "ru": "ru",
}

DEFAULT_GLOSSARY = "heylisten-terminology"


def load_api_key() -> None:
    """Load `DEEPL_API_KEY` from the environment, or the repository `.env`."""
    if os.environ.get("DEEPL_API_KEY"):
        return
    env_file = ROOT / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text().splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, value = stripped.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def run_deepl(args: list[str]) -> None:
    """Run the globally installed `deepl` CLI with the API key from `.env`."""
    load_api_key()
    if shutil.which("deepl") is None:
        raise SystemExit("deepl CLI not found — install `@deepl/cli` globally first")
    subprocess.run(["deepl", *args], check=True)

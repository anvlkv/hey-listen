#!/usr/bin/env python3
"""Shared helpers for the DeepL localisation scripts in this directory."""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    import deepl

ROOT = Path(__file__).resolve().parents[2]

# App locale ids -> DeepL target codes. Keep in step with `src/lib/locales.ts`.
DEEPL_TARGET = {
    "ja": "JA",
    "de": "DE",
    "zh-CN": "ZH-HANS",
    "es": "ES",
    "fr": "FR",
    "pt-BR": "PT-BR",
    "ko": "KO",
    "ru": "RU",
}

DEFAULT_GLOSSARY = "heylisten-terminology"

# Formal, polite register across every surface (German "Sie", Japanese です/ます).
# `prefer_more` falls back to the language's default where it has no formal mode.
FORMALITY = "prefer_more"

# Shared product and style brief sent as DeepL `context` with every request. DeepL
# does not bill context characters, and it keeps terminology, register and voice
# consistent across every surface and locale.
STYLE_CONTEXT = (
    "Hey Listen is an open-source, public-domain desktop audio analysis workbench "
    "for macOS, Windows and Linux. A user opens, captures or synthesizes a source, "
    "frames an analysis window on the Timeline, measures it with analyzers, shapes "
    "sound with a filter graph or synth graph, keeps findings as annotations, compares "
    "two projects, and exports data. Translate in plain, precise, direct, friendly "
    "product voice: short sentences, imperative mood for controls, no marketing hype "
    "or colloquialisms. Keep product and domain names consistent across every string: "
    "Hey Listen, Timeline, Workbench, Source, Analyzer, Annotation, Filter, Synth, "
    "Graph, Compare, Preview, Project, Export. Keep units, acronyms and identifiers "
    "exactly as written: Hz, kHz, MHz, dBFS, LUFS, dB, LU, RMS, FFT, STFT, MFCC, pYIN, "
    "YIN, BPM, LRA, ERB, Bark, Mel, sone, phon, WAV, FLAC, AIFF, PCM, CSV, JSON, PNG, "
    "MCP, CLI, API. Use a formal, polite register consistently (German Sie, French "
    "vous, Spanish usted, Japanese です/ます, Russian вы). Preserve placeholder and "
    "sentinel tokens exactly as written (for example {{count}}, {name}, ⟦0⟧)."
)

# DeepL accepts at most 50 text parameters and 128 KiB per request.
MAX_TEXTS_PER_REQUEST = 50
MAX_CHARS_PER_REQUEST = 50_000

_UUID = re.compile(r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")


def load_api_key() -> str:
    """Return `DEEPL_API_KEY` from the environment, falling back to the repository `.env`."""
    key = (os.environ.get("DEEPL_API_KEY") or "").strip()
    if not key:
        env_file = ROOT / ".env"
        if env_file.exists():
            for line in env_file.read_text().splitlines():
                stripped = line.strip()
                if not stripped or stripped.startswith("#") or "=" not in stripped:
                    continue
                name, value = stripped.split("=", 1)
                if name.strip() == "DEEPL_API_KEY":
                    key = value.strip().strip('"').strip("'")
                    break
    if not key:
        raise SystemExit("DEEPL_API_KEY not found in the environment or repository .env")
    os.environ.setdefault("DEEPL_API_KEY", key)
    return key


def make_client() -> "deepl.DeepLClient":
    """Build a DeepL client using the Python SDK and the repository API key."""
    import deepl

    return deepl.DeepLClient(
        load_api_key(),
        app_info=deepl.AppInfo("heylisten-i18n", "1.0"),
        max_retries=5,
        timeout_s=30.0,
    )


def resolve_glossary(client: "deepl.DeepLClient", name_or_id: str | None) -> str | None:
    """Resolve a glossary name or id to a glossary id; `None`/empty disables it."""
    if not name_or_id:
        return None
    import deepl

    glossaries = []
    for lister in ("list_multilingual_glossaries", "list_glossaries"):
        method = getattr(client, lister, None)
        if method is None:
            continue
        try:
            glossaries.extend(method())
        except deepl.DeepLException:
            continue

    for glossary in glossaries:
        if name_or_id in (getattr(glossary, "glossary_id", None), getattr(glossary, "name", None)):
            return glossary.glossary_id
    if _UUID.match(name_or_id):
        return name_or_id
    raise SystemExit(
        f"DeepL glossary {name_or_id!r} not found. Create it first (see "
        "scripts/i18n/README.md) or pass --glossary with an existing glossary id."
    )


def _chunks(texts: list[str]):
    """Yield `(start, batch)` groups within DeepL's per-request text and size limits."""
    start = 0
    size = 0
    batch: list[str] = []
    for index, text in enumerate(texts):
        if batch and (len(batch) >= MAX_TEXTS_PER_REQUEST or size + len(text) > MAX_CHARS_PER_REQUEST):
            yield start, batch
            start = index
            batch = []
            size = 0
        batch.append(text)
        size += len(text)
    if batch:
        yield start, batch


def translate_batch(
    client: "deepl.DeepLClient",
    texts: list[str],
    target_lang: str,
    context: str,
    glossary_id: str | None,
) -> list[str]:
    """Translate one batch of texts with full style context and controlled terminology."""
    import deepl

    if not texts:
        return []
    full_context = f"{STYLE_CONTEXT}\n\n{context}"
    results: list[str] = [""] * len(texts)
    for start, batch in _chunks(texts):
        kwargs = {
            "source_lang": "EN",
            "target_lang": target_lang,
            "context": full_context,
            "formality": FORMALITY,
            "preserve_formatting": True,
            "model_type": "prefer_quality_optimized",
        }
        if glossary_id:
            kwargs["customizations"] = deepl.TranslationCustomizations(glossary_ids=[glossary_id])
        translated = client.translate_text(batch, **kwargs)
        if len(translated) != len(batch):
            raise RuntimeError(f"DeepL returned {len(translated)} results for {len(batch)} texts")
        for offset, result in enumerate(translated):
            results[start + offset] = result.text
    return results

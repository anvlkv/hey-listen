"""Parametrization cases loaded from the committed manifest + golden files."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def cases(tier: str) -> list:
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    out = []
    for fixture in manifest["fixtures"]:
        golden_path = ROOT / "golden" / f"{fixture['name']}.json"
        if not golden_path.is_file():
            continue
        golden = json.loads(golden_path.read_text(encoding="utf-8"))
        for entry in fixture["analyses"]:
            if entry["tier"] != tier:
                continue
            checks = golden["analyses"][entry["id"]]["checks"]
            out.append((fixture["name"], entry, checks))
    return out

"""Compute and write the committed golden reference data (M47.B).

    python -m generators.golden [--out DIR]

Reads `manifest.json`, builds the reference checks for every exact/cross-check
analysis, and writes `golden/<fixture>.json`. The golden files are committed; CI
regenerates them and fails on a diff, exactly like `src/bindings/`.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from .provenance import provenance_for
from .ref import build_checks
from .spec import REFERENCE_SOURCE

ROOT = Path(__file__).resolve().parents[1]
TIERED = {"exact", "cross-check", "benchmark"}


def _entry(fixture_name: str, entry: dict, checks: list[dict]) -> dict:
    provenance = provenance_for(
        entry["tool"], entry["tier"], REFERENCE_SOURCE.get(entry["tool"])
    )
    return {"tool": entry["tool"], "tier": entry["tier"], **provenance, "checks": checks}


def _rounded(value):
    """Keep committed golden values stable across platforms (6 decimal places).

    Signed zero is canonicalised to `0.0`: a reference computation can legitimately
    return `-0.0` on one platform's floating-point library and `0.0` on another, and
    the two are numerically equal but serialize differently in the JSON golden.
    """
    if isinstance(value, float):
        rounded = round(value, 6)
        return 0.0 if rounded == 0.0 else rounded
    if isinstance(value, list):
        return [_rounded(item) for item in value]
    if isinstance(value, dict):
        return {key: _rounded(item) for key, item in value.items()}
    return value


def _significant(value: float, digits: int = 4) -> float:
    if value == 0.0:
        return 0.0
    return float(f"{value:.{digits}g}")


def _snapshot_checks(fixture_name: str, entry: dict, envelope: dict) -> list[dict]:
    """Regression characterisation: the engine's current numbers for a recording."""
    checks = []
    for item in envelope["summary"]["items"]:
        value = _significant(float(item["value"]))
        tolerance = max(1e-3, abs(value) * 1e-3)
        checks.append(
            {
                "summaryKey": item["key"],
                "value": _rounded(value),
                "atol": _rounded(tolerance),
            }
        )
    if not checks:
        raise AssertionError(f"recording {fixture_name}/{entry['id']} has no summary items")
    return checks


def golden_for(fixture: dict, root: Path, cli=None) -> dict | None:
    entries: dict[str, dict] = {}
    if fixture.get("kind") == "recording":
        if cli is None:
            from harness import cli as cli_driver

            cli = cli_driver.find_cli()
        from harness import cli as cli_driver

        analyses = fixture["analyses"]
        envelopes = cli_driver.run_analyses(
            cli,
            root / fixture["file"],
            [entry["tool"] for entry in analyses],
            analyses[0]["params"],
            analyses[0]["options"],
            window=analyses[0].get("window"),
            filter=analyses[0].get("filter"),
        )
        for entry in analyses:
            checks = _snapshot_checks(fixture["name"], entry, envelopes[entry["tool"]])
            entries[entry["id"]] = _entry(fixture["name"], entry, checks)
    else:
        for entry in fixture["analyses"]:
            if entry["tier"] not in TIERED:
                continue
            checks = _rounded(build_checks(fixture, entry, root))
            entries[entry["id"]] = _entry(fixture["name"], entry, checks)
    if not entries:
        return None
    return {"fixture": fixture["name"], "analyses": entries}


def build(root: Path = ROOT) -> dict[str, dict]:
    manifest_path = root / "manifest.json"
    if not manifest_path.is_file():
        raise FileNotFoundError(
            f"{manifest_path} is missing — run `python -m generators.build` first"
        )
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    golden_dir = root / "golden"
    golden_dir.mkdir(parents=True, exist_ok=True)
    written: dict[str, dict] = {}
    for fixture in data["fixtures"]:
        golden = golden_for(fixture, root)
        if golden is None:
            continue
        path = golden_dir / f"{fixture['name']}.json"
        path.write_text(json.dumps(golden, indent=2) + "\n", encoding="utf-8")
        written[fixture["name"]] = golden
    # Remove stale golden files that no longer belong to a fixture in the manifest.
    expected = {f"{name}.json" for name in written}
    for path in golden_dir.glob("*.json"):
        if path.name not in expected:
            path.unlink()
    return written


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT, help="reference suite root")
    args = parser.parse_args(argv)
    written = build(args.out)
    entries = sum(len(item["analyses"]) for item in written.values())
    print(f"wrote {len(written)} golden files ({entries} analyses) under {args.out / 'golden'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

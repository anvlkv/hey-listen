"""Write the deterministic fixtures and the committed manifest (M47.A).

    python -m generators.build [--out DIR]

The WAVs are generated under `tests/reference/fixtures/` (gitignored); `manifest.json`
is committed and diff-checked by CI together with the golden data.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from .manifest import manifest
from .signals import write_fixture

ROOT = Path(__file__).resolve().parents[1]


def fixture_spec(fixture: dict) -> dict:
    """The generator's input: the fixture shape plus its creation parameters."""
    spec = dict(fixture["parameters"])
    spec.update(
        {
            "generator": fixture["generator"],
            "sampleRate": fixture["sampleRate"],
            "duration": fixture["duration"],
            "channels": fixture["channels"],
        }
    )
    return spec


def build(root: Path = ROOT) -> dict:
    data = manifest()
    fixtures_dir = root / "fixtures"
    for fixture in data["fixtures"]:
        if fixture.get("kind") == "recording":
            if not (root / fixture["file"]).is_file():
                raise FileNotFoundError(f"missing recording fixture: {root / fixture['file']}")
            continue
        path = root / fixture["file"]
        write_fixture(path, fixture_spec(fixture))
    manifest_path = root / "manifest.json"
    manifest_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    return data


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT, help="reference suite root")
    args = parser.parse_args(argv)
    data = build(args.out)
    count = len(data["fixtures"])
    analyses = sum(len(item["analyses"]) for item in data["fixtures"])
    print(f"built {count} fixtures ({analyses} analyses) under {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

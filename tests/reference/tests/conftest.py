from __future__ import annotations

import json
import math
from copy import deepcopy
from pathlib import Path

import jsonschema
import pytest

from generators import build as fixture_build
from generators import signals
from harness import cli as cli_driver
from harness import tiers


@pytest.fixture(scope="session")
def reference_root() -> Path:
    return Path(__file__).resolve().parents[1]


@pytest.fixture(scope="session")
def manifest_data(reference_root: Path) -> dict:
    manifest_path = reference_root / "manifest.json"
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    for fixture in data["fixtures"]:
        if fixture.get("kind") == "recording":
            continue
        wav = reference_root / fixture["file"]
        # Regenerate deterministically so a fresh checkout has its WAV fixtures.
        signals.write_fixture(wav, fixture_build.fixture_spec(fixture))
    return data


@pytest.fixture(scope="session")
def cli_path() -> Path:
    return cli_driver.find_cli()


@pytest.fixture(scope="session")
def envelope_schema(reference_root: Path) -> dict:
    return json.loads(
        (reference_root / "schemas" / "envelope.schema.json").read_text(encoding="utf-8")
    )


@pytest.fixture(scope="session")
def inventory(cli_path: Path) -> list[str]:
    return [item["id"] for item in cli_driver.list_analyzers(cli_path)]


@pytest.fixture(scope="session")
def tier_map(inventory: list[str]) -> dict[str, str]:
    return tiers.tiers_for(inventory)


@pytest.fixture(scope="session")
def fixture_map(manifest_data: dict) -> dict[str, dict]:
    return {fixture["name"]: fixture for fixture in manifest_data["fixtures"]}


def _validate(
    envelope: dict,
    *,
    fixture_name: str,
    tool: str,
    params: dict,
    options: dict,
    schema: dict,
) -> None:
    jsonschema.validate(instance=envelope, schema=schema)
    assert envelope["result"]["tool"] == tool
    assert envelope["summary"]["tool"] == tool
    # The engine echoes the settings the call ran with; the harness never assumes
    # a default, so the echo must match the manifest exactly.
    assert envelope["params"] == params, (
        f"{fixture_name}/{tool}: params echo differs from the request"
    )
    for opt_key, opt_value in options.items():
        echoed = envelope["options"].get(opt_key)
        if isinstance(opt_value, (int, float)) and not isinstance(opt_value, bool):
            assert echoed is not None and math.isclose(
                float(echoed), float(opt_value), rel_tol=1e-9, abs_tol=1e-9
            ), f"{fixture_name}/{tool}: option {opt_key} echoed {echoed}, requested {opt_value}"
        else:
            assert echoed == opt_value


@pytest.fixture(scope="session")
def analyze(
    reference_root: Path,
    fixture_map: dict,
    cli_path: Path,
    envelope_schema: dict,
):
    """Run one analyzer through the real CLI, validate its envelope and cache it."""
    cache: dict[str, dict] = {}

    def run(
        fixture_name: str,
        tool: str,
        *,
        params: dict | None = None,
        options: dict | None = None,
        window: dict | None = None,
        filter: str | None = None,
    ) -> dict:
        fixture = fixture_map[fixture_name]
        effective_params = deepcopy(params) if params is not None else _default_params()
        effective_options = options or {}
        key = json.dumps(
            [fixture_name, tool, effective_params, effective_options, window, filter],
            sort_keys=True,
        )
        if key in cache:
            return cache[key]
        wav = reference_root / fixture["file"]
        envelope = cli_driver.run_analysis(
            cli_path,
            wav,
            tool,
            effective_params,
            effective_options,
            window=window,
            filter=filter,
        )
        _validate(
            envelope,
            fixture_name=fixture_name,
            tool=tool,
            params=effective_params,
            options=effective_options,
            schema=envelope_schema,
        )
        cache[key] = envelope
        return envelope

    return run


@pytest.fixture(scope="session")
def analyze_recording(reference_root: Path, fixture_map: dict, cli_path: Path, envelope_schema: dict):
    """Analyze a recording's tools in one CLI invocation (one decode per recording)."""
    cache: dict[str, dict[str, dict]] = {}

    def run(fixture_name: str, tool: str) -> dict:
        if fixture_name not in cache:
            fixture = fixture_map[fixture_name]
            entries = fixture["analyses"]
            params = entries[0]["params"]
            options = entries[0]["options"]
            window = entries[0].get("window")
            filter = entries[0].get("filter")
            tools = [entry["tool"] for entry in entries]
            envelopes = cli_driver.run_analyses(
                cli_path,
                reference_root / fixture["file"],
                tools,
                params,
                options,
                window=window,
                filter=filter,
            )
            for entry in entries:
                _validate(
                    envelopes[entry["tool"]],
                    fixture_name=fixture_name,
                    tool=entry["tool"],
                    params=entry["params"],
                    options=entry["options"],
                    schema=envelope_schema,
                )
            cache[fixture_name] = envelopes
        return cache[fixture_name][tool]

    return run


def _default_params() -> dict:
    from generators.manifest import params as default_params

    return default_params()

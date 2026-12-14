"""Local-only full-recording coverage (M47).

Outside CI, every supplied recording is stepped across its whole duration with
`--windows` and every analyzer is run at once with `--all`. This is intentionally long;
CI keeps the fast two-second mid-recording regression golden instead.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

import pytest

from harness import cli as cli_driver
from harness import mode

ROOT = Path(__file__).resolve().parents[1]


def _recordings() -> list[dict]:
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    return [fixture for fixture in manifest["fixtures"] if fixture.get("kind") == "recording"]


RECORDINGS = _recordings()


@pytest.mark.skipif(
    not mode.full_recordings_enabled(),
    reason=(
        "CI uses the short mid-recording regression window; "
        "set HEY_LISTEN_REFERENCE_FULL=1 to force the full run"
    ),
)
@pytest.mark.parametrize(
    "fixture",
    RECORDINGS,
    ids=[fixture["name"] for fixture in RECORDINGS],
)
def test_full_recording_all_analyzers(fixture, cli_path, reference_root, inventory):
    window_secs = float(os.environ.get("HEY_LISTEN_REFERENCE_WINDOW_SECS", "2.0"))
    step_secs = float(os.environ.get("HEY_LISTEN_REFERENCE_STEP_SECS", window_secs))
    duration = float(fixture["duration"])
    windows = mode.stepping_windows(duration, window_secs, step_secs)
    assert windows, f"{fixture['name']}: no windows"
    assert windows[0][0] == 0.0
    assert windows[-1][1] == round(duration, 3), (
        f"{fixture['name']}: last window {windows[-1]} does not reach {duration}"
    )

    params = fixture["analyses"][0]["params"]
    windows_file = reference_root / "fixtures" / f".windows_{fixture['name']}.txt"
    windows_file.write_text(
        "\n".join(f"{start},{end}" for start, end in windows) + "\n", encoding="utf-8"
    )
    try:
        records, code, stderr = cli_driver.run_all_windows(
            cli_path,
            reference_root / fixture["file"],
            windows_file,
            params,
        )
    finally:
        windows_file.unlink(missing_ok=True)

    spatial_supported = int(fixture["channels"]) >= 2
    expected_tools = set(inventory) - (set() if spatial_supported else {"spatial"})
    errors = [record for record in records if "error" in record]
    unexpected = [
        record
        for record in errors
        if not (record.get("tool") == "spatial" and not spatial_supported)
    ]
    assert not unexpected, (
        f"{fixture['name']}: unexpected analyzer errors: {unexpected[:5]}"
    )
    expected_exit = 0 if spatial_supported else 1
    assert code == expected_exit, (
        f"{fixture['name']}: CLI exited {code}, expected {expected_exit}; "
        f"stderr tail: {stderr[-1000:]}"
    )

    seen: dict[tuple[float, float], set[str]] = {}
    for record in records:
        if "error" in record:
            continue
        tool = record["summary"]["tool"]
        window = record["window"]
        key = (round(float(window["start"]), 3), round(float(window["end"]), 3))
        seen.setdefault(key, set()).add(tool)
    expected_windows = set(windows)
    assert set(seen) == expected_windows, (
        f"{fixture['name']}: windows returned differ from the stepped list"
    )
    for window in expected_windows:
        missing = expected_tools - seen[window]
        assert not missing, (
            f"{fixture['name']} window {window}: missing analyzers {sorted(missing)}"
        )

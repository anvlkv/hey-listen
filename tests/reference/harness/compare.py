"""Tolerance checks over a CLI envelope (M47.C).

A golden entry is a list of checks; each check carries its own tolerance (stored with
the value in `golden/*.json`). A mismatch is reported as a finding: the analyzer, the
fixture, the expected vs actual value, and the tolerance.
"""

from __future__ import annotations

import math
import re
from typing import Any

_TOKEN = re.compile(r"([^.\[\]]+)|\[([0-9]+)\]")


def resolve_path(document: Any, path: str) -> Any:
    """Walk a dotted path with optional `[index]` segments through JSON values."""
    current = document
    for match in _TOKEN.finditer(path):
        key, index = match.groups()
        if key:
            if not isinstance(current, dict):
                raise KeyError(path)
            current = current[key]
        else:
            if not isinstance(current, list):
                raise KeyError(path)
            current = current[int(index)]
    return current


def summary_value(envelope: dict, key: str) -> Any:
    for item in envelope.get("summary", {}).get("items", []):
        if item.get("key") == key:
            return item.get("value")
    raise KeyError(f"summary item `{key}` is absent")


def _close(actual: Any, expected: Any, atol: float, rtol: float) -> bool:
    if expected is None:
        return actual is None
    if actual is None or isinstance(actual, bool) or isinstance(expected, bool):
        return actual == expected
    if isinstance(expected, (int, float)) and isinstance(actual, (int, float)):
        if not (math.isfinite(actual) and math.isfinite(expected)):
            return actual == expected
        return math.isclose(actual, expected, rel_tol=rtol, abs_tol=atol)
    return actual == expected


def _tol_text(atol: float, rtol: float) -> str:
    parts = []
    if atol:
        parts.append(f"atol={atol:g}")
    if rtol:
        parts.append(f"rtol={rtol:g}")
    return ", ".join(parts) if parts else "exact"


def evaluate_checks(
    checks: list[dict],
    envelope: dict,
    *,
    fixture: str,
    tool: str,
    sample_rate: int | None = None,
) -> list[str]:
    """Return every mismatch report for one golden entry (empty = all match)."""
    failures: list[str] = []
    for check in checks:
        if "summaryKey" in check:
            key = check["summaryKey"]
            expected = check["value"]
            atol = float(check.get("atol", 0.0))
            rtol = float(check.get("rtol", 0.0))
            try:
                actual = summary_value(envelope, key)
            except KeyError as exc:
                failures.append(
                    f"{fixture}/{tool} summary[{key}]: {exc} (expected {expected!r}, "
                    f"tolerance {_tol_text(atol, rtol)})"
                )
                continue
            if not _close(actual, expected, atol, rtol):
                failures.append(
                    f"{fixture}/{tool} summary[{key}]: expected {expected!r}, got "
                    f"{actual!r} (tolerance {_tol_text(atol, rtol)})"
                )
            continue

        path = check.get("path")
        if path is None:
            failures.append(f"{fixture}/{tool}: malformed check (no path): {check!r}")
            continue
        try:
            actual = resolve_path(envelope, path)
        except (KeyError, IndexError, TypeError):
            failures.append(
                f"{fixture}/{tool} {path}: path absent (expected {check.get('value', check.get('values', check.get('times')))!r})"
            )
            continue

        if "length" in check:
            expected_length = int(check["length"])
            actual_length = len(actual) if actual is not None else 0
            if actual_length != expected_length:
                failures.append(
                    f"{fixture}/{tool} {path}: expected length {expected_length}, got "
                    f"{actual_length} (tolerance exact)"
                )
            continue

        if "times" in check:
            expected_times = check["times"]
            atol = float(check.get("atolSeconds", 0.0))
            if "jitterHops" in check:
                hop = envelope.get("result", {}).get("hopSize")
                if hop is None or not sample_rate:
                    failures.append(
                        f"{fixture}/{tool} {path}: cannot resolve hop jitter "
                        f"(hopSize={hop}, sampleRate={sample_rate})"
                    )
                    continue
                atol = max(atol, float(check["jitterHops"]) * float(hop) / float(sample_rate))
            if not isinstance(actual, list):
                failures.append(
                    f"{fixture}/{tool} {path}: expected event list, got {type(actual).__name__}"
                )
                continue
            if len(actual) != len(expected_times):
                failures.append(
                    f"{fixture}/{tool} {path}: expected {len(expected_times)} events "
                    f"{expected_times!r}, got {len(actual)} {actual!r} "
                    f"(tolerance {atol:g} s)"
                )
                continue
            for index, (got, want) in enumerate(zip(actual, expected_times)):
                if got is None or abs(float(got) - float(want)) > atol:
                    failures.append(
                        f"{fixture}/{tool} {path}[{index}]: expected {want!r}, got "
                        f"{got!r} (tolerance {atol:g} s)"
                    )
            continue

        if "values" in check:
            expected_values = check["values"]
            atol = float(check.get("atol", 0.0))
            rtol = float(check.get("rtol", 0.0))
            if not isinstance(actual, list):
                failures.append(
                    f"{fixture}/{tool} {path}: expected array, got {type(actual).__name__}"
                )
                continue
            if len(actual) != len(expected_values):
                failures.append(
                    f"{fixture}/{tool} {path}: expected {len(expected_values)} values, "
                    f"got {len(actual)} (tolerance {_tol_text(atol, rtol)})"
                )
                continue
            mismatches = 0
            for index, (got, want) in enumerate(zip(actual, expected_values)):
                if not _close(got, want, atol, rtol):
                    mismatches += 1
                    if mismatches <= 5:
                        failures.append(
                            f"{fixture}/{tool} {path}[{index}]: expected {want!r}, got "
                            f"{got!r} (tolerance {_tol_text(atol, rtol)})"
                        )
            if mismatches > 5:
                failures.append(
                    f"{fixture}/{tool} {path}: {mismatches} total mismatches "
                    f"(tolerance {_tol_text(atol, rtol)})"
                )
            continue

        if "value" in check:
            expected = check["value"]
            atol = float(check.get("atol", 0.0))
            rtol = float(check.get("rtol", 0.0))
            if not _close(actual, expected, atol, rtol):
                failures.append(
                    f"{fixture}/{tool} {path}: expected {expected!r}, got {actual!r} "
                    f"(tolerance {_tol_text(atol, rtol)})"
                )
            continue

        failures.append(f"{fixture}/{tool}: unknown check kind: {check!r}")
    return failures


def assert_matches(
    checks: list[dict],
    envelope: dict,
    *,
    fixture: str,
    tool: str,
    sample_rate: int | None = None,
) -> None:
    failures = evaluate_checks(
        checks, envelope, fixture=fixture, tool=tool, sample_rate=sample_rate
    )
    if failures:
        raise AssertionError(
            "reference mismatch:\n  " + "\n  ".join(failures[:40]) +
            (f"\n  … and {len(failures) - 40} more" if len(failures) > 40 else "")
        )

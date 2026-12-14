"""Known findings the reference suite exposes without changing engine numerics (M47).

The milestone rule: a disagreement is a finding, not a silent fix. When the finding is
confirmed against an independent reference, the golden value stays the independent one
and the test is marked xfail with the finding id so the gap stays visible in the test
report and in `FINDINGS.md`.
"""

from __future__ import annotations

KNOWN_FINDINGS: dict[tuple[str, str], str] = {
    ("sine_440", "loudnessIntegrated"): "F-1: integrated loudness applies the -0.691 LU offset twice",
    ("am_tone", "loudnessIntegrated"): "F-1: integrated loudness applies the -0.691 LU offset twice",
}


def known_finding(fixture: str, tool: str) -> str | None:
    return KNOWN_FINDINGS.get((fixture, tool))

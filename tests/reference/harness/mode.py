"""Local vs CI recording coverage (M47).

In CI the recordings are characterised over a short two-second window from the middle
of the file (fast, deterministic golden snapshots). Locally the recording tests step a
window across the whole recording and run every analyzer at once — long, but it proves
the full supplied recording is exercised.

Set `HEY_LISTEN_REFERENCE_FULL=0` to force the short mode locally (or `=1` to force the
full mode in a non-CI environment that sets `CI=true`).
"""

from __future__ import annotations

import os


def _truthy(value: str) -> bool:
    return value.strip().lower() not in {"", "0", "false", "no", "off"}


def is_ci() -> bool:
    return _truthy(os.environ.get("CI", ""))


def full_recordings_enabled() -> bool:
    override = os.environ.get("HEY_LISTEN_REFERENCE_FULL")
    if override is not None:
        return _truthy(override)
    return not is_ci()


def stepping_windows(
    duration: float, window_secs: float = 2.0, step_secs: float | None = None
) -> list[tuple[float, float]]:
    """Contiguous/stepped windows covering `0..duration`, including a final partial one."""
    if duration <= 0.0:
        raise ValueError(f"duration must be positive, got {duration}")
    if window_secs <= 0.0:
        raise ValueError(f"window_secs must be positive, got {window_secs}")
    step = window_secs if step_secs is None else step_secs
    if step <= 0.0:
        raise ValueError(f"step_secs must be positive, got {step}")
    windows: list[tuple[float, float]] = []
    start = 0.0
    eps = 1e-9
    while start < duration - eps:
        end = min(start + window_secs, duration)
        if end - start <= eps:
            break
        windows.append((round(start, 3), round(end, 3)))
        if end >= duration - eps:
            break
        start += step
    return windows

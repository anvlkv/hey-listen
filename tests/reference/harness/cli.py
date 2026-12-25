"""Driver for the real `hey-listen-cli` headless binary (M47.C).

The harness only uses the existing JSONL envelope: `analyzers --json` for the live
inventory and `analyze <fixture> -t <tool> --full` for one result.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
from pathlib import Path

REFERENCE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = Path(__file__).resolve().parents[3]


def find_cli() -> Path:
    """Locate the CLI binary; `HEY_LISTEN_CLI` overrides the search."""
    override = os.environ.get("HEY_LISTEN_CLI")
    if override:
        path = Path(override)
        if not path.is_file():
            raise FileNotFoundError(f"HEY_LISTEN_CLI does not point at a file: {path}")
        return path
    suffix = ".exe" if os.name == "nt" else ""
    candidates = [
        REPO_ROOT / "src-tauri" / "target" / "release" / f"hey-listen-cli{suffix}",
        REPO_ROOT / "src-tauri" / "target" / "debug" / f"hey-listen-cli{suffix}",
        # rust-analyzer's debug target (a convenient local build when no other exists).
        REPO_ROOT
        / "src-tauri"
        / "target"
        / "rust-analyzer"
        / "debug"
        / f"hey-listen-cli{suffix}",
    ]
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    found = shutil.which("hey-listen-cli")
    if found:
        return Path(found)
    searched = ", ".join(str(candidate) for candidate in candidates)
    raise FileNotFoundError(
        "hey-listen-cli not found; build it or set HEY_LISTEN_CLI. Searched: " + searched
    )


def _subprocess_env() -> dict[str, str]:
    env = os.environ.copy()
    # Keep the CLI's release/debug assertions from being inherited from a test runner.
    env.setdefault("RUST_BACKTRACE", "1")
    return env


def _run(cli: Path, args: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [str(cli), *args],
        capture_output=True,
        text=True,
        check=False,
        env=_subprocess_env(),
    )


def list_analyzers(cli: Path) -> list[dict]:
    result = _run(cli, ["analyzers", "--json"])
    if result.returncode != 0:
        raise RuntimeError(
            f"hey-listen-cli analyzers --json failed ({result.returncode}):\n{result.stderr}"
        )
    return json.loads(result.stdout)


def _kv_value(value) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, str):
        return value
    if isinstance(value, float):
        return repr(value)
    return str(value)


def _filter_arg(filter: str) -> str:
    """Pass a DOT string through; resolve a committed graph path from the suite root."""
    if "digraph" in filter or "{" in filter:
        return filter
    path = Path(filter)
    if not path.is_file():
        candidate = REFERENCE_ROOT / filter
        if not candidate.is_file():
            raise FileNotFoundError(f"filter graph not found: {filter}")
        path = candidate
    return str(path)


def analyze_args(
    wav: Path,
    tools: list[str],
    params: dict,
    options: dict | None = None,
    *,
    window: dict | None = None,
    filter: str | None = None,
) -> list[str]:
    args = ["analyze", str(wav)]
    for tool in tools:
        args += ["-t", tool]
    args.append("--full")
    if window:
        if window.get("start") is not None:
            args += ["--start", str(window["start"])]
        if window.get("end") is not None:
            args += ["--end", str(window["end"])]
    if filter:
        args += ["--filter", _filter_arg(filter)]
    for key, value in params.items():
        args += ["-p", f"{key}={_kv_value(value)}"]
    for key, value in (options or {}).items():
        args += ["-o", f"{key}={_kv_value(value)}"]
    return args


def run_analyses(
    cli: Path,
    wav: Path,
    tools: list[str],
    params: dict,
    options: dict | None = None,
    *,
    window: dict | None = None,
    filter: str | None = None,
) -> dict[str, dict]:
    """Run analyzers over one fixture (one decode) and return envelopes by tool."""
    result = _run(
        cli, analyze_args(wav, tools, params, options, window=window, filter=filter)
    )
    if result.returncode != 0:
        raise AssertionError(
            f"hey-listen-cli analyze failed for {wav.name}/{tools} "
            f"(exit {result.returncode}):\nSTDOUT:\n{result.stdout}\nSTDERR:\n{result.stderr}"
        )
    lines = [line for line in result.stdout.splitlines() if line.strip()]
    if len(lines) != len(tools):
        raise AssertionError(
            f"expected {len(tools)} JSONL envelopes for {wav.name}, got {len(lines)}:\n"
            f"{result.stdout}"
        )
    envelopes: dict[str, dict] = {}
    for line in lines:
        envelope = json.loads(line)
        if "error" in envelope:
            raise AssertionError(f"analyzer error for {wav.name}: {envelope['error']}")
        envelopes[envelope["result"]["tool"]] = envelope
    missing = set(tools) - set(envelopes)
    if missing:
        raise AssertionError(f"missing envelopes for {wav.name}: {sorted(missing)}")
    return envelopes


def run_analysis(
    cli: Path,
    wav: Path,
    tool: str,
    params: dict,
    options: dict | None = None,
    *,
    window: dict | None = None,
    filter: str | None = None,
) -> dict:
    """Run one analyzer over one fixture and return its parsed JSONL envelope."""
    return run_analyses(
        cli, wav, [tool], params, options, window=window, filter=filter
    )[tool]


def run_all_windows(
    cli: Path,
    wav: Path,
    windows_file: Path,
    params: dict,
) -> tuple[list[dict], int, str]:
    """Run `--all` analyzers over every `--windows` line in one CLI invocation.

    Returns the parsed JSONL records, the exit code and stderr. `--summary` keeps the
    output bounded for a full-length recording; error records carry `error`.
    """
    args = [
        "analyze",
        str(wav),
        "--all",
        "--windows",
        str(windows_file),
        "--summary",
    ]
    for key, value in params.items():
        args += ["-p", f"{key}={_kv_value(value)}"]
    result = _run(cli, args)
    records = [json.loads(line) for line in result.stdout.splitlines() if line.strip()]
    return records, result.returncode, result.stderr

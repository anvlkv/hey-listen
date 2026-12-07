//! `analyze` — open each file in turn (an audio file, or a saved `.heyl` project) and run
//! the requested tools over it.

use std::io::Write;
use std::path::Path;

use serde_json::json;

use hey_listen_lib::audio::analyzers::{self, AnalyzerId};
use hey_listen_lib::export::ExportFormat;
use hey_listen_lib::mcp::dispatch::HeadlessSession;

use super::output::emit;
use super::types::Request;

/// One analysis window: its bounds (absent = the session's current bound) and the tools
/// to run over it.
type Window = (Option<f64>, Option<f64>, Vec<AnalyzerId>);

/// Open each file in turn (an audio file, or a saved `.heyl` project) and run the requested
/// tools over it (over each `--windows` entry when a window list was given).
///
/// With `--jobs > 1` (and more than one file, and no `--out`/CSV export) the **files** run
/// on a bounded thread pool; each worker owns a fresh [`HeadlessSession`] and a per-file
/// output buffer, and the buffers are written in file order once the pool joins. Within a
/// file everything stays serial, so `--fail-fast` only short-circuits the serial path: with
/// `--jobs > 1` every file a worker has started runs to completion.
pub(super) fn run_analyze(
    session: &mut HeadlessSession,
    request: &Request,
    out: &mut impl Write,
) -> i32 {
    let tools = tools_for(request);
    let windows = resolve_windows(request, &tools);
    if can_parallelize(request) {
        run_analyze_parallel(request, &windows, out)
    } else {
        run_analyze_serial(session, request, &windows, out)
    }
}

/// Whether the file loop may run on several threads: not `--jobs 1`, more than one file,
/// and no `--out` / CSV export (those write one shared destination per result).
fn can_parallelize(request: &Request) -> bool {
    request.jobs != 1
        && request.files.len() > 1
        && request.out.is_none()
        && request.format != ExportFormat::Csv
}

/// The worker count `--jobs 0` means: the machine's parallelism (1 when unknown).
fn resolved_jobs(request: &Request) -> usize {
    if request.jobs == 0 {
        std::thread::available_parallelism()
            .map(|n| n.get())
            .unwrap_or(1)
    } else {
        request.jobs
    }
}

/// The serial path: one shared session, stopping at the first failure under `--fail-fast`.
fn run_analyze_serial(
    session: &mut HeadlessSession,
    request: &Request,
    windows: &[Window],
    out: &mut impl Write,
) -> i32 {
    let mut failed = false;
    for file in &request.files {
        match analyze_one_file(session, request, windows, file, out) {
            Ok(file_failed) => {
                failed |= file_failed;
                if file_failed && request.fail_fast {
                    return 1;
                }
            }
            Err(message) => {
                // A rejected setup override is a usage error, not a per-file failure.
                eprintln!("hey-listen: {message}");
                return 2;
            }
        }
    }
    if failed {
        1
    } else {
        0
    }
}

/// The parallel path: a bounded pool of `std::thread::scope` workers over a shared index,
/// each with its own session and per-file buffer; output is written in file order.
fn run_analyze_parallel(request: &Request, windows: &[Window], out: &mut impl Write) -> i32 {
    use std::sync::atomic::{AtomicUsize, Ordering};

    let files = &request.files;
    let workers = resolved_jobs(request).min(files.len()).max(1);
    let next = AtomicUsize::new(0);
    // `(file index, its output buffer, whether it failed)` — one entry per file.
    let mut done: Vec<(usize, Vec<u8>, bool)> = Vec::with_capacity(files.len());
    let mut panicked = false;
    std::thread::scope(|scope| {
        let handles: Vec<_> = (0..workers)
            .map(|_| {
                let next = &next;
                scope.spawn(move || {
                    let mut session = HeadlessSession::default();
                    let mut local = Vec::new();
                    loop {
                        let index = next.fetch_add(1, Ordering::Relaxed);
                        if index >= files.len() {
                            break;
                        }
                        let mut buffer = Vec::new();
                        let failed = match analyze_one_file(
                            &mut session,
                            request,
                            windows,
                            &files[index],
                            &mut buffer,
                        ) {
                            Ok(failed) => failed,
                            Err(message) => {
                                eprintln!("hey-listen: {message}");
                                true
                            }
                        };
                        local.push((index, buffer, failed));
                    }
                    local
                })
            })
            .collect();
        for handle in handles {
            match handle.join() {
                Ok(local) => done.extend(local),
                Err(_) => panicked = true,
            }
        }
    });
    done.sort_by_key(|(index, ..)| *index);
    let mut failed = panicked;
    for (_, buffer, file_failed) in &done {
        let _ = out.write_all(buffer);
        failed |= *file_failed;
    }
    if failed {
        1
    } else {
        0
    }
}

/// Open one file (or `.heyl` project) and run every window's tools into `out`.
///
/// Returns whether any tool failed; `Err` is a rejected setup override, which the caller
/// reports as a usage error.
fn analyze_one_file(
    session: &mut HeadlessSession,
    request: &Request,
    windows: &[Window],
    file: &str,
    out: &mut impl Write,
) -> Result<bool, String> {
    let project = is_project_file(file);
    let open = if project {
        session.dispatch("open_project", json!({ "path": file }))
    } else {
        session.dispatch("open_audio_file", json!({ "path": file }))
    };
    if let Err(message) = open {
        emit(
            out,
            &json!({ "file": file, "error": message }),
            request.pretty,
        );
        return Ok(true);
    }
    // `open_project` loads the `.heyl`'s saved setup; re-apply the CLI overrides
    // (`--filter` / `-p` / `-o`) so they win over the saved values.
    if project {
        super::apply_setup_overrides(session, request)?;
    }
    let mut failed = false;
    for (start, end, window_tools) in windows {
        if run_tools(session, request, window_tools, file, *start, *end, out).is_err() {
            failed = true;
            if request.fail_fast {
                return Ok(true);
            }
        }
    }
    Ok(failed)
}

/// The windows to run: the explicit `--start`/`--end` single window, or each
/// `--windows` line (falling back to the request's tool list when a line names none).
/// An absent bound keeps the session's current window bound.
fn resolve_windows(request: &Request, tools: &[AnalyzerId]) -> Vec<Window> {
    if request.windows.is_empty() {
        return vec![(request.start, request.end, tools.to_vec())];
    }
    request
        .windows
        .iter()
        .map(|window| {
            (
                Some(window.start),
                Some(window.end),
                if window.tools.is_empty() {
                    tools.to_vec()
                } else {
                    window.tools.clone()
                },
            )
        })
        .collect()
}

/// The tool ids to run: the catalog when `--all`, else the requested `-t` ids.
pub(super) fn tools_for(request: &Request) -> Vec<AnalyzerId> {
    if request.all {
        analyzers::ANALYZERS
            .iter()
            .map(|analyzer| analyzer.id)
            .collect()
    } else {
        request.tools.clone()
    }
}

/// Run every tool over the session's current source and window, emitting one line per
/// tool.
///
/// Returns `Ok(())` when all tools succeeded, `Err(())` when at least one failed
/// (short-circuiting on the first failure when `--fail-fast` is set).
pub(super) fn run_tools(
    session: &mut HeadlessSession,
    request: &Request,
    tools: &[AnalyzerId],
    label: &str,
    start: Option<f64>,
    end: Option<f64>,
    out: &mut impl Write,
) -> Result<(), ()> {
    let mut failed = false;
    for &tool in tools {
        if request.out.is_some() || request.format == ExportFormat::Csv {
            if super::export::run_export(session, request, tool, label, start, end, out).is_err() {
                failed = true;
                if request.fail_fast {
                    return Err(());
                }
            }
            continue;
        }
        let mut args = json!({ "tool": tool });
        if let Some(start) = start {
            args["start"] = json!(start);
        }
        if let Some(end) = end {
            args["end"] = json!(end);
        }
        if request.full {
            args["includeData"] = json!(true);
        }
        if request.summary {
            args["summaryOnly"] = json!(true);
        }

        match session.dispatch("run_analysis", args) {
            Ok(mut result) => {
                if let Some(object) = result.as_object_mut() {
                    object.insert("file".to_string(), json!(label));
                }
                emit(out, &result, request.pretty);
            }
            Err(message) => {
                emit(
                    out,
                    &json!({ "file": label, "tool": tool, "error": message }),
                    request.pretty,
                );
                failed = true;
                if request.fail_fast {
                    return Err(());
                }
            }
        }
    }
    if failed {
        Err(())
    } else {
        Ok(())
    }
}

/// Whether `path` names a `.heyl` project file (case-insensitive) rather than an audio file.
fn is_project_file(path: &str) -> bool {
    Path::new(path)
        .extension()
        .is_some_and(|ext| ext.eq_ignore_ascii_case("heyl"))
}

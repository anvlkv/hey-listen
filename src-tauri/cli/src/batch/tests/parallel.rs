//! `analyze --jobs`: the per-file thread pool preserves output order and, because each
//! worker only changes *which* file it opens (never how one is analyzed), produces
//! byte-identical output to the serial path.

use super::*;

/// `(serial bytes, parallel bytes)` for the same file list and tools.
fn serial_and_parallel(files: Vec<String>, jobs: usize) -> (Vec<u8>, Vec<u8>) {
    let mut serial = analyze_request(files, vec!["levels".into(), "spectrum".into()]);
    serial.jobs = 1;
    let mut parallel = serial.clone();
    parallel.jobs = jobs;

    let (mut serial_out, mut parallel_out) = (Vec::new(), Vec::new());
    assert_eq!(run(&serial, &mut serial_out), 0);
    assert_eq!(run(&parallel, &mut parallel_out), 0);
    (serial_out, parallel_out)
}

#[test]
fn run_parallel_files_are_byte_identical_to_serial() {
    let dir = std::env::temp_dir();
    let pid = std::process::id();
    let files: Vec<std::path::PathBuf> = [4_000usize, 6_000, 2_000]
        .iter()
        .enumerate()
        .map(|(index, samples)| {
            let path = dir.join(format!("hey_listen_cli_jobs_{pid}_{index}.wav"));
            write_sine_wav(&path, 8_000, *samples);
            path
        })
        .collect();
    let paths: Vec<String> = files
        .iter()
        .map(|path| path.to_string_lossy().into_owned())
        .collect();

    let (serial_out, parallel_out) = serial_and_parallel(paths.clone(), 2);
    assert_eq!(
        serial_out, parallel_out,
        "two workers must produce the serial bytes"
    );

    // One `levels` + one `spectrum` line per file, in input order.
    let labels: Vec<String> = lines(&parallel_out)
        .iter()
        .map(|line| line["file"].as_str().unwrap_or_default().to_string())
        .collect();
    let mut expected = Vec::new();
    for path in &paths {
        expected.push(path.clone());
        expected.push(path.clone());
    }
    assert_eq!(labels, expected);

    for path in &files {
        let _ = std::fs::remove_file(path);
    }
}

#[test]
fn run_auto_jobs_handles_a_single_file() {
    let path = std::env::temp_dir().join(format!(
        "hey_listen_cli_jobs_one_{}.wav",
        std::process::id()
    ));
    write_sine_wav(&path, 8_000, 4_000);
    let mut request = analyze_request(
        vec![path.to_string_lossy().into_owned()],
        vec!["levels".into()],
    );
    request.jobs = 0;

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    assert_eq!(lines(&out).len(), 1);
    let _ = std::fs::remove_file(&path);
}

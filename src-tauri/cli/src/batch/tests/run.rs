//! Running a resolved request through the headless session (no Tauri app, no display).

use super::*;
use hey_listen_lib::export::ExportFormat;
use hey_listen_lib::mcp::dispatch::HeadlessSession;
use serde_json::Value;

use super::super::analyzers::run_analyzers;

#[test]
fn run_applies_a_filter_before_analysis() {
    let path = std::env::temp_dir().join("hey_listen_cli_filter.wav");
    write_sine_wav(&path, 8_000, 8_000);
    let mut request = analyze_request(
        vec![path.to_string_lossy().into_owned()],
        vec!["levels".into()],
    );
    request.filter = Some(gain_filter(0.5));

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    let values = lines(&out);
    // The 0.5-amplitude sine is halved by the 0.5 gain filter.
    let peak = values[0]["result"]["peak"].as_f64().unwrap();
    assert!((0.20..0.30).contains(&peak), "filtered peak: {peak}");
    let _ = std::fs::remove_file(&path);
}

#[test]
fn run_finds_the_spectrum_peak() {
    let path = std::env::temp_dir().join("hey_listen_cli_peak.wav");
    write_sine_wav(&path, 8_000, 8_000);
    let file = path.to_string_lossy().into_owned();
    let request = analyze_request(vec![file.clone()], vec!["spectrum".into()]);

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);

    let values = lines(&out);
    assert_eq!(values.len(), 1);
    assert_eq!(values[0]["file"], file);
    // The `tool` tag lives in the result, not duplicated on the envelope.
    assert_eq!(values[0]["result"]["tool"], "spectrum");
    let peak = values[0]["result"]["peakHz"].as_f64().unwrap();
    assert!(
        (380.0..500.0).contains(&peak),
        "peak Hz out of range: {peak}"
    );
    let _ = std::fs::remove_file(&path);
}

#[test]
fn run_frame_rms_applies_its_option_patch() {
    let path = std::env::temp_dir().join("hey_listen_cli_frame_rms.wav");
    write_sine_wav(&path, 8_000, 8_000);
    let mut request = analyze_request(
        vec![path.to_string_lossy().into_owned()],
        vec!["frameRms".into()],
    );
    // `-o frameRms.frameMs=20 -o frameRms.hopMs=10` at 8 kHz → 160 / 80 samples.
    request.options = frame_rms_patch();

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    let values = lines(&out);
    assert_eq!(values.len(), 1);
    assert_eq!(values[0]["result"]["tool"], "frameRms");
    assert_eq!(values[0]["result"]["frameSize"], 160);
    assert_eq!(values[0]["result"]["hopSize"], 80);
    let _ = std::fs::remove_file(&path);
}

#[test]
fn run_summary_mode_omits_the_result() {
    let path = std::env::temp_dir().join("hey_listen_cli_summary.wav");
    write_sine_wav(&path, 8_000, 8_000);
    let mut request = analyze_request(
        vec![path.to_string_lossy().into_owned()],
        vec!["spectrum".into()],
    );
    request.summary = true;

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    let values = lines(&out);
    assert_eq!(values.len(), 1);
    assert!(values[0].get("result").is_none());
    assert_eq!(values[0]["summary"]["tool"], "spectrum");
    assert!(values[0]["summary"]["text"]
        .as_str()
        .is_some_and(|text| text.contains("peak")));
    assert!(values[0]["summary"]["items"]
        .as_array()
        .is_some_and(|items| !items.is_empty()));
    let _ = std::fs::remove_file(&path);
}

#[test]
fn run_defaults_to_a_compact_structurally_shaped_result() {
    let path = std::env::temp_dir().join("hey_listen_cli_compact.wav");
    write_sine_wav(&path, 8_000, 8_000);
    let request = analyze_request(
        vec![path.to_string_lossy().into_owned()],
        vec!["spectrogram".into()],
    );

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    let values = lines(&out);
    let result = &values[0]["result"];
    // The compact spectrogram keeps its dimensions and peak location.
    assert!(result["frames"].as_u64().is_some_and(|frames| frames > 0));
    assert!(result["bins"].as_u64().is_some_and(|bins| bins > 0));
    assert!(result["peakHz"].as_f64().is_some_and(|hz| hz > 0.0));
    assert!(result["magDb"]["length"].as_u64().is_some_and(|n| n > 0));
    assert!(result["magDb"].get("min").is_some());
    let _ = std::fs::remove_file(&path);
}

#[test]
fn run_exports_csv_to_a_directory() {
    let path = std::env::temp_dir().join("hey_listen_cli_export_csv.wav");
    write_sine_wav(&path, 8_000, 8_000);
    let dir = std::env::temp_dir().join("hey_listen_cli_export_csv_dir");
    let _ = std::fs::remove_dir_all(&dir);

    let mut request = analyze_request(
        vec![path.to_string_lossy().into_owned()],
        vec!["levels".into()],
    );
    request.format = ExportFormat::Csv;
    request.out = Some(OutputTarget::Dir(dir.to_string_lossy().into_owned()));

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    let values = lines(&out);
    assert_eq!(values[0]["format"], "csv");
    let exported = values[0]["path"].as_str().unwrap().to_string();
    assert!(exported.ends_with("hey_listen_cli_export_csv.levels.csv"));
    let text = std::fs::read_to_string(&exported).unwrap();
    assert!(text.starts_with("key,value\n"), "{text}");

    let sidecar = values[0]["sidecarPath"].as_str().unwrap().to_string();
    let meta: Value = serde_json::from_str(&std::fs::read_to_string(&sidecar).unwrap()).unwrap();
    assert_eq!(meta["kind"], "hey-listen.analysis");
    assert_eq!(meta["tool"], "levels");
    assert!(meta.get("result").is_none());

    let _ = std::fs::remove_dir_all(&dir);
    let _ = std::fs::remove_file(&path);
}

#[test]
fn run_exports_a_json_envelope_to_a_file() {
    let path = std::env::temp_dir().join("hey_listen_cli_export_json.wav");
    write_sine_wav(&path, 8_000, 8_000);
    let target = std::env::temp_dir().join("hey_listen_cli_export.json");
    let _ = std::fs::remove_file(&target);

    let mut request = analyze_request(
        vec![path.to_string_lossy().into_owned()],
        vec!["spectrum".into()],
    );
    request.out = Some(OutputTarget::File(target.to_string_lossy().into_owned()));

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    let envelope: Value = serde_json::from_str(&std::fs::read_to_string(&target).unwrap()).unwrap();
    assert_eq!(envelope["kind"], "hey-listen.analysis");
    assert_eq!(envelope["tool"], "spectrum");
    assert_eq!(envelope["result"]["tool"], "spectrum");
    assert!(envelope["source"]["sampleRate"].as_u64().is_some());
    assert!(envelope["window"]["endSecs"].as_f64().is_some());

    let _ = std::fs::remove_file(&target);
    let _ = std::fs::remove_file(&path);
}

#[test]
fn run_prints_one_line_per_file() {
    let a = std::env::temp_dir().join("hey_listen_cli_a.wav");
    let b = std::env::temp_dir().join("hey_listen_cli_b.wav");
    write_sine_wav(&a, 8_000, 4_000);
    write_sine_wav(&b, 8_000, 4_000);
    let request = analyze_request(
        vec![
            a.to_string_lossy().into_owned(),
            b.to_string_lossy().into_owned(),
        ],
        vec!["levels".into()],
    );

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    assert_eq!(lines(&out).len(), 2);
    let _ = std::fs::remove_file(&a);
    let _ = std::fs::remove_file(&b);
}

#[test]
fn run_reports_a_missing_file() {
    let request = analyze_request(vec!["/no/such/file.wav".into()], vec!["levels".into()]);
    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 1);
    let values = lines(&out);
    assert_eq!(values[0]["file"], "/no/such/file.wav");
    assert!(values[0]["error"].is_string());
    assert!(values[0].get("tool").is_none());
}

#[test]
fn run_lists_the_catalog_as_json_or_a_table() {
    let mut session = HeadlessSession::default();

    let mut json_out = Vec::new();
    assert_eq!(run_analyzers(&mut session, None, true, &mut json_out), 0);
    let catalog: Vec<Value> = serde_json::from_slice(&json_out).unwrap();
    assert!(catalog.iter().any(|item| item["id"] == "spectrum"));

    let mut table_out = Vec::new();
    assert_eq!(run_analyzers(&mut session, None, false, &mut table_out), 0);
    let table = String::from_utf8(table_out).unwrap();
    assert!(table.contains("spectrum\tspectral\tSpectrum"));
}

#[test]
fn run_explains_one_analyzer() {
    let mut session = HeadlessSession::default();

    let mut json_out = Vec::new();
    assert_eq!(
        run_analyzers(&mut session, Some("frameRms"), true, &mut json_out),
        0
    );
    let detail = lines(&json_out).remove(0);
    assert_eq!(detail["id"], "frameRms");
    assert!(detail["about"]
        .as_str()
        .is_some_and(|about| !about.is_empty()));
    assert_eq!(detail["options"][0]["key"], "frameMs");
    assert_eq!(detail["options"][0]["unit"], "ms");
    assert!(detail["summaryKeys"]
        .as_array()
        .is_some_and(|keys| keys.iter().any(|key| key == "maxDb")));

    let mut text_out = Vec::new();
    assert_eq!(
        run_analyzers(&mut session, Some("frameRms"), false, &mut text_out),
        0
    );
    let text = String::from_utf8(text_out).unwrap();
    assert!(text.contains("frameRms — Amplitude envelope (time)"));
    assert!(text.contains("frameMs"));
    assert!(text.contains("default 10 ms"));
    assert!(text.contains("Summary keys: minDb, maxDb"));

    // An unknown id is an error (exit 1), not a panic.
    let mut out = Vec::new();
    assert_eq!(
        run_analyzers(&mut session, Some("nope"), false, &mut out),
        1
    );
}

#[test]
fn run_sweeps_a_windows_file_in_one_process() {
    let path = std::env::temp_dir().join("hey_listen_cli_windows_run.wav");
    write_sine_wav(&path, 8_000, 8_000);
    let mut request = analyze_request(
        vec![path.to_string_lossy().into_owned()],
        vec!["levels".into()],
    );
    request.windows = vec![
        WindowSpec {
            start: 0.0,
            end: 0.25,
            tools: Vec::new(),
        },
        WindowSpec {
            start: 0.5,
            end: 0.75,
            tools: Vec::new(),
        },
    ];

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    let values = lines(&out);
    assert_eq!(values.len(), 2);
    for (index, value) in values.iter().enumerate() {
        assert_eq!(value["result"]["tool"], "levels");
        let expected = if index == 0 { 0.0 } else { 0.5 };
        assert_eq!(value["window"]["start"].as_f64(), Some(expected));
    }
    let _ = std::fs::remove_file(&path);
}

#[test]
fn run_renders_a_synth() {
    let path = write_synth_graph("hey_listen_cli_synth_run.json");
    let request = synth_request(&path, 0.5, vec!["levels".into()]);

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    let values = lines(&out);
    // The rendered-source summary comes first, then one envelope per tool.
    assert_eq!(values.len(), 2);
    assert_eq!(values[0]["file"], path);
    assert_eq!(values[0]["source"]["sampleRate"], 48_000);
    assert_eq!(values[1]["file"], path);
    assert_eq!(values[1]["result"]["tool"], "levels");
    let _ = std::fs::remove_file(&path);
}

#[test]
fn run_reports_a_synth_source_when_no_tool_is_given() {
    let path = write_synth_graph("hey_listen_cli_synth_summary.json");
    let request = synth_request(&path, 0.25, Vec::new());

    let value = run_single(&request);
    assert_eq!(value["file"], path);
    assert_eq!(value["source"]["sampleRate"], 48_000);
    let _ = std::fs::remove_file(&path);
}

#[test]
fn run_analyzes_a_saved_project_file_with_option_overrides() {
    let path = super::compare::write_project_file(
        &format!("hey_listen_cli_analyze_project_{}.heyl", std::process::id()),
        1.0,
        (0.0, 0.5),
    );
    let mut request = analyze_request(vec![path.clone()], vec!["frameRms".into()]);
    // The patch must win over the project's saved (empty) options.
    request.options = frame_rms_patch();

    let mut out = Vec::new();
    assert_eq!(run(&request, &mut out), 0);
    let values = lines(&out);
    assert_eq!(values.len(), 1);
    assert_eq!(values[0]["file"], path);
    assert_eq!(values[0]["result"]["tool"], "frameRms");
    // The project's saved window is used when `--start`/`--end` are absent.
    assert_eq!(values[0]["window"]["start"].as_f64(), Some(0.0));
    assert_eq!(values[0]["window"]["end"].as_f64(), Some(0.5));
    assert_eq!(values[0]["result"]["frameSize"], 160);
    assert_eq!(values[0]["result"]["hopSize"], 80);
    let _ = std::fs::remove_file(&path);
}

/// The `-o frameRms.frameMs=20 -o frameRms.hopMs=10` patch shared by the frame-RMS tests
/// (20 ms / 10 ms at 8 kHz → 160 / 80 samples).
fn frame_rms_patch() -> Vec<OptionPatch> {
    vec![
        OptionPatch {
            tool: hey_listen_lib::audio::analyzers::AnalyzerId::FrameRms,
            key: "frameMs".into(),
            value: json!(20),
        },
        OptionPatch {
            tool: hey_listen_lib::audio::analyzers::AnalyzerId::FrameRms,
            key: "hopMs".into(),
            value: json!(10),
        },
    ]
}

#[test]
fn run_lists_nodes_and_explains_one() {
    use super::super::nodes::run_nodes;

    let mut session = HeadlessSession::default();
    let mut json_out = Vec::new();
    assert_eq!(run_nodes(&mut session, None, true, &mut json_out), 0);
    let catalog: Value = serde_json::from_slice(&json_out).unwrap();
    assert!(catalog
        .as_array()
        .is_some_and(|nodes| nodes.iter().any(|node| node["kind"] == "lowpass_cv")));

    let mut table = Vec::new();
    assert_eq!(run_nodes(&mut session, None, false, &mut table), 0);
    let text = String::from_utf8(table).unwrap();
    assert!(text.contains("lowpass_cv\tfiltercv"), "{text}");

    let mut detail = Vec::new();
    assert_eq!(
        run_nodes(&mut session, Some("lowpass_cv"), false, &mut detail),
        0
    );
    let text = String::from_utf8(detail).unwrap();
    assert!(text.contains("Inputs:  audio, cut, Q"), "{text}");
    assert!(text.contains("label=\"<audio> audio"), "{text}");
}

//! Override validation (audit P2 #10): a headless call must reject a wrong-typed shared
//! param, an option that does not belong to the tool, and an out-of-range value instead
//! of silently ignoring it or reporting a setting the engine will not honour.

use serde_json::json;

use super::*;

#[test]
fn a_wrong_typed_shared_param_is_an_error() {
    let mut session = HeadlessSession::default();
    let error = session
        .dispatch(
            "set_shared_params",
            json!({ "params": { "fftSize": "4096" } }),
        )
        .unwrap_err();
    assert!(error.contains("fftSize"), "{error}");
    // The rejected patch left the stored params untouched.
    assert_eq!(
        session.dispatch("get_state", json!({})).unwrap()["params"]["fftSize"],
        2048.0
    );
}

#[test]
fn an_out_of_range_shared_param_is_an_error() {
    let mut session = HeadlessSession::default();
    for (key, value) in [
        ("hop", json!(0.0)),
        ("fftSize", json!(8)),
        ("freqMinHz", json!(-5)),
    ] {
        let error = session
            .dispatch("set_shared_params", json!({ "params": { key: value } }))
            .unwrap_err();
        assert!(error.contains(key), "{key}: {error}");
    }
}

#[test]
fn an_option_that_does_not_belong_to_the_tool_is_rejected() {
    let mut session = HeadlessSession::default();
    // `nMels` is an MFCC/spectrogram option, not a frameRms one.
    let error = session
        .dispatch(
            "set_tool_options",
            json!({ "tool": "frameRms", "options": { "nMels": 20 } }),
        )
        .unwrap_err();
    assert!(
        error.contains("nMels") && error.contains("frameRms"),
        "{error}"
    );
}

#[test]
fn an_out_of_range_option_is_rejected() {
    let mut session = HeadlessSession::default();
    // frameRms declares frameMs in 0.1..1000 ms.
    let error = session
        .dispatch(
            "set_tool_options",
            json!({ "tool": "frameRms", "options": { "frameMs": 0 } }),
        )
        .unwrap_err();
    assert!(
        error.contains("frameMs") && error.contains("0.1"),
        "{error}"
    );
}

#[test]
fn run_analysis_rejects_a_bad_option_override() {
    let mut session = HeadlessSession::default();
    session
        .dispatch(
            "render_synth",
            json!({ "graph": { "nodes": [], "edges": [] }, "seconds": 0.1 }),
        )
        .ok();
    let error = session
        .dispatch(
            "run_analysis",
            json!({ "tool": "frameRms", "options": { "minF0Hz": 50 } }),
        )
        .unwrap_err();
    assert!(error.contains("minF0Hz"), "{error}");
}

#[test]
fn a_valid_override_still_applies() {
    let mut session = HeadlessSession::default();
    let value = session
        .dispatch(
            "set_tool_options",
            json!({ "tool": "frameRms", "options": { "frameMs": 20, "hopMs": 10 } }),
        )
        .expect("valid overrides");
    assert_eq!(value["options"]["frameMs"], 20.0);
    assert_eq!(value["options"]["hopMs"], 10.0);
}

#[test]
fn preview_records_only_shapes_a_compact_result() {
    use super::super::args;

    // A preview length bounds the compact object lists only, so asking where there is no
    // compact result is rejected rather than silently dropped.
    for value in [
        json!({ "includeData": true, "previewRecords": 3 }),
        json!({ "summaryOnly": true, "previewRecords": 3 }),
    ] {
        let error = args::output_mode(&value).unwrap_err();
        assert!(
            error.contains("`previewRecords` requires the compact result"),
            "{error}"
        );
    }

    // An out-of-range or non-integer count is an error, not a silent default.
    for value in [json!(0), json!(51), json!(2.5), json!("5")] {
        let error = args::output_mode(&json!({ "previewRecords": value })).unwrap_err();
        assert!(error.contains("between 1 and 50"), "{value}: {error}");
    }

    // Both bounds are inclusive, and an absent field keeps the default.
    for count in [1usize, 50] {
        let mode = args::output_mode(&json!({ "previewRecords": count })).unwrap();
        assert_eq!(mode.preview_records, count);
    }
    assert_eq!(
        args::output_mode(&json!({})).unwrap().preview_records,
        crate::audio::analysis::DEFAULT_PREVIEW_RECORDS
    );
}

#[test]
fn run_analysis_rejects_a_mis_scoped_max_points() {
    let mut session = HeadlessSession::default();
    session
        .dispatch(
            "render_synth",
            json!({ "graph": sine_graph_value(), "seconds": 0.5 }),
        )
        .unwrap();

    // A point cap shapes returned arrays only: with no arrays asked for, rejecting it is
    // better than silently dropping it.
    for args in [
        json!({ "tool": "spectrum", "maxPoints": 8 }),
        json!({ "tool": "spectrum", "summaryOnly": true, "maxPoints": 8 }),
    ] {
        let error = session.dispatch("run_analysis", args).unwrap_err();
        assert!(error.contains("requires `includeData: true`"), "{error}");
    }

    // A cap that is not a positive integer is an error, not a silent `None`.
    for value in [json!(0), json!(1.5), json!("8")] {
        let error = session
            .dispatch(
                "run_analysis",
                json!({ "tool": "spectrum", "includeData": true, "maxPoints": value }),
            )
            .unwrap_err();
        assert!(error.contains("positive integer"), "{error}");
    }

    // The well-scoped form still decimates.
    assert_spectrum_max_points_decimates(&mut session);
}

#[test]
fn max_points_mode_is_validated_and_defaults_to_poi() {
    let mut session = HeadlessSession::default();
    session
        .dispatch(
            "render_synth",
            json!({ "graph": sine_graph_value(), "seconds": 0.5 }),
        )
        .unwrap();

    // The mode only applies when a cap is actually thinning.
    let error = session
        .dispatch(
            "run_analysis",
            json!({ "tool": "spectrum", "includeData": true, "maxPointsMode": "uniform" }),
        )
        .unwrap_err();
    assert!(error.contains("requires `maxPoints`"), "{error}");

    // Unknown modes name the allowed values.
    let error = session
        .dispatch(
            "run_analysis",
            json!({
                "tool": "spectrum",
                "includeData": true,
                "maxPoints": 8,
                "maxPointsMode": "even"
            }),
        )
        .unwrap_err();
    assert!(error.contains("unknown `maxPointsMode`"), "{error}");
    assert!(
        error.contains("poi") && error.contains("uniform"),
        "{error}"
    );

    // Both declared modes are accepted.
    for mode in ["poi", "uniform"] {
        let value = session
            .dispatch(
                "run_analysis",
                json!({
                    "tool": "spectrum",
                    "includeData": true,
                    "maxPoints": 8,
                    "maxPointsMode": mode
                }),
            )
            .unwrap();
        assert_eq!(value["result"]["magDb"].as_array().unwrap().len(), 8);
    }
}

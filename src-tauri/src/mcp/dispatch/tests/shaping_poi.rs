//! POI vs uniform decimation tests (split from `shaping.rs` for the source-size budget).

use serde_json::json;

use crate::audio::analysis::fixtures::spectrum;
use crate::audio::analysis::{
    shape_result_with, shape_result_with_selection, AnalysisResult, Axis, PointSelection, Shape,
    DEFAULT_PREVIEW_RECORDS,
};

use super::shaping::{matrix_4x2, shape};

#[test]
fn uniform_selection_keeps_the_legacy_stride() {
    let value = shape_result_with_selection(
        &AnalysisResult::Mfcc(matrix_4x2()),
        Shape::Full,
        Some(2),
        Axis::Array,
        PointSelection::Uniform,
        DEFAULT_PREVIEW_RECORDS,
    )
    .expect("full returns a result");
    assert_eq!(value["frames"], 2);
    assert_eq!(value["sourceFrames"], 4);
    assert_eq!(value["values"], json!([1.0, 2.0, 5.0, 6.0]));
    let times = value["times"].as_array().unwrap();
    assert_eq!(times[0], 0.0);
    assert!((times[1].as_f64().unwrap() - 0.2).abs() < 1e-6);
}

#[test]
fn poi_keeps_a_narrow_spectral_peak_and_uniform_stays_evenly_spaced() {
    let mut result = spectrum();
    result.freqs = (0..16).map(|i| 100.0 * (i + 1) as f32).collect();
    result.mag_db = vec![-60.0; 16];
    result.mag_db[5] = -3.0;
    result.min_db = result.mag_db.clone();
    result.max_db = result.mag_db.clone();

    let poi = shape_result_with(
        &AnalysisResult::Spectrum(result.clone()),
        Shape::Full,
        Some(6),
        Axis::Array,
    )
    .expect("full returns a result");
    let values: Vec<f64> = poi["magDb"]
        .as_array()
        .unwrap()
        .iter()
        .map(|value| value.as_f64().unwrap())
        .collect();
    assert!(values.contains(&-3.0), "POI must keep the peak: {values:?}");
    let freqs: Vec<f64> = poi["freqs"]
        .as_array()
        .unwrap()
        .iter()
        .map(|value| value.as_f64().unwrap())
        .collect();
    assert!(
        freqs.contains(&600.0),
        "the peak keeps its frequency: {freqs:?}"
    );

    let uniform = shape_result_with_selection(
        &AnalysisResult::Spectrum(result),
        Shape::Full,
        Some(6),
        Axis::Array,
        PointSelection::Uniform,
        DEFAULT_PREVIEW_RECORDS,
    )
    .expect("full returns a result");
    let uniform_values: Vec<f64> = uniform["magDb"]
        .as_array()
        .unwrap()
        .iter()
        .map(|value| value.as_f64().unwrap())
        .collect();
    assert_eq!(uniform_values.len(), 6);
    assert!(
        !uniform_values.contains(&-3.0),
        "uniform stride skips the narrow peak: {uniform_values:?}"
    );
}

#[test]
fn poi_keeps_the_richest_and_dullest_frames_in_a_matrix() {
    // Five frames × two bins: frame 1 is richest/loudest, frame 3 is dullest/quietest.
    let mut native = matrix_4x2();
    native.frames = 5;
    native.times = vec![0.0, 0.1, 0.2, 0.3, 0.4];
    native.values = vec![0.0, 0.0, 10.0, 12.0, 0.0, 0.0, -10.0, -10.0, 0.0, 0.0];
    let value =
        shape(&AnalysisResult::Mfcc(native), Shape::Full, Some(4)).expect("full returns a result");
    // Frames 1 and 3 join the endpoints; the uniform frames are dropped.
    assert_eq!(value["frames"], 4);
    assert_eq!(value["sourceFrames"], 5);
    assert_eq!(
        value["values"],
        json!([0.0, 0.0, 10.0, 12.0, -10.0, -10.0, 0.0, 0.0])
    );
    let times: Vec<f64> = value["times"]
        .as_array()
        .unwrap()
        .iter()
        .map(|time| time.as_f64().unwrap())
        .collect();
    assert_eq!(times.len(), 4);
    for (kept, expected) in times.iter().zip([0.0, 0.1, 0.3, 0.4]) {
        assert!((kept - expected).abs() < 1e-6, "{times:?}");
    }
}

#[test]
fn a_poi_spectrogram_cut_gains_frame_times() {
    // A spectrogram has no `times` array; POI keeps non-uniform frames, so it must add
    // one (frame / hop / sampleRate) rather than misreport the cut as a uniform hop.
    let spectrogram = crate::audio::analysis::SpectrogramResult {
        sample_rate: 48_000,
        fft_size: 2_048,
        hop_size: 480,
        duration: 0.04,
        window_start: 1.0,
        frames: 4,
        bins: 2,
        freqs: vec![100.0, 200.0],
        mag_db: vec![-30.0, -6.0, -40.0, -50.0, -20.0, -10.0, -60.0, -70.0],
        min_db: -70.0,
        max_db: -6.0,
    };
    let value = shape(
        &AnalysisResult::Spectrogram(spectrogram),
        Shape::Full,
        Some(3),
    )
    .expect("full returns a result");
    assert_eq!(value["frames"], 3);
    assert_eq!(value["sourceFrames"], 4);
    let times: Vec<f64> = value["times"]
        .as_array()
        .unwrap()
        .iter()
        .map(|time| time.as_f64().unwrap())
        .collect();
    assert_eq!(times.len(), 3);
    assert_eq!(times[0], 1.0);
    assert!((times[1] - 1.01).abs() < 1e-6);
    assert!((times[2] - 1.03).abs() < 1e-6);
}

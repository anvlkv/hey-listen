//! Pitch-tracker convention tests (M50.G.D): every `PitchResult` reports frame
//! centres, and the YIN/pYIN voicing matches librosa on the AM-burst edges.

use super::*;

/// Every `PitchResult` track reports frame **centres** (`(i·hop + fft/2)/sr`); the
/// autocorrelation tracker's library output was frame-start times (F-4).
#[test]
fn all_pitch_trackers_report_frame_centre_times() {
    let mono = sine(440.0, 0.5);
    let grid = params(2048);
    let centre = |index: usize, hop: usize| {
        (index * hop) as f32 / RATE as f32 + 2048.0 / (2.0 * RATE as f32)
    };
    let mut times = Vec::new();
    for tool in [
        AnalyzerId::PitchYin,
        AnalyzerId::PitchPyin,
        AnalyzerId::PitchAutocorr,
    ] {
        let result = match run(tool, &mono, RATE, &grid, &ToolOptions::default()).expect("pitch") {
            AnalysisResult::PitchYin(r)
            | AnalysisResult::PitchPyin(r)
            | AnalysisResult::PitchAutocorr(r) => r,
            other => panic!("unexpected result: {other:?}"),
        };
        for (index, &time) in result.times.iter().enumerate() {
            assert!(
                (time - centre(index, result.hop_size)).abs() < 1e-4,
                "{tool:?} frame {index}: time {time} is not the frame centre {}",
                centre(index, result.hop_size)
            );
        }
        times.push(result.times);
    }
    // All three share the timestamp convention.
    assert_eq!(times[0], times[1]);
    assert_eq!(times[0], times[2]);
}

/// The reference's voicing rule: a frame is voiced when its f0 is finite and positive and
/// the frame is not silent — not only when the trough crosses `yinThreshold`. A boundary
/// frame of an AM burst has a valid global-minimum f0 above the threshold yet is voiced.
#[test]
fn yin_voices_the_am_burst_boundary_frames_like_librosa() {
    // The reference `pulse_am_4hz` burst: 1 kHz carrier, 4 Hz full-depth AM, 0.5–1.5 s.
    let rate = RATE;
    let frames = (2.0 * rate as f32) as usize;
    let mono: Vec<f32> = (0..frames)
        .map(|index| {
            let t = index as f32 / rate as f32;
            if (0.5..1.5).contains(&t) {
                0.4 * (1.0 + (std::f32::consts::TAU * 4.0 * t).sin())
                    * (std::f32::consts::TAU * 1_000.0 * t).sin()
            } else {
                0.0
            }
        })
        .collect();
    for tool in [AnalyzerId::PitchYin, AnalyzerId::PitchPyin] {
        let result =
            match run(tool, &mono, rate, &params(2048), &ToolOptions::default()).expect("pitch") {
                AnalysisResult::PitchYin(r) | AnalysisResult::PitchPyin(r) => r,
                other => panic!("unexpected result: {other:?}"),
            };
        assert_eq!(result.frames, 184, "{tool:?} frames");
        assert_eq!(result.voiced_frames, 98, "{tool:?} voicedFrames");
        // The burst boundary frames (43 and 140) are voiced, not dropped.
        assert!(
            result.values[43].is_some(),
            "{tool:?} lost the first boundary frame"
        );
        assert!(
            result.values[140].is_some(),
            "{tool:?} lost the last boundary frame"
        );
    }
}

//! Frame/grid thinning for matrix and spectrogram results (split from `decimate.rs`
//! for the source-size budget).

use serde_json::{json, Map, Value};

use super::{poi, PointSelection};

/// Thin a frame × band matrix by whole frames, so `values` still has `frames * bins`
/// entries. POI chooses the richest and dullest frames plus transitions; uniform keeps
/// the legacy stride. `times` is copied for the kept frames (a spectrogram gains a
/// `times` array under POI, since its kept frames are no longer evenly spaced); uniform
/// scales `hopSize`. `frames` becomes the kept count; `sourceFrames` keeps the original
/// for provenance.
#[allow(clippy::too_many_arguments)]
pub(super) fn thin_frames(
    object: &mut Map<String, Value>,
    max: usize,
    selection: PointSelection,
    frames: usize,
    bins: usize,
    key: &str,
    values: &[f64],
    scale_hop: bool,
) {
    if bins == 0 || frames <= max {
        return;
    }
    let (keep, stride) = match selection {
        PointSelection::Uniform => {
            let stride = frames.div_ceil(max);
            let keep: Vec<usize> = (0..frames).step_by(stride).collect();
            (keep, Some(stride))
        }
        PointSelection::Poi => (poi::frame_indices(frames, bins, values, max), None),
    };
    if let Some(Value::Array(items)) = object.get(key) {
        if items.len() == frames * bins {
            let mut out = Vec::with_capacity(keep.len() * bins);
            for &frame in &keep {
                let start = frame * bins;
                out.extend_from_slice(&items[start..start + bins]);
            }
            object.insert(key.to_string(), Value::Array(out));
        }
    }
    if let Some(Value::Array(times)) = object.get("times") {
        if times.len() == frames {
            let out: Vec<Value> = keep
                .iter()
                .filter_map(|&frame| times.get(frame).cloned())
                .collect();
            object.insert("times".to_string(), Value::Array(out));
        }
    }
    object.insert("frames".to_string(), json!(keep.len()));
    object.insert("sourceFrames".to_string(), json!(frames));
    if scale_hop {
        match stride {
            Some(stride) => {
                if let Some(hop) = object.get("hopSize").and_then(Value::as_u64) {
                    object.insert("hopSize".to_string(), json!(hop * stride as u64));
                    object.insert("sourceHopSize".to_string(), json!(hop));
                }
            }
            None => {
                // Non-uniform kept frames need their own time axis to stay honest.
                let hop = object.get("hopSize").and_then(Value::as_f64);
                let rate = object
                    .get("sampleRate")
                    .and_then(Value::as_f64)
                    .filter(|rate| *rate > 0.0);
                let start = object
                    .get("windowStart")
                    .and_then(Value::as_f64)
                    .unwrap_or(0.0);
                if let (Some(hop), Some(rate)) = (hop, rate) {
                    let times: Vec<Value> = keep
                        .iter()
                        .map(|&frame| json!(start + frame as f64 * hop / rate))
                        .collect();
                    object.insert("times".to_string(), Value::Array(times));
                }
            }
        }
    }
}

/// Thin a nested frame × cell grid (a contribution grid or the band × rate matrix) by
/// the parent track's kept frame indices, so its `times`, axes and `values` stay a
/// valid grid. `stride` is the cells per frame (`bins`, or `bands * rates`).
pub(super) fn thin_grid(
    object: &mut Map<String, Value>,
    key: &str,
    frames: usize,
    stride: usize,
    keep: &[usize],
) {
    let Some(Value::Object(grid)) = object.get_mut(key) else {
        return;
    };
    if stride == 0 || frames <= keep.len() {
        return;
    }
    if let Some(Value::Array(times)) = grid.get("times") {
        if times.len() == frames {
            let out: Vec<Value> = keep.iter().map(|&frame| times[frame].clone()).collect();
            grid.insert("times".to_string(), Value::Array(out));
        }
    }
    if let Some(Value::Array(values)) = grid.get("values") {
        if values.len() == frames * stride {
            let mut out = Vec::with_capacity(keep.len() * stride);
            for &frame in keep {
                let start = frame * stride;
                out.extend_from_slice(&values[start..start + stride]);
            }
            grid.insert("values".to_string(), Value::Array(out));
        }
    }
    grid.insert("frames".to_string(), json!(keep.len()));
    grid.insert("sourceFrames".to_string(), json!(frames));
}

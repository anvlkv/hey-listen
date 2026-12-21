//! Point-of-interest (POI) decimation for `maxPoints` shaping.
//!
//! A uniform stride can miss a narrow peak, a one-frame burst or a quiet pause. POI
//! instead keeps the points that carry information, ranked across every value column:
//!
//! - the global minimum and maximum of each column (loudest/quietest, brightest/dullest);
//! - local peaks and valleys, ranked by prominence normalised to the column's range;
//! - abrupt transitions (the larger end of a steepest step), so plateaus and edges survive;
//! - for matrices/spectrograms, per-frame **richness** (cells far from the matrix mean)
//!   and **level** (frame mean), so the richest and dullest frames both qualify;
//! - the first and last points plus the midpoints of the largest remaining gaps, so the
//!   result still covers the whole axis.
//!
//! Columns are normalised to their own range, so quantities with different units rank
//! fairly. The remaining budget after the ranked points is spent on coverage.

use std::collections::BTreeSet;

/// Score tiers: mandatory extremes always outrank local extrema, which outrank a jump.
const EXTREME: f64 = 2.0;
const TRANSITION: f64 = 0.5;

/// At most `max` indices over a series, or every index when it is already short enough.
///
/// `columns` are the value arrays that define interest (never an axis such as `times`
/// or `freqs`).
pub(crate) fn series_indices(
    length: usize,
    max: usize,
    columns: &[Vec<Option<f64>>],
) -> Vec<usize> {
    let max = max.max(2).min(length);
    if length <= max {
        return (0..length).collect();
    }
    let mut priority = vec![0.0f64; length];
    for column in columns {
        if column.len() == length {
            score_column(column, &mut priority);
        }
    }
    select(length, max, &priority)
}

/// At most `max` frames over a `frames × bins` matrix. Both the richest (far from the
/// matrix mean, or loud) and the dullest (uniform or quiet) frames qualify, along with
/// the sharp transitions between them.
pub(crate) fn frame_indices(frames: usize, bins: usize, values: &[f64], max: usize) -> Vec<usize> {
    let max = max.max(2).min(frames);
    if frames <= max {
        return (0..frames).collect();
    }
    if bins == 0 || values.len() != frames * bins {
        return super::decimate::indices(frames, max);
    }
    let mut sum = 0.0;
    let mut count = 0usize;
    for &value in values {
        if value.is_finite() {
            sum += value;
            count += 1;
        }
    }
    let mean = if count > 0 { sum / count as f64 } else { 0.0 };
    let mut richness = vec![None; frames];
    let mut level = vec![None; frames];
    for frame in 0..frames {
        let start = frame * bins;
        let mut spread = 0.0;
        let mut total = 0.0;
        let mut n = 0usize;
        for &value in &values[start..start + bins] {
            if value.is_finite() {
                spread += (value - mean).abs();
                total += value;
                n += 1;
            }
        }
        if n > 0 {
            richness[frame] = Some(spread);
            level[frame] = Some(total / n as f64);
        }
    }
    series_indices(frames, max, &[richness, level])
}

/// Write one column's extremes, extrema and transitions into `priority`.
fn score_column(column: &[Option<f64>], priority: &mut [f64]) {
    let present: Vec<(usize, f64)> = column
        .iter()
        .enumerate()
        .filter_map(|(index, value)| match value {
            Some(v) if v.is_finite() => Some((index, *v)),
            _ => None,
        })
        .collect();
    if present.len() < 2 {
        return;
    }
    // One index per global extreme (the first occurrence), so a long plateau of equal
    // values cannot flood the budget with ties.
    let (mut min, mut max) = (f64::INFINITY, f64::NEG_INFINITY);
    let (mut min_index, mut max_index) = (present[0].0, present[0].0);
    for &(index, value) in &present {
        if value < min {
            min = value;
            min_index = index;
        }
        if value > max {
            max = value;
            max_index = index;
        }
    }
    let span = max - min;
    if !span.is_finite() || span <= 0.0 {
        return;
    }
    priority[min_index] = priority[min_index].max(EXTREME);
    priority[max_index] = priority[max_index].max(EXTREME);
    // Local extrema across consecutive present samples (gaps are skipped).
    for window in present.windows(3) {
        let ((_, left), (index, value), (_, right)) = (window[0], window[1], window[2]);
        let prominence = if value > left && value > right {
            value - left.max(right)
        } else if value < left && value < right {
            left.min(right) - value
        } else {
            continue;
        };
        if prominence > 0.0 {
            let score = prominence / span;
            priority[index] = priority[index].max(score);
        }
    }
    // Abrupt transitions: the later sample of each adjacent pair, scaled below extrema so
    // a step into a plateau still qualifies without drowning the peaks.
    for pair in present.windows(2) {
        let ((_, previous), (index, value)) = (pair[0], pair[1]);
        let score = TRANSITION * ((value - previous).abs() / span);
        if score > 0.0 {
            priority[index] = priority[index].max(score);
        }
    }
}

/// Pick `max` indices: endpoints, the highest-priority points, then the midpoints of the
/// largest gaps until the budget is spent.
fn select(length: usize, max: usize, priority: &[f64]) -> Vec<usize> {
    let mut kept = BTreeSet::new();
    kept.insert(0);
    kept.insert(length - 1);
    let mut candidates: Vec<(usize, f64)> = priority
        .iter()
        .enumerate()
        .filter(|(index, score)| *index > 0 && *index + 1 < length && **score > 0.0)
        .map(|(index, &score)| (index, score))
        .collect();
    candidates.sort_by(|a, b| {
        b.1.partial_cmp(&a.1)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then(a.0.cmp(&b.0))
    });
    for (index, _) in candidates {
        if kept.len() >= max {
            break;
        }
        kept.insert(index);
    }
    while kept.len() < max {
        let sorted: Vec<usize> = kept.iter().copied().collect();
        let mut best: Option<(usize, usize, usize)> = None;
        for pair in sorted.windows(2) {
            let gap = pair[1] - pair[0];
            if gap > 1 && best.is_none_or(|(best_gap, _, _)| gap > best_gap) {
                best = Some((gap, pair[0], pair[1]));
            }
        }
        let Some((_, start, end)) = best else {
            break;
        };
        kept.insert((start + end) / 2);
    }
    kept.into_iter().collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn column(values: Vec<f64>) -> Vec<Option<f64>> {
        values.into_iter().map(Some).collect()
    }

    #[test]
    fn a_two_point_budget_keeps_the_endpoints() {
        assert_eq!(series_indices(5, 2, &[]), vec![0, 4]);
    }

    #[test]
    fn peaks_and_valleys_outrank_a_flat_stretch() {
        // A narrow peak at index 8 and a narrow valley at index 3 both survive.
        let mut values = vec![0.0; 16];
        values[8] = 1.0;
        values[3] = -1.0;
        let keep = series_indices(16, 8, &[column(values)]);
        assert!(keep.contains(&8), "the peak must be kept: {keep:?}");
        assert!(keep.contains(&3), "the valley must be kept: {keep:?}");
        assert_eq!(keep.first(), Some(&0));
        assert_eq!(keep.last(), Some(&15));
    }

    #[test]
    fn a_step_into_a_plateau_keeps_the_transition() {
        // 0 for 8 samples, then 1: the global extremes are the endpoints, so only the
        // transition can carry interior interest.
        let values: Vec<f64> = (0..16).map(|i| if i < 8 { 0.0 } else { 1.0 }).collect();
        let keep = series_indices(16, 6, &[column(values)]);
        assert!(keep.contains(&8), "the step must be kept: {keep:?}");
    }

    #[test]
    fn the_richest_and_dullest_frames_are_both_kept() {
        // Five frames × two bins: frame 1 is loudest/richest, frame 3 is quietest/uniform.
        let values = vec![0.0, 0.0, 10.0, 12.0, 0.0, 0.0, -10.0, -10.0, 0.0, 0.0];
        let keep = frame_indices(5, 2, &values, 4);
        assert!(
            keep.contains(&1),
            "the richest frame must be kept: {keep:?}"
        );
        assert!(
            keep.contains(&3),
            "the dullest frame must be kept: {keep:?}"
        );
        assert_eq!(keep.first(), Some(&0));
        assert_eq!(keep.last(), Some(&4));
    }
}

//! Headless audio export (M43): slice the session's source window, optionally apply a
//! filter graph, and encode a lossless file — the same engine the app's `export_audio`
//! command calls (`crate::audio::export`), so a headless file matches one written by the
//! app. The arguments mirror [`crate::commands::audio_export::AudioExportArgs`].

use serde::de::DeserializeOwned;
use serde_json::Value;

use crate::audio::export::{
    self, AudioExportChannels, AudioExportDepth, AudioExportFormat, AudioExportRequest,
};
use crate::audio::graph::GraphSpec;

use super::args::clamp_span;
use super::HeadlessSession;

impl HeadlessSession {
    /// `export_audio { path, start?, end?, format?, depth?, channels?, channel?,
    /// applyFilter?, filter? }`.
    ///
    /// Returns the [`crate::audio::export::ExportedAudio`] summary, plus a `note` when an
    /// integer depth had to clamp samples.
    pub(super) fn export_audio(&mut self, args: &Value) -> Result<Value, String> {
        let path = args
            .get("path")
            .and_then(Value::as_str)
            .ok_or("`path` is required — the bridge never opens a save dialog")?
            .to_string();
        let format: AudioExportFormat = export_enum(args, "format")?;
        let depth: AudioExportDepth = export_enum(args, "depth")?;
        let channels: AudioExportChannels = export_enum(args, "channels")?;
        let channel = optional_channel(args)?;
        let apply_filter = args
            .get("applyFilter")
            .and_then(Value::as_bool)
            .unwrap_or(false);

        // An explicit `filter` wins; otherwise `applyFilter` uses the graph installed on
        // the session (the one `run_analysis` would apply). A call that does not ask for
        // filtering never carries a graph.
        let filter = if apply_filter {
            match filter_spec(args)? {
                Some(spec) => Some(spec),
                None => self.active_filter(),
            }
        } else {
            None
        };

        let duration = self.duration();
        let start = args
            .get("start")
            .and_then(Value::as_f64)
            .unwrap_or(self.window.0);
        let end = args
            .get("end")
            .and_then(Value::as_f64)
            .unwrap_or(self.window.1);
        let (start, end) = clamp_span(start, end, duration);

        let request = AudioExportRequest {
            path,
            start,
            end,
            format,
            depth,
            channels,
            channel,
            apply_filter,
            filter,
        };

        let guard = self
            .state
            .audio
            .source
            .lock()
            .unwrap_or_else(|poison| poison.into_inner());
        let Some(source) = guard.as_ref() else {
            return Err("no audio source is loaded — open a file or render a synth first".into());
        };
        let exported =
            export::export_source(Some(source), &request).map_err(|err| err.to_string())?;

        let mut out = serde_json::to_value(&exported).map_err(|err| err.to_string())?;
        if exported.clipping {
            out["note"] = Value::from(
                "the samples exceeded full scale and were clamped — use depth `f32`, or \
                 attenuate the source or filter gain",
            );
        }
        Ok(out)
    }

    /// The graph installed on the session, if any (what an analyzer would apply).
    fn active_filter(&self) -> Option<GraphSpec> {
        self.state
            .audio
            .filter
            .lock()
            .unwrap_or_else(|poison| poison.into_inner())
            .clone()
    }
}

/// Read a lower-case id enum argument (`format` / `depth` / `channels`), defaulting to
/// the enum's own `Default`. The id is parsed once, here, and the error names every
/// accepted spelling from the enum — never a parallel table.
fn export_enum<T>(args: &Value, key: &str) -> Result<T, String>
where
    T: Default + DeserializeOwned + strum::VariantNames,
{
    let Some(value) = args.get(key).filter(|value| !value.is_null()) else {
        return Ok(T::default());
    };
    let name = value
        .as_str()
        .ok_or_else(|| format!("`{key}` must be a string"))?;
    serde_json::from_value(Value::String(name.to_string())).map_err(|_| {
        format!(
            "unknown {key}: {name} (expected one of {})",
            <T as strum::VariantNames>::VARIANTS.join(", ")
        )
    })
}

/// The 0-based lane for `channels: single`; absent or `null` is `None`.
fn optional_channel(args: &Value) -> Result<Option<usize>, String> {
    match args.get("channel").filter(|value| !value.is_null()) {
        None => Ok(None),
        Some(value) => value
            .as_u64()
            .map(|channel| Some(channel as usize))
            .ok_or_else(|| "`channel` must be a non-negative integer".to_string()),
    }
}

/// The `filter` argument as a [`GraphSpec`]; `None` when absent or `null`.
fn filter_spec(args: &Value) -> Result<Option<GraphSpec>, String> {
    let Some(value) = args.get("filter").filter(|value| !value.is_null()) else {
        return Ok(None);
    };
    serde_json::from_value(value.clone())
        .map(Some)
        .map_err(|err| format!("invalid `filter`: {err}"))
}

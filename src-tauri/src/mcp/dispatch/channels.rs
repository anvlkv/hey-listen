//! `run_analysis { channels: [...] }` — one envelope per output channel.
//!
//! A filter graph can carry several output channels (bands, stems), and the analysis
//! `channel` is a single shared setting: comparing them would otherwise be one call per
//! band. The sweep resolves the shared inputs and slices the region **once**, then runs
//! the same tool per channel in parallel and nests the envelopes (M45.B.3).

use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;

use serde_json::{json, Value};

use crate::audio::analysis::{self, Cancel};

use super::args::{self, analyzer};
use super::envelope::analysis_envelope;
use super::HeadlessSession;

impl HeadlessSession {
    /// Run the request once per channel, under `channels`.
    ///
    /// Each entry is a normal `run_analysis` envelope (its `params.channel` echoed), run
    /// **transiently**: a sweep would otherwise leave the last channel behind as the
    /// session's setting. The channel is the only key that differs between entries, so
    /// the params, options and window are resolved once and the region is sliced once —
    /// the channels then only rebuild their own mono buffer and STFT.
    pub(super) fn run_analysis_channels(
        &mut self,
        args: &Value,
        channels: &[usize],
    ) -> Result<Value, String> {
        let tool = analyzer(args, "tool")?;

        // A sweep is always transient: apply the overrides to this call only and never
        // write the window/params back.
        let params = args::effective_params(&mut self.params, args, true)?;
        let options = args::effective_options(&mut self.options, tool, args, true)?;
        let ((start, end), _) = args::effective_window(self.window, args, self.duration());
        let output = args::output_mode(args)?;

        let (region, source_channels, sample_rate, filter) =
            analysis::slice_window(&self.state, start, end).map_err(|err| err.to_string())?;

        // One worker per channel, bounded by the cores. `region` and `filter` are shared
        // read-only (`Sync`); each channel conditions and analyses its own copy.
        let workers = channels
            .len()
            .min(std::thread::available_parallelism().map_or(1, |n| n.get()))
            .max(1);
        let next = AtomicUsize::new(0);
        // One slot per requested channel, so results keep the requested order regardless
        // of which worker finishes first.
        let slots: Vec<Mutex<Option<Result<Value, String>>>> =
            (0..channels.len()).map(|_| Mutex::new(None)).collect();

        std::thread::scope(|scope| {
            for _ in 0..workers {
                scope.spawn(|| loop {
                    let index = next.fetch_add(1, Ordering::Relaxed);
                    if index >= channels.len() {
                        break;
                    }
                    let channel = channels[index];
                    let mut channel_params = params.clone();
                    channel_params.channel = Some(channel);
                    let outcome = analysis::run_region_with(
                        &region,
                        source_channels,
                        sample_rate,
                        filter.as_ref(),
                        tool,
                        &channel_params,
                        &options,
                        start,
                        &Cancel::never(),
                        &|_, _| {},
                    )
                    .map_err(|err| err.to_string())
                    .map(|result| {
                        let mut envelope = analysis_envelope(
                            tool,
                            start,
                            end,
                            &channel_params,
                            &options,
                            &result,
                            &output,
                        );
                        if let Value::Object(map) = &mut envelope {
                            map.insert("channel".to_string(), json!(channel));
                        }
                        envelope
                    });
                    *slots[index]
                        .lock()
                        .unwrap_or_else(|poison| poison.into_inner()) = Some(outcome);
                });
            }
        });

        // Collect in the requested order. A failure returns that channel's error; because
        // the collection is ordered, the lowest failing channel index wins — matching the
        // serial loop's first `?`.
        let mut entries = Vec::with_capacity(channels.len());
        for slot in slots {
            let outcome = slot
                .into_inner()
                .unwrap_or_else(|poison| poison.into_inner())
                .expect("every requested channel ran");
            entries.push(outcome?);
        }
        Ok(json!({ "tool": tool, "channels": entries }))
    }
}

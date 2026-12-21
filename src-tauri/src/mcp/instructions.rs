//! The MCP `initialize` instructions for the main surface (kept out of `protocol.rs`
//! so the protocol file stays under the source-size ceiling).

pub(crate) const MAIN: &str = "Drive the running Hey Listen project: open a source, run analysis \
                         tools, edit the filter/synth graphs, preview playback, and save/load \
                         projects. Start with `get_state` (source, analysis window, params, open \
                         tabs, project, and the server mode/version). Use `list_projects` with the \
                         optional `target` argument to address a specific project window. Call \
                         `list_analyzers` for the ids and `get_analyzer` before guessing \
                         option keys, ranges, or summary keys. For a quick answer run `run_analysis` with \
                         `summaryOnly: true`; the default result is compact (its previews keep \
                         `previewRecords` records, default 5, at most 50), and `includeData` \
                         returns raw arrays (`maxPoints` requires `includeData: true` and thins \
                         series **and matrix** arrays, keeping first/last points and, by default, the global extremes, \
                         peaks, valleys, transitions and richest/dullest frames \
                         (`maxPointsMode: \"poi\"`; `\"uniform\"` keeps even spacing); it never \
                         thins event or note lists, so it is safe — just useless — for `noteMetrics`/`onsets`; `axis: \"compact\"` \
                         replaces a `times` array with `{ start, hop, length, end }`). Set \
                         `display: false` and `transient: true` for sweeps that must not move the \
                         user's window or persist overrides. To find sound events use \
                         `frameRms` plus `noteMetrics` (gated spans), not `onsets` / \
                         `spectralFlux` (ungated spectral-flux peaks). Gate a series with \
                         `gateDb` (0 = off) to exclude background frames; `noteMetrics` can \
                         group spans into `syllables` with `syllableGapMs`. Trust measured \
                         rates only when `voicedFrames` / `f0Reliable` (pitch) or `fmReliable` \
                         (FM modulation) say so, and remember `harmonicRatio` is max \
                         autocorrelation, not HNR in dB. Tool calls are serialized \
                         per window, but shared params/window still persist unless transient. \
                         Comparisons: call `compare_analysis` with the same `tool` on both \
                         sides — with the app, `with` is another project's label from \
                         `list_projects`; headless, `with` is the reference project's `.heyl` \
                         path (the session's project is A, the file's saved setup is B). \
                         In the app, `open_project_window { path }` opens the reference as a \
                         second window and returns the label to pass as `with`. \
                         `saved: true` reuses the last stored reference. The comparison is \
                         stored in the owner, so `save_project` writes it (the app reopens it \
                         as a compare tab) — no need to fetch the Hey Listen sources or to \
                         shell out to the CLI. `save_project` also restores `openTools` as \
                         analyzer tabs. \
                         For many files use the app binary's batch CLI (`hey-listen analyze \
                         FILE -t ID`, JSONL on stdout); for many windows in one file use one \
                         headless session or `analyze --windows FILE`. When no app is running \
                         this server runs \
                         headless: it also supports `save_project` / `open_project` / \
                         `new_project` (source + setup + annotations + openTools; no Workbench layout) \
                         plus the compute tools, including `compare_analysis` against a project \
                         file.";

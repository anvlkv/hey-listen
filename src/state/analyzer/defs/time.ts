import { series } from "../view";
import type { AnalyzerDef } from "../types";
import { GATE_PARAMS } from "./gate";

/** The `time` section of the registry (waveform, levels, amplitude envelope). */
export const TIME_ANALYZERS: AnalyzerDef[] = [
  {
    id: "waveform",
    title: "Waveform",
    description: "Signal shape with peak and RMS levels",
    about:
      "**What it shows.** The signal's shape over time — its outer envelope — with " +
      "the window's peak and RMS levels in dBFS.\n\n" +
      "**Why use it.** Spot clipping, silence, sudden level jumps, and transients at " +
      "a glance. It charts the *conditioned* signal (channel choice, filter, and any " +
      "resample applied), so it matches what playback and the other tools hear. " +
      "Full-scale buckets are marked at the plot edges, and the readout counts them.\n\n" +
      "**Linked spectrogram.** Turn this on to stack the spectrogram under the waveform: " +
      "level, transients and spectral content then share one time axis, so a change you " +
      "see in the envelope can be traced to the band that caused it.",
    keywords: ["waveform", "time", "envelope", "amplitude", "peak", "rms", "oscilloscope"],
    section: "time",
    view: { kind: "waveform" },
    params: [
      {
        key: "dbScale",
        label: "dB scale",
        kind: "toggle",
        value: 0,
        target: "view",
        title: "Plot the envelope in dBFS (0 dBFS at the top) instead of linear amplitude.",
      },
      {
        key: "linkedPair",
        label: "Linked spectrogram",
        kind: "toggle",
        value: 0,
        target: "view",
        title:
          "Stack the spectrogram under the waveform, sharing one time axis — the linked primary diagnostic.",
      },
    ],
  },
  {
    id: "levels",
    title: "Level meters",
    description: "Peak and RMS levels for the window",
    about:
      "**What it shows.** Peak and RMS levels of the conditioned signal, both as " +
      "linear amplitude and in dBFS.\n\n" +
      "**Why use it.** A quick check that audio is present, not clipping, and in a " +
      "sensible range. It is the waveform tool without the drawing, so it stays " +
      "fast on long windows.",
    keywords: ["level", "meter", "peak", "rms", "dbfs", "loudness", "amplitude"],
    section: "time",
    view: { kind: "readouts" },
  },
  {
    id: "frameRms",
    title: "Amplitude envelope",
    description: "Frame RMS level over time (dBFS)",
    about:
      "**What it shows.** The signal's amplitude envelope: the RMS level of short " +
      "consecutive frames, in dBFS.\n\n" +
      "**Why use it.** Follow loudness through a call or a phrase without EBU R128's " +
      "400 ms smoothing — useful for short notes, breaths, and level changes. Unlike " +
      "*Loudness (momentary)* it is a plain amplitude measure (no K-weighting), so it " +
      "agrees with the waveform's RMS. Set **Gate** to turn frames far below the window " +
      "peak into gaps (0 = off).",
    keywords: ["envelope", "amplitude", "rms", "dbfs", "level", "frame", "dynamics"],
    section: "time",
    view: series("level (dBFS)", (value) => `${value.toFixed(1)} dBFS`, {
      // An RMS frame covers a block of samples, so it is drawn as a block-width step;
      // a level envelope is the one place an area fill accumulates from a baseline.
      sampling: "block",
      fill: true,
    }),
    params: [
      {
        key: "frameMs",
        label: "Frame",
        kind: "number",
        value: 10,
        min: 1,
        max: 1000,
        step: 1,
        suffix: "ms",
        title:
          "RMS window length — the envelope's smoothing. 10 ms resolves short notes; longer frames smooth the curve.",
      },
      {
        key: "hopMs",
        label: "Hop",
        kind: "number",
        value: 5,
        min: 1,
        max: 1000,
        step: 1,
        suffix: "ms",
        title: "Step between frames — smaller values give a denser envelope.",
      },
      ...GATE_PARAMS,
    ],
  },
  {
    id: "rawSamples",
    title: "Raw samples",
    description: "Raw PCM sample values over the window",
    about:
      "**What it shows.** The raw PCM samples of the conditioned window — one value per " +
      "sample, at sample rate. Unlike *Waveform* (a bucketed peak/RMS envelope), this is " +
      "the signal itself.\n\n" +
      "**Why use it.** Feed actual samples into a Rhai node (a custom detector, a " +
      "sample-accurate peak, a cross-correlation) or inspect the signal with `maxPoints` " +
      "set to keep the response bounded.",
    keywords: ["raw", "samples", "pcm", "sample", "waveform", "signal", "time"],
    section: "time",
    view: series("amplitude", (value) => value.toFixed(3)),
  },
];

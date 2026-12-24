import { fmtDb, fmtSone, formatHz } from "../format";
import type { AnalyzerDef } from "../types";
import { PERCEPTION_MODEL_ANALYZERS } from "./perceptionModels";

/** The band-model half of the perception tools (the models live in `perceptionModels`). */
const PERCEPTION_BASE_ANALYZERS: AnalyzerDef[] = [
  {
    id: "criticalBands",
    title: "Critical bands",
    description: "Bark or ERB critical-band energy over time",
    about:
      "**What it shows.** A time × band heatmap that integrates the spectrum into " +
      "critical bands — the bandwidths the ear resolves. Each row is one band, and " +
      "the y-axis labels its centre frequency in Hz.\n\n" +
      "**Why use it.** It groups energy the way hearing does, which makes the " +
      "distribution of energy across the spectrum easier to read than a dense " +
      "spectrogram. Choose the *Bark* scale (the Zwicker / MPEG convention) or the " +
      "*ERB* scale (used by the Moore–Glasberg loudness models). The shared FFT " +
      "size, hop, window, channel, and frequency range apply.",
    keywords: ["critical", "band", "bark", "erb", "psychoacoustic", "perception", "energy"],
    section: "perception",
    view: {
      kind: "matrix",
      yLabel: "band (Hz)",
      formatBand: formatHz,
      formatValue: fmtDb,
      valueLabel: "band level",
      axisModel: "critical bands",
      bandAxisIsValue: true,
    },
    params: [
      {
        key: "scale",
        label: "Scale",
        kind: "select",
        value: 0,
        options: [
          { value: 0, label: "Bark" },
          { value: 1, label: "ERB" },
        ],
        title: "Critical-band scale — Bark (default) or ERB.",
      },
    ],
  },
  {
    id: "loudness",
    title: "Loudness (sone/phon)",
    description: "Perceived loudness — Moore–Glasberg or Zwicker stationary sones over time",
    about:
      "**What it shows.** The perceived loudness of each analysis frame: `N` in " +
      "sones and `LN` in phons. *Model* selects the stationary model: " +
      "**Moore–Glasberg** (the ISO 532-2 family, on the ERB-rate axis) or " +
      "**Zwicker** (ISO 532-1, on the Bark axis). The summary reports the N5 (the " +
      "loudness exceeded 5% of the time — an upper-tail percentile), the mean and " +
      "the maximum.\n\n" +
      "**Not EBU R128.** The *Integrated LUFS*, *Loudness (momentary)* and " +
      "*Loudness range* tools measure programme level in LUFS/LU. This tool " +
      "estimates how loud the sound *seems*, which is a different model and is " +
      "not numerically interchangeable.\n\n" +
      "**Calibration matters.** With *Calibration* at 0 the input is " +
      "**uncalibrated** and the sones are relative. Set it to the RMS dB SPL at " +
      "digital full scale (a full-scale sine reads 3.01 dB below) to read " +
      "absolute sones and phons. The Moore–Glasberg option is a published " +
      "approximation; the Zwicker option implements the ISO 532-1 stationary method.",
    keywords: [
      "loudness",
      "sone",
      "sones",
      "phon",
      "phons",
      "perceived",
      "moore",
      "glasberg",
      "zwicker",
      "iso 532",
      "iso 532-1",
      "iso 532-2",
      "perception",
    ],
    section: "perception",
    view: { kind: "loudness", yLabel: "loudness (sone)", formatY: fmtSone },
    params: [
      {
        key: "loudnessModel",
        label: "Model",
        kind: "select",
        value: 0,
        options: [
          { value: 0, label: "Moore–Glasberg (ISO 532-2 family)" },
          { value: 1, label: "Zwicker (ISO 532-1)" },
        ],
        title: "Loudness model: 0 = Moore–Glasberg (ISO 532-2 family), 1 = Zwicker (ISO 532-1).",
      },
      {
        key: "calibrationDbSpl",
        label: "Calibration",
        kind: "number",
        value: 0,
        min: 0,
        max: 140,
        step: 1,
        suffix: "dB SPL",
        title:
          "dB SPL at digital full scale (RMS; a full-scale sine reads 3.01 dB below); 0 = uncalibrated.",
      },
    ],
  },
  {
    id: "specificLoudness",
    title: "Specific loudness",
    description: "N'(z) specific-loudness map over ERB or Bark bands",
    about:
      "**What it shows.** A time × band heatmap of specific loudness `N'(z)`: " +
      "how much loudness each band contributes. *Model* selects the stationary " +
      "model. **Moore–Glasberg** (the ISO 532-2 family) maps the distribution onto " +
      "ERB bands, labelled by the ERB rate (in Cam) with the colourbar in sone/Cam " +
      "(a linear density, shown on a logarithmic colour scale). **Zwicker** " +
      "(ISO 532-1) shows the 240 Bark samples (0.1–24 Bark) with the colourbar in " +
      "sone/Bark. Each row is labelled by its band-centre frequency in Hz.\n\n" +
      "**Why use it.** It shows *where* in the spectrum the perceived loudness " +
      "comes from — a bright, high-frequency sound has its specific loudness " +
      "pushed up in the upper rows, while a low rumble sits at the bottom. In " +
      "Moore–Glasberg mode it is one ear's distribution before binaural inhibition " +
      "(the ISO 532-2 convention), so its Cam integral times the model's two-ear " +
      "gain is the *Loudness (sone/phon)* total; the two share the same model and " +
      "calibration.\n\n" +
      "**Not EBU R128.** The LUFS tools measure programme level; this is the " +
      "perceptual loudness model. With *Calibration* at 0 the values are relative " +
      "(uncalibrated).",
    keywords: [
      "specific",
      "loudness",
      "sone",
      "bark",
      "erb",
      "map",
      "distribution",
      "moore",
      "glasberg",
      "zwicker",
      "perception",
    ],
    section: "perception",
    view: {
      kind: "matrix",
      yLabel: "ERB rate (Cam)",
      altYLabel: {
        unit: "sone/Bark",
        key: "view.specificLoudness.yLabelBark",
        fallback: "Bark rate (z)",
      },
      formatBand: formatHz,
      formatValue: (value) => `${value.toFixed(3)} sone/Cam`,
      altFormatValue: {
        unit: "sone/Bark",
        format: (value) => `${value.toFixed(3)} sone/Bark`,
      },
      valueLabel: "specific loudness",
      axisModel: "ERB rate",
      bandAxisIsValue: true,
      // Sone/Cam density spans orders of magnitude from zero, so a linear ramp would
      // leave almost the whole map dark. `log1p` keeps 0 at the bottom of the ramp.
      colorTransform: "log1p",
    },
    params: [
      {
        key: "loudnessModel",
        label: "Model",
        kind: "select",
        value: 0,
        options: [
          { value: 0, label: "Moore–Glasberg (ISO 532-2 family)" },
          { value: 1, label: "Zwicker (ISO 532-1)" },
        ],
        title: "Loudness model: 0 = Moore–Glasberg (ISO 532-2 family), 1 = Zwicker (ISO 532-1).",
      },
      {
        key: "calibrationDbSpl",
        label: "Calibration",
        kind: "number",
        value: 0,
        min: 0,
        max: 140,
        step: 1,
        suffix: "dB SPL",
        title:
          "dB SPL at digital full scale (RMS; a full-scale sine reads 3.01 dB below); 0 = uncalibrated.",
      },
    ],
  },
];

/** Perceptual (auditory-model) tools (Sidebar section `perception`). */
export const PERCEPTION_ANALYZERS: AnalyzerDef[] = [
  ...PERCEPTION_BASE_ANALYZERS,
  ...PERCEPTION_MODEL_ANALYZERS,
];

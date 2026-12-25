import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { manifestFixture } from "./golden.ts";
import {
  compareManifestFixture,
  generateManifestChannels,
  type PcmParityReport,
} from "./manifestSignals.ts";
import { encodePcm16Wav } from "./wav.ts";

/**
 * Deterministic E2E fixtures (M8) and manifest-driven reference fixtures (M50.E).
 *
 * Legacy fixtures are generated on the fly so every run is reproducible: a known
 * 440 Hz tone for the correctness spot-checks, a chirp + noise burst, a stereo tone, a
 * corrupt file, and a known synth graph. M50.E adds the fixture WAVs the reference suite
 * defines in `tests/reference/manifest.json`: their parameters come from that committed
 * table, and the generators mirror `tests/reference/generators/signals.py`.
 */

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");

/** Where the generated fixtures are written (gitignored). */
export const FIXTURE_DIR = path.resolve(HERE, "..", ".fixtures");

/** The manifest fixture names (keys in `tests/reference/manifest.json`). */
export const MANIFEST_FIXTURE_NAMES = {
  pulseAtZero: "pulse_at_zero",
  pulseInterior: "pulse_interior",
  pulseOffgrid: "pulse_offgrid",
  pulsePreWindow: "pulse_pre_window",
  pulsePair: "pulse_pair_48000",
  pulseStereo: "pulse_stereo",
  pulseStereoLeft: "pulse_stereo_left",
  pulseStereoShifted: "pulse_stereo_shifted",
  pulseAm70: "pulse_am_70hz",
  pulseAm4: "pulse_am_4hz",
  referenceSine440: "sine_440",
  stereoInPhase: "stereo_in_phase",
  stereoOutOfPhase: "stereo_out_of_phase",
  stereoUnequal: "stereo_unequal",
  stereoAntiphase: "stereo_antiphase",
  stereoTones: "stereo_tones",
  perceptionCalRms: "perception_cal_rms",
  perceptionCalDocumented: "perception_cal_documented",
  perceptionBurst: "perception_burst",
  perceptionAm70: "perception_am_70hz",
  perceptionAm4: "perception_am_4hz",
  perceptionTwoTone: "perception_two_tone",
  perceptionHarmonic: "perception_harmonic",
} as const;

export type ManifestFixtureKey = keyof typeof MANIFEST_FIXTURE_NAMES;

function fixturePath(name: string): string {
  return path.join(FIXTURE_DIR, `${name}.wav`);
}

export const FIXTURES = {
  sine440: fixturePath("sine440"),
  chirpNoise: fixturePath("chirp_noise"),
  stereo: fixturePath("stereo"),
  corrupt: fixturePath("corrupt"),
  synthGraph: path.join(FIXTURE_DIR, "synth-graph.json"),
  pulseAtZero: fixturePath("pulse_at_zero"),
  pulseInterior: fixturePath("pulse_interior"),
  pulseOffgrid: fixturePath("pulse_offgrid"),
  pulsePreWindow: fixturePath("pulse_pre_window"),
  pulsePair: fixturePath("pulse_pair_48000"),
  pulseStereo: fixturePath("pulse_stereo"),
  pulseStereoLeft: fixturePath("pulse_stereo_left"),
  pulseStereoShifted: fixturePath("pulse_stereo_shifted"),
  pulseAm70: fixturePath("pulse_am_70hz"),
  pulseAm4: fixturePath("pulse_am_4hz"),
  referenceSine440: fixturePath("sine_440"),
  stereoInPhase: fixturePath("stereo_in_phase"),
  stereoOutOfPhase: fixturePath("stereo_out_of_phase"),
  stereoUnequal: fixturePath("stereo_unequal"),
  stereoAntiphase: fixturePath("stereo_antiphase"),
  stereoTones: fixturePath("stereo_tones"),
  perceptionCalRms: fixturePath("perception_cal_rms"),
  perceptionCalDocumented: fixturePath("perception_cal_documented"),
  perceptionBurst: fixturePath("perception_burst"),
  perceptionAm70: fixturePath("perception_am_70hz"),
  perceptionAm4: fixturePath("perception_am_4hz"),
  perceptionTwoTone: fixturePath("perception_two_tone"),
  perceptionHarmonic: fixturePath("perception_harmonic"),
} as const;

/** The known duration (seconds) of each fixture — used to confirm a source swapped. */
export const FIXTURE_SECONDS: Record<keyof typeof FIXTURES, number> = {
  sine440: 2,
  chirpNoise: 3,
  stereo: 2.5,
  corrupt: 0,
  synthGraph: 0,
  ...Object.fromEntries(
    (Object.entries(MANIFEST_FIXTURE_NAMES) as [ManifestFixtureKey, string][]).map(
      ([key, name]) => [key, manifestFixture(name).duration],
    ),
  ),
} as Record<keyof typeof FIXTURES, number>;

/**
 * A **committed** project file (`e2e/fixtures/v1.heyl`), unlike the generated fixtures
 * above: a real 0.5.x save at container version 1 with embedded audio. The migration spec
 * (H4) opens a copy of it, because saving the migrated project rewrites the file.
 */
export const LEGACY_PROJECT = path.resolve(HERE, "..", "fixtures", "v1.heyl");

/**
 * The **committed** DOT graphs (M39). They are authored fixtures, not one-node stubs:
 * a warm mono→stereo→mono filter chain and a detuned saw pad. The DOT spec imports,
 * exports and renders them, and the CLI/MCP checks drive the same files, so the format
 * is pinned at every boundary from one pair of sources.
 */
export const GRAPH_FIXTURES = {
  filter: path.resolve(HERE, "..", "fixtures", "tone-stack.dot"),
  synth: path.resolve(HERE, "..", "fixtures", "glass-pad.dot"),
} as const;

/** The committed reference filter graphs (M50.E), relative to `tests/reference/`. */
export const REFERENCE_FILTERS = {
  gainHalf: path.resolve(ROOT, "tests", "reference", "filters", "gain_half.dot"),
  lowpole1k: path.resolve(ROOT, "tests", "reference", "filters", "lowpole_1k.dot"),
  stereoSplit: path.resolve(ROOT, "tests", "reference", "filters", "stereo_split.dot"),
} as const;

/**
 * The **subsystem** fixtures (M40): authored graphs that exercise a nested system, the
 * `oversample` / `feedback` combinators and a `snoop` tap. `focus-chain.dot` is a
 * filter graph whose `colour` node hides a four-stage tone chain; `aurora-pad.dot` is
 * a synth with an oversampled drive and a feedback echo, both nested.
 */
export const SUBSYSTEM_FIXTURES = {
  filter: path.resolve(HERE, "..", "fixtures", "focus-chain.dot"),
  synth: path.resolve(HERE, "..", "fixtures", "aurora-pad.dot"),
} as const;

/**
 * The **multi-channel output** fixture (M41): one input split into three bands, each
 * wired to its own `output` node with a distinct `channel` (0, 1, 2). Importing it makes
 * the filter tab offer its "Analyse" selector, and the analysis `channel` param selects
 * one band.
 */
export const BAND_FIXTURE = path.resolve(HERE, "..", "fixtures", "tri-band.dot");

/**
 * The **advanced-analysis tutorial's** multi-output filter (M35.C): one input split into
 * rumble (output 0), the call band (output 1) and air (output 2) for the bird recording.
 * The tutorial imports it on screen; `video/story-assets/advanced-example.heyl` carries
 * the same graph with the analysis graph (`e2e/fixtures/bird-analysis.dot`).
 */
export const BIRD_BANDS_FIXTURE = path.resolve(HERE, "..", "fixtures", "bird-bands.dot");

/**
 * A **wavetable** fixture: six `amp,phase` rows (not a saw, and not the default sixteen),
 * imported into a `wave_synth` node's table tab. One row per line is the whole format, so
 * the same file the user writes in a spreadsheet round-trips.
 */
export const WAVETABLE_FIXTURE = path.resolve(HERE, "..", "fixtures", "wavetable-odd.csv");

/**
 * A **sequence** fixture: a `sequence` node playing eight notes through a `saw_cv` voice,
 * so one graph is a melody rather than a tone. Its table travels with the node in nested
 * DOT (`notes="start,dur,note,vel,…"`).
 */
export const MELODY_FIXTURE = path.resolve(HERE, "..", "fixtures", "melody.dot");

/** The same notes in the table tab's import format (seven rows, and not the default six). */
export const MELODY_ROWS = path.resolve(HERE, "..", "fixtures", "melody.csv");

/**
 * The console binary the DOT spec drives. `tauri build` stages it through
 * `beforeBuildCommand` (`npm run sidecar`), so a suite run always has it; override with
 * `HEYLISTEN_CLI` to point at another profile.
 */
export const CLI_BINARY =
  process.env.HEYLISTEN_CLI ??
  path.join(
    HERE,
    "..",
    "..",
    "..",
    "src-tauri",
    "target",
    "release",
    process.platform === "win32" ? "hey-listen-cli.exe" : "hey-listen-cli",
  );

const SAMPLE_RATE = 48_000;
/** −12 dBFS as a linear amplitude. */
const AMPLITUDE = 10 ** (-12 / 20);

/** A tiny deterministic PRNG (mulberry32), so the "noise" fixtures never change. */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A short (20 ms) fade at each end, so the pitch/spectral tools see no click. */
function withFades(samples: Float32Array, seconds: number): Float32Array {
  const fade = Math.min(Math.floor(0.02 * SAMPLE_RATE), Math.floor(samples.length / 2));
  for (let i = 0; i < fade; i++) {
    const g = i / fade;
    samples[i] *= g;
    samples[samples.length - 1 - i] *= g;
  }
  void seconds;
  return samples;
}

/** 2 s, 48 kHz, mono, 440 Hz at −12 dBFS. */
function sine440(): Float32Array {
  const frames = 2 * SAMPLE_RATE;
  const out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    out[i] = AMPLITUDE * Math.sin((2 * Math.PI * 440 * i) / SAMPLE_RATE);
  }
  return withFades(out, 2);
}

/** 3 s, 48 kHz, mono: 20 Hz→8 kHz log sweep plus a noise burst at 1.5 s. */
function chirpNoise(): Float32Array {
  const frames = 3 * SAMPLE_RATE;
  const out = new Float32Array(frames);
  const f0 = 20;
  const f1 = 8000;
  const duration = frames / SAMPLE_RATE;
  const k = Math.log(f1 / f0);
  for (let i = 0; i < frames; i++) {
    const t = i / SAMPLE_RATE;
    const phase = ((2 * Math.PI * f0 * duration) / k) * (Math.exp((k * t) / duration) - 1);
    out[i] = AMPLITUDE * Math.sin(phase);
  }
  const random = prng(0x5eed);
  const burstStart = Math.floor(1.4 * SAMPLE_RATE);
  const burstEnd = Math.floor(1.6 * SAMPLE_RATE);
  const burstFade = Math.floor(0.005 * SAMPLE_RATE);
  for (let i = burstStart; i < burstEnd; i++) {
    const edge = Math.min(i - burstStart, burstEnd - 1 - i);
    const g = Math.min(1, edge / burstFade);
    out[i] = 0.25 * g * (random() * 2 - 1);
  }
  return withFades(out, 3);
}

/** 2.5 s, 48 kHz, stereo: 440 Hz left, 880 Hz right, both at −12 dBFS. */
function stereoTone(): [Float32Array, Float32Array] {
  const frames = Math.round(2.5 * SAMPLE_RATE);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    left[i] = AMPLITUDE * Math.sin((2 * Math.PI * 440 * i) / SAMPLE_RATE);
    right[i] = AMPLITUDE * Math.sin((2 * Math.PI * 880 * i) / SAMPLE_RATE);
  }
  return [withFades(left, 2.5), withFades(right, 2.5)];
}

/** The synth graph fixture: `sine(440) → output` (matches `src/lib/graph/`). */
export const SYNTH_GRAPH_SPEC = {
  nodes: [
    { id: "osc-1", kind: "sine", params: [440] },
    { id: "output-2", kind: "output", params: [] },
  ],
  edges: [{ from: "osc-1", fromPort: 0, to: "output-2", toPort: 0 }],
};

/** Write every fixture. Idempotent: bytes are identical on each run. */
export async function writeFixtures(): Promise<void> {
  await mkdir(FIXTURE_DIR, { recursive: true });

  const [left, right] = stereoTone();
  const manifestWrites = (
    Object.entries(MANIFEST_FIXTURE_NAMES) as [ManifestFixtureKey, string][]
  ).map(async ([key, name]) => {
    const fixture = manifestFixture(name);
    const channels = generateManifestChannels(fixture);
    const bytes = encodePcm16Wav(channels, fixture.sampleRate, "soundfile");
    await writeFile(FIXTURES[key], bytes);
  });

  await Promise.all([
    writeFile(FIXTURES.sine440, encodePcm16Wav([sine440()], SAMPLE_RATE, "round")),
    writeFile(FIXTURES.chirpNoise, encodePcm16Wav([chirpNoise()], SAMPLE_RATE, "round")),
    writeFile(FIXTURES.stereo, encodePcm16Wav([left, right], SAMPLE_RATE, "round")),
    // A RIFF header followed by garbage — `probe_file` must fail on it (I1).
    writeFile(
      FIXTURES.corrupt,
      Buffer.concat([
        Buffer.from("RIFF", "ascii"),
        Buffer.from([0xff, 0xff, 0xff, 0xff]),
        Buffer.from("WAVEjunk-not-a-real-codec", "ascii"),
        Buffer.alloc(1024, 0x7f),
      ]),
    ),
    writeFile(FIXTURES.synthGraph, Buffer.from(JSON.stringify(SYNTH_GRAPH_SPEC, null, 2), "utf8")),
    ...manifestWrites,
  ]);
}

/**
 * Check every manifest-driven E2E fixture against the manifest and its committed
 * reference WAV: header fields, impulse sample indices, and PCM sample parity.
 *
 * Impulse fixtures must be byte-identical; tone generators are allowed at most 1 LSB
 * difference because `soundfile` rounds exact half-LSB boundaries slightly differently
 * from the mirrored JS formula (the comparison is on PCM sample values, not bytes).
 */
export function verifyManifestFixtureParity(): PcmParityReport[] {
  const reports: PcmParityReport[] = [];
  for (const [key, name] of Object.entries(MANIFEST_FIXTURE_NAMES) as [
    ManifestFixtureKey,
    string,
  ][]) {
    const fixture = manifestFixture(name);
    const generated = readFileSync(FIXTURES[key]);
    const referencePath = path.resolve(ROOT, "tests", "reference", fixture.file);
    const reference = existsSync(referencePath) ? readFileSync(referencePath) : null;
    const report = compareManifestFixture(fixture, generated, reference);
    if (fixture.generator === "impulse" && reference && !report.exactBytes) {
      report.problems.push("impulse fixture bytes differ from the committed reference WAV");
    }
    if (reference && report.maxPcmDiff > 1) {
      report.problems.push(`PCM sample diff ${report.maxPcmDiff} > 1 LSB`);
    }
    reports.push(report);
  }
  return reports;
}

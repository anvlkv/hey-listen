/**
 * Manifest-driven fixture generators (M50.E).
 *
 * `tests/reference/manifest.json` is the committed parameter table. These generators
 * mirror `tests/reference/generators/signals.py`'s formulaic generators so the E2E WAVs
 * come from the same definition the reference suite consumes, rather than a second
 * hand-written signal table. The PCM_16 quantizer lives in `wav.ts`.
 */
import type { ManifestFixture } from "./golden.ts";
import { decodePcm16Wav } from "./wav.ts";

type NumericArray = Float64Array;

function framesOf(fixture: ManifestFixture): number {
  return Math.round(fixture.sampleRate * fixture.duration);
}

function times(fixture: ManifestFixture): NumericArray {
  const frames = framesOf(fixture);
  const out = new Float64Array(frames);
  for (let i = 0; i < frames; i++) out[i] = i / fixture.sampleRate;
  return out;
}

function pureSine(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const frequency = Number(p.frequencyHz);
  const amplitude = Number(p.amplitude);
  const phase = Number(p.phaseRad ?? 0);
  const t = times(fixture);
  const out = new Float64Array(t.length);
  for (let i = 0; i < t.length; i++) {
    out[i] = amplitude * Math.sin(2 * Math.PI * frequency * t[i] + phase);
  }
  return [out];
}

function constant(fixture: ManifestFixture): NumericArray[] {
  const level = Number((fixture.parameters ?? {}).level);
  const out = new Float64Array(framesOf(fixture));
  out.fill(level);
  return [out];
}

function linearChirp(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const f0 = Number(p.startHz);
  const f1 = Number(p.endHz);
  const amplitude = Number(p.amplitude);
  const duration = fixture.duration;
  const t = times(fixture);
  const out = new Float64Array(t.length);
  for (let i = 0; i < t.length; i++) {
    const phase = 2 * Math.PI * (f0 * t[i] + ((f1 - f0) * t[i] * t[i]) / (2 * duration));
    out[i] = amplitude * Math.sin(phase);
  }
  return [out];
}

function logChirp(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const f0 = Number(p.startHz);
  const f1 = Number(p.endHz);
  const amplitude = Number(p.amplitude);
  const duration = fixture.duration;
  const ratio = f1 / f0;
  const t = times(fixture);
  const out = new Float64Array(t.length);
  for (let i = 0; i < t.length; i++) {
    const phase =
      ((2 * Math.PI * f0 * duration) / Math.log(ratio)) * (ratio ** (t[i] / duration) - 1);
    out[i] = amplitude * Math.sin(phase);
  }
  return [out];
}

function amTone(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const carrier = Number(p.carrierHz);
  const rate = Number(p.modRateHz);
  const depth = Number(p.depth);
  const amplitude = Number(p.amplitude);
  const t = times(fixture);
  const out = new Float64Array(t.length);
  for (let i = 0; i < t.length; i++) {
    const envelope = 1 + depth * Math.sin(2 * Math.PI * rate * t[i]);
    out[i] = amplitude * envelope * Math.sin(2 * Math.PI * carrier * t[i]);
  }
  return [out];
}

function fmTone(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const carrier = Number(p.carrierHz);
  const rate = Number(p.modRateHz);
  const deviation = Number(p.deviationHz);
  const amplitude = Number(p.amplitude);
  const t = times(fixture);
  const out = new Float64Array(t.length);
  for (let i = 0; i < t.length; i++) {
    const phase =
      2 * Math.PI * carrier * t[i] - (deviation / rate) * Math.cos(2 * Math.PI * rate * t[i]);
    out[i] = amplitude * Math.sin(phase);
  }
  return [out];
}

function harmonicMixture(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const fundamental = Number(p.fundamentalHz);
  const amplitude = Number(p.amplitude);
  const partials = (p.partials as { harmonic: number; amplitudeRatio: number }[]) ?? [];
  const t = times(fixture);
  const out = new Float64Array(t.length);
  for (const partial of partials) {
    const harmonic = Number(partial.harmonic);
    const ratio = Number(partial.amplitudeRatio);
    for (let i = 0; i < t.length; i++) {
      out[i] += ratio * Math.sin(2 * Math.PI * fundamental * harmonic * t[i]);
    }
  }
  for (let i = 0; i < t.length; i++) out[i] *= amplitude;
  return [out];
}

function impulse(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const amplitude = Number(p.amplitude ?? 1);
  const frames = framesOf(fixture);
  if (fixture.channels === 1) {
    const out = new Float64Array(frames);
    for (const sample of (p.samples as number[]) ?? []) {
      const index = Math.trunc(Number(sample));
      if (index >= 0 && index < frames) out[index] += amplitude;
    }
    return [out];
  }
  if (fixture.channels === 2) {
    const left = new Float64Array(frames);
    const right = new Float64Array(frames);
    const leftAmplitude = Number(p.leftAmplitude ?? amplitude);
    const rightAmplitude = Number(p.rightAmplitude ?? amplitude);
    for (const sample of (p.leftSamples as number[]) ?? []) {
      const index = Math.trunc(Number(sample));
      if (index >= 0 && index < frames) left[index] += leftAmplitude;
    }
    for (const sample of (p.rightSamples as number[]) ?? []) {
      const index = Math.trunc(Number(sample));
      if (index >= 0 && index < frames) right[index] += rightAmplitude;
    }
    return [left, right];
  }
  throw new Error(`impulse supports 1 or 2 channels, got ${fixture.channels}`);
}

function amBurst(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const carrier = Number(p.carrierHz);
  const rate = Number(p.modRateHz);
  const depth = Number(p.depth);
  const amplitude = Number(p.amplitude);
  const start = Number(p.startSecs);
  const end = Number(p.endSecs);
  const t = times(fixture);
  const out = new Float64Array(t.length);
  for (let i = 0; i < t.length; i++) {
    const envelope = 1 + depth * Math.sin(2 * Math.PI * rate * t[i]);
    const tone = amplitude * envelope * Math.sin(2 * Math.PI * carrier * t[i]);
    out[i] = t[i] >= start && t[i] < end ? tone : 0;
  }
  return [out];
}

function toneBurst(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const carrier = Number(p.carrierHz);
  const amplitude = Number(p.amplitude);
  const start = Number(p.startSecs);
  const end = Number(p.endSecs);
  const t = times(fixture);
  const out = new Float64Array(t.length);
  for (let i = 0; i < t.length; i++) {
    out[i] = t[i] >= start && t[i] < end ? amplitude * Math.sin(2 * Math.PI * carrier * t[i]) : 0;
  }
  return [out];
}

function twoTone(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const tones = (p.tones as { frequencyHz: number; amplitude: number; phaseRad?: number }[]) ?? [];
  const t = times(fixture);
  const out = new Float64Array(t.length);
  for (const tone of tones) {
    const frequency = Number(tone.frequencyHz);
    const amplitude = Number(tone.amplitude);
    const phase = Number(tone.phaseRad ?? 0);
    for (let i = 0; i < t.length; i++) {
      out[i] += amplitude * Math.sin(2 * Math.PI * frequency * t[i] + phase);
    }
  }
  return [out];
}

function stereoPair(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const frequency = Number(p.frequencyHz);
  const amplitude = Number(p.amplitude);
  const mode = String(p.mode);
  const t = times(fixture);
  const left = new Float64Array(t.length);
  const right = new Float64Array(t.length);
  for (let i = 0; i < t.length; i++) {
    left[i] = amplitude * Math.sin(2 * Math.PI * frequency * t[i]);
    right[i] = mode === "out_of_phase" ? -left[i] : left[i];
  }
  return [left, right];
}

function stereoChannels(fixture: ManifestFixture): NumericArray[] {
  const p = fixture.parameters ?? {};
  const t = times(fixture);
  const sides = (["left", "right"] as const).map((side) => {
    const frequency = Number(p[`${side}FrequencyHz`]);
    const amplitude = Number(p[`${side}Amplitude`]);
    const phase = Number(p[`${side}PhaseRad`] ?? 0);
    const out = new Float64Array(t.length);
    for (let i = 0; i < t.length; i++) {
      out[i] = amplitude * Math.sin(2 * Math.PI * frequency * t[i] + phase);
    }
    return out;
  });
  if (p.rightInvert) sides[1] = sides[0].map((value) => -value);
  return sides;
}

function whiteNoise(fixture: ManifestFixture): NumericArray[] {
  // The reference uses NumPy's PCG64; the parity check only exercises formulaic
  // generators, and perception noise is not needed for the E2E correctness cases.
  throw new Error(`manifest generator "white_noise" (${fixture.name}) is not mirrored in E2E`);
}

function bandNoise(fixture: ManifestFixture): NumericArray[] {
  throw new Error(`manifest generator "band_noise" (${fixture.name}) is not mirrored in E2E`);
}

function clickTrainOrTrack(fixture: ManifestFixture): NumericArray[] {
  throw new Error(
    `manifest generator "${fixture.generator}" (${fixture.name}) is not mirrored in E2E`,
  );
}

const GENERATORS: Record<string, (fixture: ManifestFixture) => NumericArray[]> = {
  pure_sine: pureSine,
  constant,
  linear_chirp: linearChirp,
  log_chirp: logChirp,
  am_tone: amTone,
  fm_tone: fmTone,
  harmonic_mixture: harmonicMixture,
  impulse,
  am_burst: amBurst,
  tone_burst: toneBurst,
  two_tone: twoTone,
  stereo_pair: stereoPair,
  stereo_channels: stereoChannels,
  white_noise: whiteNoise,
  band_noise: bandNoise,
  click_train: clickTrainOrTrack,
  click_track: clickTrainOrTrack,
  bass_click_track: clickTrainOrTrack,
};

export function generateManifestChannels(fixture: ManifestFixture): NumericArray[] {
  const generator = GENERATORS[fixture.generator ?? ""];
  if (!generator) throw new Error(`no generator for "${fixture.generator}" (${fixture.name})`);
  return generator(fixture);
}

export interface PcmParityReport {
  name: string;
  sampleRate: number;
  channels: number;
  frames: number;
  maxPcmDiff: number;
  exactBytes: boolean;
  impulseIndices: number[][] | null;
  problems: string[];
}

/** Compare a generated WAV against the manifest and (when present) the reference WAV. */
export function compareManifestFixture(
  fixture: ManifestFixture,
  generated: Buffer,
  reference: Buffer | null,
): PcmParityReport {
  const problems: string[] = [];
  const wav = decodePcm16Wav(generated);
  const expectedFrames = Math.round(fixture.sampleRate * fixture.duration);
  if (wav.sampleRate !== fixture.sampleRate) {
    problems.push(`sampleRate ${wav.sampleRate} != ${fixture.sampleRate}`);
  }
  if (wav.channels !== fixture.channels) {
    problems.push(`channels ${wav.channels} != ${fixture.channels}`);
  }
  if (wav.frames !== expectedFrames) {
    problems.push(`frames ${wav.frames} != ${expectedFrames}`);
  }

  let impulseIndices: number[][] | null = null;
  if (fixture.generator === "impulse") {
    impulseIndices = Array.from({ length: wav.channels }, (_, channel) => {
      const found: number[] = [];
      for (let frame = 0; frame < wav.frames; frame++) {
        if (wav.samples[frame * wav.channels + channel] !== 0) found.push(frame);
      }
      return found;
    });
    const p = fixture.parameters ?? {};
    const expected =
      fixture.channels === 1
        ? [((p.samples as number[]) ?? []).map(Number)]
        : [
            ((p.leftSamples as number[]) ?? []).map(Number),
            ((p.rightSamples as number[]) ?? []).map(Number),
          ];
    expected.forEach((wanted, channel) => {
      const got = impulseIndices![channel] ?? [];
      if (JSON.stringify(got) !== JSON.stringify(wanted)) {
        problems.push(
          `impulse indices channel ${channel}: expected ${JSON.stringify(wanted)}, got ${JSON.stringify(got)}`,
        );
      }
    });
  }

  let maxPcmDiff = 0;
  let exactBytes = reference == null;
  if (reference != null) {
    const ref = decodePcm16Wav(reference);
    if (
      ref.sampleRate !== wav.sampleRate ||
      ref.channels !== wav.channels ||
      ref.frames !== wav.frames
    ) {
      problems.push(
        `reference header differs: ${ref.sampleRate} Hz/${ref.channels} ch/${ref.frames} frames`,
      );
    } else {
      exactBytes = reference.equals(generated);
      const count = Math.min(ref.samples.length, wav.samples.length);
      for (let i = 0; i < count; i++) {
        const diff = Math.abs(ref.samples[i] - wav.samples[i]);
        if (diff > maxPcmDiff) maxPcmDiff = diff;
      }
    }
  }

  return {
    name: fixture.name,
    sampleRate: wav.sampleRate,
    channels: wav.channels,
    frames: wav.frames,
    maxPcmDiff,
    exactBytes,
    impulseIndices,
    problems,
  };
}

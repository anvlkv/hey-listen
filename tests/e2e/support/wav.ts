/**
 * Minimal RIFF/WAVE PCM_16 encode + decode for the E2E fixtures.
 *
 * Two quantizers are kept because two writers exist:
 * - `round`: the legacy E2E fixtures' `Math.round(x * 32767)` (unchanged bytes).
 * - `soundfile`: the reference suite's `soundfile`/libsndfile PCM_16 writer, which
 *   scales by 32768 and floors fractional samples (with exact integer values rounded),
 *   clipping to the signed 16-bit range. Parity is checked against the committed
 *   `tests/reference/fixtures/*.wav` in M50.E.
 */

export type PcmQuantizer = "round" | "soundfile";

export interface DecodedPcm16Wav {
  sampleRate: number;
  channels: number;
  frames: number;
  /** Interleaved signed 16-bit samples, channel `c` at `frame * channels + c`. */
  samples: Int16Array;
}

function quantize(value: number, mode: PcmQuantizer): number {
  const clamped = Math.max(-1, Math.min(1, value));
  if (mode === "round") return Math.round(clamped * 32767);
  const scaled = clamped * 32768;
  const nearest = Math.round(scaled);
  // libsndfile's float->PCM_16 conversion behaves like floor at fractional values, but
  // exact integer samples (and tiny float noise around one) land on the integer itself.
  const q = Math.abs(scaled - nearest) < 1e-4 ? nearest : Math.floor(scaled);
  return Math.max(-32768, Math.min(32767, q));
}

/** Encode channels (equal length arrays, samples in -1..1) as a PCM_16 WAV. */
export function encodePcm16Wav(
  channels: ArrayLike<number>[],
  sampleRate: number,
  quantizer: PcmQuantizer = "round",
): Buffer {
  const numChannels = channels.length;
  if (numChannels === 0) throw new Error("encodePcm16Wav: no channels");
  const frames = channels[0].length;
  for (const channel of channels) {
    if (channel.length !== frames) throw new Error("encodePcm16Wav: channel lengths differ");
  }
  const blockAlign = numChannels * 2;
  const dataBytes = frames * blockAlign;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + dataBytes, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * blockAlign, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36, "ascii");
  header.writeUInt32LE(dataBytes, 40);

  const pcm = Buffer.alloc(dataBytes);
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < numChannels; c++) {
      pcm.writeInt16LE(quantize(channels[c][i], quantizer), (i * numChannels + c) * 2);
    }
  }
  return Buffer.concat([header, pcm]);
}

/** Parse a PCM_16 RIFF/WAVE buffer (the shape both fixture writers emit). */
export function decodePcm16Wav(buffer: Buffer): DecodedPcm16Wav {
  if (buffer.length < 44) throw new Error("decodePcm16Wav: short file");
  if (buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("decodePcm16Wav: not RIFF/WAVE");
  }
  const format = buffer.readUInt16LE(20);
  const channels = buffer.readUInt16LE(22);
  const sampleRate = buffer.readUInt32LE(24);
  const bits = buffer.readUInt16LE(34);
  if (format !== 1 || bits !== 16) {
    throw new Error(`decodePcm16Wav: unsupported format=${format} bits=${bits}`);
  }
  const dataBytes = buffer.readUInt32LE(40);
  const frames = Math.floor(dataBytes / (channels * 2));
  const samples = new Int16Array(frames * channels);
  for (let i = 0; i < samples.length; i++) samples[i] = buffer.readInt16LE(44 + i * 2);
  return { sampleRate, channels, frames, samples };
}

/**
 * Readout display-parity helpers (M50.E).
 *
 * Golden checks prove the backend values; these helpers prove the frontend displayed
 * what the result payload carried (or what the golden-derived display should be) with
 * a clear failure label. They are deliberately independent of component internals so a
 * formatting/unit change is caught here.
 */

/** Assert a displayed readout string exactly equals the independently formatted value. */
export function expectReadout(actual: string | null, expected: string, label: string): void {
  if (actual == null) throw new Error(`${label}: readout is absent (expected "${expected}")`);
  if (actual !== expected) {
    throw new Error(`${label}: expected "${expected}", got "${actual}"`);
  }
}

/** Finite numeric values of a result track (nulls/gaps and non-finite values dropped). */
export function finiteValues(values: readonly (number | null)[]): number[] {
  return values.filter((value): value is number => value != null && Number.isFinite(value));
}

/** Arithmetic mean of a sample, 0 for an empty one (the documented display rule). */
export function meanOf(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

/**
 * Linearly interpolated percentile (0…1) of a sample, matching the documented
 * `lib/percentiles.ts` convention so a loudness readout can be checked against the
 * payload even when the reference model value is an open finding (F-8/F-9).
 */
export function percentileOf(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 1) return sorted[0];
  const rank = Math.min(1, Math.max(0, p)) * (sorted.length - 1);
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (rank - lo);
}

/** The conventional sone → phon curve the loudness view uses. */
export function phonOfSone(sone: number): number {
  if (!Number.isFinite(sone) || sone <= 0) return 0;
  return sone < 1 ? 40 * Math.pow(sone, 0.35) : 40 + 10 * Math.log2(sone);
}

export const fmt = {
  sone: (value: number) => `${value.toFixed(2)} sone`,
  phon: (value: number) => `${value.toFixed(1)} phon`,
  dbFs: (value: number) => `${value.toFixed(1)} dBFS`,
  dbSpl: (value: number) => `${value.toFixed(1)} dB SPL`,
  db: (value: number) => `${value.toFixed(1)} dB`,
  plain: (value: number) => value.toFixed(2),
  percent: (ratio: number) => `${(ratio * 100).toFixed(0)}%`,
  hz: (hz: number) => (hz >= 1000 ? `${(hz / 1000).toFixed(2)} kHz` : `${hz.toFixed(0)} Hz`),
  ms: (samples: number, rate: number) => `${((samples / rate) * 1000).toFixed(1)} ms`,
};

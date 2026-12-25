/**
 * Golden check semantics (M50.E): `evaluate_checks` over a `{ summary, result }`
 * envelope, plus display-value comparison for UI readout checks.
 */
import {
  closeTo,
  goldenAnalysis,
  manifestFixture,
  repr,
  resolvePath,
  summaryValue,
  tolText,
  type CheckMeta,
  type GoldenCheck,
} from "./golden.ts";
/** Compare a returned time list with expected times (shared by `exactTimes` and `times`). */
function compareTimeArray(
  actual: unknown,
  expectedTimes: number[],
  atol: number,
  noun: string,
  missing: string,
  label: string,
  route: string,
  failures: string[],
): void {
  if (!Array.isArray(actual)) {
    failures.push(`${label} ${route}: ${missing}, got ${typeof actual}`);
    return;
  }
  if (actual.length !== expectedTimes.length) {
    failures.push(
      `${label} ${route}: expected ${expectedTimes.length} ${noun} ${repr(expectedTimes)}, ` +
        `got ${actual.length} ${repr(actual)} (tolerance ${atol} s)`,
    );
    return;
  }
  actual.forEach((got, index) => {
    const want = expectedTimes[index];
    if (got == null || Math.abs(Number(got) - want) > atol) {
      failures.push(
        `${label} ${route}[${index}]: expected ${repr(want)}, got ${repr(got)} ` +
          `(tolerance ${atol} s)`,
      );
    }
  });
}

/** Evaluate golden checks against a `{ summary, result }` envelope, returning failures. */
export function evaluateChecks(
  checks: GoldenCheck[],
  envelope: Record<string, unknown>,
  meta: CheckMeta,
): string[] {
  const failures: string[] = [];
  const label = `${meta.fixture}/${meta.tool}`;
  for (const check of checks) {
    if ("summaryKey" in check) {
      const key = check.summaryKey as string;
      const expected = check.value;
      const atol = Number(check.atol ?? 0);
      const rtol = Number(check.rtol ?? 0);
      let actual: unknown;
      try {
        actual = summaryValue(envelope, key);
      } catch (err) {
        failures.push(
          `${label} summary[${key}]: ${(err as Error).message} (expected ${repr(expected)}, ` +
            `tolerance ${tolText(atol, rtol)})`,
        );
        continue;
      }
      if (!closeTo(actual, expected, atol, rtol)) {
        failures.push(
          `${label} summary[${key}]: expected ${repr(expected)}, got ${repr(actual)} ` +
            `(tolerance ${tolText(atol, rtol)})`,
        );
      }
      continue;
    }

    const route = check.path;
    if (route == null) {
      failures.push(`${label}: malformed check (no path): ${repr(check)}`);
      continue;
    }
    let actual: unknown;
    try {
      actual = resolvePath(envelope, route);
    } catch (err) {
      failures.push(
        `${label} ${route}: path absent (${(err as Error).message}; expected ${repr(
          check.value ?? check.values ?? check.times ?? check.exactTimes,
        )})`,
      );
      continue;
    }

    if ("length" in check) {
      const expectedLength = Number(check.length);
      const actualLength = Array.isArray(actual)
        ? actual.length
        : actual != null && typeof actual === "object"
          ? Object.keys(actual).length
          : 0;
      if (actualLength !== expectedLength) {
        failures.push(
          `${label} ${route}: expected length ${expectedLength}, got ${actualLength} (tolerance exact)`,
        );
      }
      continue;
    }

    if ("exactTimes" in check) {
      compareTimeArray(
        actual,
        check.exactTimes as number[],
        Number(check.atolSeconds ?? 0),
        "times",
        "expected time array",
        label,
        route,
        failures,
      );
      continue;
    }

    if ("matchesPath" in check) {
      const spec = check.matchesPath as { other: string; rebase?: number; atol?: number };
      const rebase = Number(spec.rebase ?? 0);
      const atol = Number(spec.atol ?? 0);
      let other: unknown;
      try {
        other = resolvePath(envelope, spec.other);
      } catch {
        failures.push(`${label} ${route}: comparison path "${spec.other}" absent`);
        continue;
      }
      if (!Array.isArray(actual) || !Array.isArray(other)) {
        failures.push(
          `${label} ${route}: cross-result equality needs two arrays (got ${typeof actual} ` +
            `and ${typeof other})`,
        );
        continue;
      }
      if (actual.length !== other.length) {
        failures.push(
          `${label} ${route}: expected ${other.length} values matching ${spec.other} + ` +
            `${rebase} s, got ${actual.length} (tolerance ${atol} s)`,
        );
        continue;
      }
      actual.forEach((got, index) => {
        const source = other[index];
        const want = source == null ? null : Number(source) + rebase;
        if (got == null || want == null || Math.abs(Number(got) - want) > atol) {
          failures.push(
            `${label} ${route}[${index}]: expected ${repr(want)} (=${spec.other}[${index}] + ` +
              `${rebase} s), got ${repr(got)} (tolerance ${atol} s)`,
          );
        }
      });
      continue;
    }

    if ("times" in check) {
      const expectedTimes = check.times as number[];
      let atol = Number(check.atolSeconds ?? 0);
      if ("jitterHops" in check) {
        const hop = (envelope.result as { hopSize?: number } | undefined)?.hopSize;
        if (hop == null || !meta.sampleRate) {
          failures.push(
            `${label} ${route}: cannot resolve hop jitter ` +
              `(hopSize=${repr(hop)}, sampleRate=${repr(meta.sampleRate)})`,
          );
          continue;
        }
        atol = Math.max(atol, (Number(check.jitterHops) * Number(hop)) / meta.sampleRate);
      }
      compareTimeArray(
        actual,
        expectedTimes,
        atol,
        "events",
        "expected event list",
        label,
        route,
        failures,
      );
      continue;
    }

    if ("values" in check) {
      const expectedValues = check.values as unknown[];
      const atol = Number(check.atol ?? 0);
      const rtol = Number(check.rtol ?? 0);
      if (!Array.isArray(actual)) {
        failures.push(`${label} ${route}: expected array, got ${typeof actual}`);
        continue;
      }
      if (actual.length !== expectedValues.length) {
        failures.push(
          `${label} ${route}: expected ${expectedValues.length} values, got ${actual.length} ` +
            `(tolerance ${tolText(atol, rtol)})`,
        );
        continue;
      }
      let mismatches = 0;
      actual.forEach((got, index) => {
        const want = expectedValues[index];
        if (!closeTo(got, want, atol, rtol)) {
          mismatches++;
          if (mismatches <= 5) {
            failures.push(
              `${label} ${route}[${index}]: expected ${repr(want)}, got ${repr(got)} ` +
                `(tolerance ${tolText(atol, rtol)})`,
            );
          }
        }
      });
      if (mismatches > 5) {
        failures.push(
          `${label} ${route}: ${mismatches} total mismatches (tolerance ${tolText(atol, rtol)})`,
        );
      }
      continue;
    }

    if ("value" in check) {
      const expected = check.value;
      const atol = Number(check.atol ?? 0);
      const rtol = Number(check.rtol ?? 0);
      if (!closeTo(actual, expected, atol, rtol)) {
        failures.push(
          `${label} ${route}: expected ${repr(expected)}, got ${repr(actual)} ` +
            `(tolerance ${tolText(atol, rtol)})`,
        );
      }
      continue;
    }

    failures.push(`${label}: unknown check kind: ${repr(check)}`);
  }
  return failures;
}

export function assertChecks(
  checks: GoldenCheck[],
  envelope: Record<string, unknown>,
  meta: CheckMeta,
): void {
  const failures = evaluateChecks(checks, envelope, meta);
  if (failures.length > 0) {
    const shown = failures.slice(0, 40);
    throw new Error(
      `reference mismatch:\n  ${shown.join("\n  ")}` +
        (failures.length > 40 ? `\n  … and ${failures.length - 40} more` : ""),
    );
  }
}

/** Assert one manifest analysis's full golden checks against an envelope. */
export function assertGoldenAnalysis(
  fixtureName: string,
  analysisId: string,
  envelope: Record<string, unknown>,
  sampleRate = manifestFixture(fixtureName).sampleRate,
): void {
  const analysis = goldenAnalysis(fixtureName, analysisId);
  assertChecks(analysis.checks, envelope, {
    fixture: fixtureName,
    tool: analysis.tool,
    sampleRate,
  });
}

export function checkBySummaryKey(checks: GoldenCheck[], key: string): GoldenCheck {
  const found = checks.find((check) => check.summaryKey === key);
  if (!found) throw new Error(`no golden check with summaryKey "${key}"`);
  return found;
}

export function checkByPath(checks: GoldenCheck[], route: string): GoldenCheck {
  const found = checks.find((check) => check.path === route);
  if (!found) throw new Error(`no golden check with path "${route}"`);
  return found;
}

/** Parse the first number out of a displayed readout (e.g. `-6.0 dBFS`, `1.00 kHz`). */
export function parseDisplayedNumber(text: string): number {
  const match = text.replace(/,/g, "").match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/);
  if (!match) throw new Error(`no number in displayed value "${text}"`);
  return Number(match[0]);
}

/**
 * Compare a displayed value against a golden scalar check, allowing the readout's own
 * rounding (half a unit in the last displayed place) on top of the predeclared golden
 * tolerance — never a wider hand-tuned margin.
 */
export function assertDisplayedMatchesCheck(
  check: GoldenCheck,
  displayed: string,
  decimals: number,
  label = "readout",
): number {
  if (!("value" in check)) throw new Error(`${label}: golden check has no scalar value`);
  const expected = check.value;
  if (typeof expected !== "number") {
    throw new Error(`${label}: expected a numeric golden value, got ${repr(expected)}`);
  }
  const actual = parseDisplayedNumber(displayed);
  const atol = Number(check.atol ?? 0) + 0.5 * 10 ** -decimals;
  const rtol = Number(check.rtol ?? 0);
  if (!closeTo(actual, expected, atol, rtol)) {
    throw new Error(
      `${label}: expected ${expected} (±${atol} including display rounding), ` +
        `got ${actual} from "${displayed}"`,
    );
  }
  return actual;
}

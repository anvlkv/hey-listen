import { REPO } from "./site";

export interface ScorecardCheck {
  name: string;
  score: number;
}

export interface ScorecardReport {
  score: number;
  date: string | null;
  checks: ScorecardCheck[];
}

const slug = REPO.replace(/^https?:\/\/github\.com\//, "");

/** The public viewer for this repository's latest Scorecard result. */
export const SCORECARD_VIEWER = `https://scorecard.dev/viewer/?uri=github.com/${slug}`;

const API_URL = `https://api.securityscorecards.dev/projects/github.com/${slug}`;

interface ApiCheck {
  name?: unknown;
  score?: unknown;
}

interface ApiResult {
  score?: unknown;
  date?: unknown;
  checks?: unknown;
}

function parse(raw: unknown): ScorecardReport | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as ApiResult;
  if (typeof data.score !== "number" || data.score < 0 || !Array.isArray(data.checks)) return null;
  const checks = data.checks.flatMap((entry) => {
    const check = entry as ApiCheck;
    if (typeof check.name !== "string" || typeof check.score !== "number") return [];
    // A negative score marks a check that does not apply to this repository.
    if (check.score < 0) return [];
    return [{ name: check.name, score: check.score }];
  });
  return {
    score: data.score,
    date: typeof data.date === "string" ? data.date : null,
    checks,
  };
}

let cached: Promise<ScorecardReport | null> | undefined;

/**
 * The latest published OpenSSF Scorecard report for this repository, fetched at build
 * time from the public API the `Scorecard` workflow publishes to (`publish_results`).
 * Returns `null` when the API is unreachable (an offline build) or has no report yet;
 * the section then links to the report instead of showing a score.
 */
export function readScorecard(): Promise<ScorecardReport | null> {
  cached ??= (async () => {
    try {
      const response = await fetch(API_URL, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) return null;
      return parse(await response.json());
    } catch {
      return null;
    }
  })();
  return cached;
}

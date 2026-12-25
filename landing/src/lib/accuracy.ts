import { readPackageVersion, readRepoDir, readRepoFile } from "./repo";

export type Tier = "exact" | "cross-check" | "benchmark" | "sanity";

export interface Tolerance {
  /** Largest absolute tolerance stored on a value check (in the value's own unit). */
  atol: number;
  /** Largest relative tolerance stored on a value check. */
  rtol: number;
  /** Largest absolute tolerance stored on an event-time list, in seconds. */
  seconds: number;
  /** Largest hop jitter allowed on an event-time list. */
  jitterHops: number;
}

export interface AnalyzerRow {
  /** The analyzer's wire id (camelCase, as the CLI and MCP spell it). */
  id: string;
  tier: Tier;
  /** What the golden values were independently checked against. */
  source: string;
  /** Largest stored tolerances across the analyzer's golden checks. */
  tolerance: Tolerance;
  /** For invariant-only rows, one representative assertion from `test_sanity.py`. */
  invariant: string | null;
  /** Generated fixtures that exercise the analyzer. */
  fixtures: number;
  /** Golden checks compared against the reference values. */
  checks: number;
  /** Finding ids (e.g. `F-1`) attached to this analyzer. */
  findings: string[];
}

export interface Finding {
  id: string;
  title: string;
  /** Analyzer ids named in the finding's `Analyzer` / `Also affects` rows. */
  tools: string[];
}

export interface AccuracyReport {
  version: string;
  analyzers: AnalyzerRow[];
  findings: Finding[];
  counts: {
    analyzers: number;
    exact: number;
    crossCheck: number;
    benchmark: number;
    sanity: number;
    generatedFixtures: number;
    recordingFixtures: number;
    referenceChecks: number;
  };
}

interface ManifestAnalysis {
  tool: string;
  tier: string;
}

interface ManifestFixture {
  name: string;
  kind?: string;
  analyses: ManifestAnalysis[];
}

interface Manifest {
  fixtures: ManifestFixture[];
  references?: Record<string, string>;
}

interface GoldenCheck {
  atol?: number;
  rtol?: number;
  atolSeconds?: number;
  jitterHops?: number;
  summaryKey?: string;
  value?: unknown;
  values?: unknown;
  times?: unknown;
  length?: number;
}

interface GoldenAnalysis {
  tool: string;
  tier: string;
  checks: GoldenCheck[];
}

interface Golden {
  analyses: Record<string, GoldenAnalysis>;
}

/** The `AnalyzerId` variants, read from the enum that owns them (`id.rs`). */
function readAnalyzerIds(): string[] {
  const source = readRepoFile("src-tauri/src/audio/analyzers/id.rs");
  const block = /workbench_ids!\s*\{([\s\S]*?)\n\}/.exec(source);
  if (!block) throw new Error("accuracy: could not find the AnalyzerId list in id.rs");
  const ids: string[] = [];
  for (const line of block[1].split(/\r?\n/)) {
    const match = /^\s*([A-Z][A-Za-z0-9]*)\s*,\s*$/.exec(line);
    if (match) ids.push(match[1][0].toLowerCase() + match[1].slice(1));
  }
  if (ids.length === 0) throw new Error("accuracy: the AnalyzerId list parsed empty");
  return ids;
}

/** Parse one explicit tier set out of `harness/tiers.py`. */
function parseTierSet(source: string, name: string): Set<string> {
  const block = new RegExp(`${name}\\s*=\\s*frozenset\\(\\s*\\{([\\s\\S]*?)\\}\\s*\\)`).exec(
    source,
  );
  if (!block) throw new Error(`accuracy: could not find ${name} in tiers.py`);
  const ids = new Set<string>();
  for (const match of block[1].matchAll(/"([^"]+)"/g)) ids.add(match[1]);
  if (ids.size === 0) throw new Error(`accuracy: ${name} parsed empty`);
  return ids;
}

/**
 * Parse the open findings from `FINDINGS.md`.
 *
 * Only the `## Open` section is published (`## Resolved` stays in the file for the
 * record). Each `### F-N — …` heading carries an `Analyzer` row — and, for findings
 * that reach further, an `Also affects` row — naming one or more analyzer ids in
 * backticks; the caller filters non-id tokens against the live inventory.
 */
function readFindings(): Finding[] {
  const source = readRepoFile("tests/reference/FINDINGS.md");
  const open = source
    .split(/^##\s+/m)
    .slice(1)
    .find((section) => section.split(/\r?\n/, 1)[0].trim() === "Open");
  if (open === undefined) throw new Error("accuracy: FINDINGS.md has no '## Open' section");
  const findings: Finding[] = [];
  for (const section of open.split(/^###\s+/m).slice(1)) {
    const heading = /^(F-\d+)\s*[—-]\s*(.+)$/m.exec(section);
    if (!heading) continue;
    const tools = new Set<string>();
    for (const row of section.matchAll(/^\|\s*(?:Analyzer|Also affects)\s*\|\s*(.*?)\s*\|\s*$/gm)) {
      for (const code of row[1].matchAll(/`([^`]+)`/g)) tools.add(code[1]);
    }
    findings.push({
      id: heading[1],
      title: heading[2].replace(/`/g, "").trim(),
      tools: [...tools],
    });
  }
  return findings;
}

const TIER_ORDER: Record<Tier, number> = {
  exact: 0,
  "cross-check": 1,
  benchmark: 2,
  sanity: 3,
};

/**
 * One representative invariant per sanity-tier analyzer, quoted from
 * `tests/reference/tests/test_sanity.py`. Every sanity analyzer must have an
 * entry (checked in `readAccuracy`), so a new custom model cannot ship without
 * an illustration of what its tests promise.
 */
const INVARIANT_EXAMPLES: Record<string, string> = {
  harmonicRatio:
    "Every frame lies in [0, 1], one per frame; a steady 440 Hz sine has a median above 0.7.",
  modulation:
    "An AM 10 Hz tone gives an AM peak within ±2 Hz and depth 0.5 ± 0.15; a steady sine has an empty AM spectrum.",
  noteMetrics:
    "Notes and gaps match their counts; 0 ≤ start ≤ end, durations are positive, and rmsDbRelLoudest ≤ 0.",
  rawSamples:
    "One frame per source sample: hopSize 1, times one sample period apart, values finite and bounded by the signal's amplitude.",
};

function emptyTolerance(): Tolerance {
  return { atol: 0, rtol: 0, seconds: 0, jitterHops: 0 };
}

function growTolerance(target: Tolerance, check: GoldenCheck): void {
  if ("times" in check) {
    target.seconds = Math.max(target.seconds, Number(check.atolSeconds ?? 0));
    target.jitterHops = Math.max(target.jitterHops, Number(check.jitterHops ?? 0));
    return;
  }
  if ("value" in check || "values" in check) {
    target.atol = Math.max(target.atol, Number(check.atol ?? 0));
    target.rtol = Math.max(target.rtol, Number(check.rtol ?? 0));
  }
}

function formatNumber(value: number): string {
  if (value < 1e-3) return value.toExponential(0);
  return Number(value.toPrecision(2)).toString();
}

/** Render the stored tolerances for the accuracy table (`exact` when all are zero). */
export function formatTolerance(tolerance: Tolerance): string {
  const parts: string[] = [];
  if (tolerance.atol > 0) parts.push(`±${formatNumber(tolerance.atol)}`);
  if (tolerance.rtol > 0) parts.push(`±${formatNumber(tolerance.rtol * 100)}%`);
  if (tolerance.seconds > 0) parts.push(`±${formatNumber(tolerance.seconds)} s`);
  if (tolerance.jitterHops > 0) parts.push(`±${formatNumber(tolerance.jitterHops)} hops`);
  return parts.length > 0 ? parts.join(" · ") : "exact";
}

/**
 * Read the committed M47 reference suite and assemble the accuracy table.
 *
 * Everything is derived at build time from the suite's own files — `id.rs` for the
 * live analyzer inventory, `tiers.py` for the tiering, `manifest.json` for the
 * fixtures and reference sources, and `golden/*.json` for the check counts — so the
 * published table reflects the checks the current release actually ships with.
 */
export function readAccuracy(): AccuracyReport {
  const version = readPackageVersion();
  const analyzerIds = readAnalyzerIds();

  const tiersSource = readRepoFile("tests/reference/harness/tiers.py");
  const exact = parseTierSet(tiersSource, "EXACT");
  const crossCheck = parseTierSet(tiersSource, "CROSS_CHECK");
  const benchmark = parseTierSet(tiersSource, "BENCHMARK");
  const known = new Set(analyzerIds);
  const explicitSets = [exact, crossCheck, benchmark];
  for (const set of explicitSets) {
    for (const id of set) {
      if (!known.has(id)) throw new Error(`accuracy: tiered id ${id} is not an AnalyzerId`);
      const memberships = explicitSets.filter((other) => other.has(id)).length;
      if (memberships > 1) throw new Error(`accuracy: ${id} is in two tiers`);
    }
  }
  const sanityIds = analyzerIds.filter(
    (id) => !exact.has(id) && !crossCheck.has(id) && !benchmark.has(id),
  );
  for (const id of sanityIds) {
    if (!(id in INVARIANT_EXAMPLES)) {
      throw new Error(`accuracy: sanity analyzer ${id} has no invariant example`);
    }
  }
  for (const id of Object.keys(INVARIANT_EXAMPLES)) {
    if (!sanityIds.includes(id)) {
      throw new Error(`accuracy: invariant example ${id} is not a sanity analyzer`);
    }
  }

  const manifest = JSON.parse(readRepoFile("tests/reference/manifest.json")) as Manifest;
  const references = manifest.references ?? {};
  const generated = manifest.fixtures.filter((fixture) => fixture.kind !== "recording");
  const recordings = manifest.fixtures.filter((fixture) => fixture.kind === "recording");

  const fixturesByTool = new Map<string, Set<string>>();
  const checkedTiers = new Set(["exact", "cross-check", "benchmark"]);
  for (const fixture of generated) {
    for (const entry of fixture.analyses) {
      if (!checkedTiers.has(entry.tier)) continue;
      const set = fixturesByTool.get(entry.tool) ?? new Set<string>();
      set.add(fixture.name);
      fixturesByTool.set(entry.tool, set);
    }
  }

  const checksByTool = new Map<string, number>();
  const toleranceByTool = new Map<string, Tolerance>();
  for (const file of readRepoDir("tests/reference/golden")) {
    if (!file.endsWith(".json")) continue;
    const golden = JSON.parse(
      readRepoFile(`tests/reference/golden/${file}`),
    ) as Golden;
    for (const entry of Object.values(golden.analyses)) {
      if (!checkedTiers.has(entry.tier)) continue;
      checksByTool.set(entry.tool, (checksByTool.get(entry.tool) ?? 0) + entry.checks.length);
      const tolerance = toleranceByTool.get(entry.tool) ?? emptyTolerance();
      for (const check of entry.checks) growTolerance(tolerance, check);
      toleranceByTool.set(entry.tool, tolerance);
    }
  }

  const findings = readFindings();
  const findingsByTool = new Map<string, string[]>();
  for (const finding of findings) {
    for (const tool of finding.tools) {
      if (!known.has(tool)) continue;
      const list = findingsByTool.get(tool) ?? [];
      if (!list.includes(finding.id)) list.push(finding.id);
      findingsByTool.set(tool, list);
    }
  }

  const analyzers: AnalyzerRow[] = analyzerIds.map((id) => {
    const tier: Tier = exact.has(id)
      ? "exact"
      : crossCheck.has(id)
        ? "cross-check"
        : benchmark.has(id)
          ? "benchmark"
          : "sanity";
    const sanity = tier === "sanity";
    return {
      id,
      tier,
      source: sanity ? "Invariants only (unvalidated model)" : (references[id] ?? "—"),
      tolerance: sanity ? emptyTolerance() : (toleranceByTool.get(id) ?? emptyTolerance()),
      invariant: sanity ? INVARIANT_EXAMPLES[id] : null,
      fixtures: sanity ? 0 : (fixturesByTool.get(id)?.size ?? 0),
      checks: sanity ? 0 : (checksByTool.get(id) ?? 0),
      findings: findingsByTool.get(id) ?? [],
    };
  });
  analyzers.sort(
    (a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || a.id.localeCompare(b.id),
  );

  return {
    version,
    analyzers,
    findings,
    counts: {
      analyzers: analyzers.length,
      exact: analyzers.filter((row) => row.tier === "exact").length,
      crossCheck: analyzers.filter((row) => row.tier === "cross-check").length,
      benchmark: analyzers.filter((row) => row.tier === "benchmark").length,
      sanity: analyzers.filter((row) => row.tier === "sanity").length,
      generatedFixtures: generated.length,
      recordingFixtures: recordings.length,
      referenceChecks: analyzers.reduce((sum, row) => sum + row.checks, 0),
    },
  };
}

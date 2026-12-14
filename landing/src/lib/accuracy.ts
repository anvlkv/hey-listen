import { readPackageVersion, readRepoDir, readRepoFile } from "./repo";

export type Tier = "exact" | "cross-check" | "sanity";

export interface AnalyzerRow {
  /** The analyzer's wire id (camelCase, as the CLI and MCP spell it). */
  id: string;
  tier: Tier;
  /** What the golden values were independently checked against. */
  source: string;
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
  tool: string;
}

export interface AccuracyReport {
  version: string;
  analyzers: AnalyzerRow[];
  findings: Finding[];
  counts: {
    analyzers: number;
    exact: number;
    crossCheck: number;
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

interface GoldenAnalysis {
  tool: string;
  tier: string;
  checks: unknown[];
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

/** Parse the `## F-N — …` sections of `FINDINGS.md` into findings. */
function readFindings(): Finding[] {
  const source = readRepoFile("tests/reference/FINDINGS.md");
  const findings: Finding[] = [];
  for (const section of source.split(/^##\s+/m).slice(1)) {
    const heading = /^(F-\d+)\s*[—-]\s*(.+)$/m.exec(section);
    if (!heading) continue;
    const tool = /\|\s*Analyzer\s*\|\s*`([^`]+)`\s*\|/.exec(section)?.[1] ?? "";
    findings.push({
      id: heading[1],
      title: heading[2].replace(/`/g, "").trim(),
      tool,
    });
  }
  return findings;
}

const TIER_ORDER: Record<Tier, number> = { exact: 0, "cross-check": 1, sanity: 2 };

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
  const known = new Set(analyzerIds);
  for (const id of [...exact, ...crossCheck]) {
    if (!known.has(id)) throw new Error(`accuracy: tiered id ${id} is not an AnalyzerId`);
    if (exact.has(id) && crossCheck.has(id)) throw new Error(`accuracy: ${id} is in two tiers`);
  }

  const manifest = JSON.parse(readRepoFile("tests/reference/manifest.json")) as Manifest;
  const references = manifest.references ?? {};
  const generated = manifest.fixtures.filter((fixture) => fixture.kind !== "recording");
  const recordings = manifest.fixtures.filter((fixture) => fixture.kind === "recording");

  const fixturesByTool = new Map<string, Set<string>>();
  for (const fixture of generated) {
    for (const entry of fixture.analyses) {
      if (entry.tier !== "exact" && entry.tier !== "cross-check") continue;
      const set = fixturesByTool.get(entry.tool) ?? new Set<string>();
      set.add(fixture.name);
      fixturesByTool.set(entry.tool, set);
    }
  }

  const checksByTool = new Map<string, number>();
  for (const file of readRepoDir("tests/reference/golden")) {
    if (!file.endsWith(".json")) continue;
    const golden = JSON.parse(
      readRepoFile(`tests/reference/golden/${file}`),
    ) as Golden;
    for (const entry of Object.values(golden.analyses)) {
      if (entry.tier !== "exact" && entry.tier !== "cross-check") continue;
      checksByTool.set(entry.tool, (checksByTool.get(entry.tool) ?? 0) + entry.checks.length);
    }
  }

  const findings = readFindings();
  const findingsByTool = new Map<string, string[]>();
  for (const finding of findings) {
    if (!finding.tool) continue;
    const list = findingsByTool.get(finding.tool) ?? [];
    list.push(finding.id);
    findingsByTool.set(finding.tool, list);
  }

  const analyzers: AnalyzerRow[] = analyzerIds.map((id) => {
    const tier: Tier = exact.has(id) ? "exact" : crossCheck.has(id) ? "cross-check" : "sanity";
    const sanity = tier === "sanity";
    return {
      id,
      tier,
      source: sanity ? "Invariants only (unvalidated model)" : (references[id] ?? "—"),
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
      sanity: analyzers.filter((row) => row.tier === "sanity").length,
      generatedFixtures: generated.length,
      recordingFixtures: recordings.length,
      referenceChecks: analyzers.reduce((sum, row) => sum + row.checks, 0),
    },
  };
}

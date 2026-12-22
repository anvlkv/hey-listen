#!/usr/bin/env node
/**
 * Shape gate for `docs/development/000_roadmap.md`, run by `.husky/pre-push` and
 * `npm run check:roadmap`.
 *
 * The roadmap is an index, not prose: every milestone heading (`##` or `###`) is
 * followed by exactly one description line of at most MAX_DESCRIPTION characters.
 * No other prose paragraphs are allowed. Markdown links are allowed only when
 * they point at an existing design note under `docs/development/`.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = path.join(ROOT, "docs", "development");
const ROADMAP = path.join(DOCS, "000_roadmap.md");
const MAX_DESCRIPTION = 120;

const LINK = /\[([^\]]+)\]\(([^)]+)\)/g;
const MILESTONE_HEADING = /^(#{2,3})\s+(.+)$/;

const problems = [];
const source = readFileSync(ROADMAP, "utf8");
const lines = source.split(/\r?\n/);

/** Check every markdown link on a line resolves to a design note in docs/development. */
function checkLinks(text, lineNumber) {
  for (const match of text.matchAll(LINK)) {
    const target = match[2].trim();
    if (/^[a-z]+:/i.test(target) || target.startsWith("/") || target.startsWith("#")) {
      problems.push(
        `${lineNumber}: link "${target}" must be a relative design note in docs/development/`,
      );
      continue;
    }
    const resolved = path.resolve(DOCS, target.split("#")[0]);
    if (path.extname(resolved) !== ".md" || !existsSync(resolved)) {
      problems.push(`${lineNumber}: link "${target}" does not resolve to a design note`);
    }
  }
}

let currentHeading = null;
let expectingDescription = false;
let sawMilestone = false;

for (let i = 0; i < lines.length; i += 1) {
  const lineNumber = i + 1;
  const line = lines[i];
  const trimmed = line.trim();

  checkLinks(line, lineNumber);

  const heading = MILESTONE_HEADING.exec(line);
  if (heading) {
    if (expectingDescription && currentHeading) {
      problems.push(`${currentHeading}: missing a one-line description`);
    }
    currentHeading = `${lineNumber}: ${trimmed}`;
    expectingDescription = true;
    sawMilestone = true;
    continue;
  }

  if (/^#\s+/.test(line)) continue;

  if (expectingDescription) {
    if (!trimmed) continue;
    expectingDescription = false;
    if (line.length > MAX_DESCRIPTION) {
      problems.push(
        `${lineNumber}: description is ${line.length} chars (limit ${MAX_DESCRIPTION})`,
      );
    }
    continue;
  }

  if (!trimmed) continue;

  // Anything else after a milestone's description is long prose or a stray block.
  if (sawMilestone) {
    problems.push(
      `${lineNumber}: unexpected prose outside a one-line description: "${trimmed.slice(0, 60)}"`,
    );
  }
}

if (expectingDescription && currentHeading) {
  problems.push(`${currentHeading}: missing a one-line description`);
}

if (!sawMilestone) {
  problems.push("no milestone headings found");
}

if (problems.length > 0) {
  console.error(`\nRoadmap shape check failed (${ROADMAP}):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error(
    `\nEvery milestone heading needs exactly one description line (<=${MAX_DESCRIPTION} chars).`,
  );
  console.error("Links are allowed only to existing design notes in docs/development/.\n");
  process.exit(1);
}

console.log(`Roadmap shape check passed (${lines.length} lines).`);

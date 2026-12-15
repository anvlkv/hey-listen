#!/usr/bin/env node
/**
 * The landing's i18n gate (M44.D), run by `npm run check:landing`.
 *
 * Three surfaces must agree, so this fails the build when they do not:
 *
 * - every `UiKey` exists in every `src/i18n/ui/*.json` dictionary, with no extras;
 * - every manual chapter slug exists in every `docs/manual/{locale}/` tree, with the
 *   same front-matter `slug` (the agent reference under `en/audio-analysis/` is
 *   English-only and is not compared);
 * - the two copies of `locales.ts` are byte-identical.
 */

import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { locales } from "../src/i18n/locales.ts";

const LANDING = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ROOT = path.resolve(LANDING, "..");
const LOCALES = [...locales];

/** Dotted paths of every leaf in an object. */
function leaves(value, prefix = "") {
  return Object.entries(value).flatMap(([key, child]) => {
    const name = prefix ? `${prefix}.${key}` : key;
    return child && typeof child === "object" ? leaves(child, name) : [name];
  });
}

const problems = [];

function dictKeys(locale) {
  const file = path.join(LANDING, "src", "i18n", "ui", `${locale}.json`);
  return new Set(leaves(JSON.parse(readFileSync(file, "utf8"))));
}

const enKeys = dictKeys("en");
for (const locale of LOCALES) {
  const keys = dictKeys(locale);
  for (const key of enKeys) {
    if (!keys.has(key)) problems.push(`ui: ${locale} is missing "${key}"`);
  }
  for (const key of keys) {
    if (!enKeys.has(key)) problems.push(`ui: ${locale} has an extra "${key}"`);
  }
}

/** The top-level chapter files of a locale tree, by front-matter slug. */
function chapters(locale) {
  const dir = path.join(ROOT, "docs", "manual", locale);
  const entries = readdirSync(dir).filter((file) => file.endsWith(".md"));
  return new Map(
    entries.map((file) => {
      const source = readFileSync(path.join(dir, file), "utf8");
      const frontMatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)?.[1] ?? "";
      const slug = /^slug:\s*(.+)$/m.exec(frontMatter)?.[1]?.trim();
      const fmLocale = /^locale:\s*(.+)$/m.exec(frontMatter)?.[1]?.trim();
      const status = /^status:\s*(.+)$/m.exec(frontMatter)?.[1]?.trim();
      if (!slug || !fmLocale || !status) {
        problems.push(`manual: ${locale}/${file} is missing slug/locale/status front matter`);
      } else if (fmLocale !== locale) {
        problems.push(`manual: ${locale}/${file} declares locale "${fmLocale}"`);
      }
      return [file, { slug, status }];
    }),
  );
}

const trees = Object.fromEntries(LOCALES.map((locale) => [locale, chapters(locale)]));
const enFiles = [...trees.en.keys()].sort();

for (const file of enFiles) {
  for (const locale of LOCALES) {
    if (!trees[locale].has(file)) {
      problems.push(`manual: ${locale}/${file} is missing`);
      continue;
    }
    const reference = trees.en.get(file).slug;
    if (trees[locale].get(file).slug !== reference) {
      problems.push(
        `manual: ${locale}/${file} slug "${trees[locale].get(file).slug}" != en "${reference}"`,
      );
    }
  }
}

for (const locale of LOCALES) {
  for (const file of trees[locale].keys()) {
    if (!enFiles.includes(file)) problems.push(`manual: ${locale}/${file} has no English source`);
  }
  const expected = locale === "en" ? "source" : "machine-translated";
  for (const [file, entry] of trees[locale]) {
    if (entry.status && entry.status !== expected) {
      problems.push(`manual: ${locale}/${file} status "${entry.status}" != "${expected}"`);
    }
  }
}

const shared = readFileSync(path.join(ROOT, "src", "lib", "locales.ts"));
const copy = readFileSync(path.join(LANDING, "src", "i18n", "locales.ts"));
if (!shared.equals(copy)) {
  problems.push("locales: src/lib/locales.ts and landing/src/i18n/locales.ts differ");
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`check:landing: ${problem}`);
  process.exit(1);
}

console.log(
  `i18n: ${enKeys.size} UI keys in ${LOCALES.length} locales, ${enFiles.length} manual chapters per locale, locales.ts identical`,
);

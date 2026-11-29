/**
 * The frontend translation catalogues, one file per **surface** (not per component).
 *
 * `index.ts` builds the i18next resources from here and the locale test walks every
 * namespace, so a key added to one locale but not the others fails a test rather than
 * rendering a raw key. English is the source language: its catalogue is the prose the
 * UI restates nowhere else. Rust-owned display data (menu items, `Section`, analyzer
 * `title`/`description`, option `label`/`help`, node `label`) lives in
 * `src-tauri/locales/`, never here.
 */
import type { AppLocale } from "../lib/locales";
import annotationsEn from "./locales/en/annotations.json";
import analyzersEn from "./locales/en/analyzers.json";
import compareEn from "./locales/en/compare.json";
import errorsEn from "./locales/en/errors.json";
import graphsEn from "./locales/en/graphs.json";
import projectsEn from "./locales/en/projects.json";
import shellEn from "./locales/en/shell.json";
import annotationsRu from "./locales/ru/annotations.json";
import analyzersRu from "./locales/ru/analyzers.json";
import compareRu from "./locales/ru/compare.json";
import errorsRu from "./locales/ru/errors.json";
import graphsRu from "./locales/ru/graphs.json";
import projectsRu from "./locales/ru/projects.json";
import shellRu from "./locales/ru/shell.json";
import annotationsZh from "./locales/zh-CN/annotations.json";
import analyzersZh from "./locales/zh-CN/analyzers.json";
import compareZh from "./locales/zh-CN/compare.json";
import errorsZh from "./locales/zh-CN/errors.json";
import graphsZh from "./locales/zh-CN/graphs.json";
import projectsZh from "./locales/zh-CN/projects.json";
import shellZh from "./locales/zh-CN/shell.json";

/** Every namespace, in the order `index.ts` registers them. */
export const namespaces = [
  "shell",
  "analyzers",
  "graphs",
  "compare",
  "annotations",
  "projects",
  "errors",
] as const;

export type Namespace = (typeof namespaces)[number];

/** One locale's catalogues, keyed by namespace. A catalogue nests plain strings. */
export type Catalogue = { readonly [key: string]: string | Catalogue };

export type LocaleCatalogues = Record<Namespace, Catalogue>;

export const catalogues: Record<AppLocale, LocaleCatalogues> = {
  en: {
    shell: shellEn,
    analyzers: analyzersEn,
    graphs: graphsEn,
    compare: compareEn,
    annotations: annotationsEn,
    projects: projectsEn,
    errors: errorsEn,
  },
  ru: {
    shell: shellRu,
    analyzers: analyzersRu,
    graphs: graphsRu,
    compare: compareRu,
    annotations: annotationsRu,
    projects: projectsRu,
    errors: errorsRu,
  },
  "zh-CN": {
    shell: shellZh,
    analyzers: analyzersZh,
    graphs: graphsZh,
    compare: compareZh,
    annotations: annotationsZh,
    projects: projectsZh,
    errors: errorsZh,
  },
};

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
import shellEn from "./locales/en/shell.json";
import analyzersEn from "./locales/en/analyzers.json";
import graphsEn from "./locales/en/graphs.json";
import compareEn from "./locales/en/compare.json";
import annotationsEn from "./locales/en/annotations.json";
import projectsEn from "./locales/en/projects.json";
import errorsEn from "./locales/en/errors.json";
import shellJa from "./locales/ja/shell.json";
import analyzersJa from "./locales/ja/analyzers.json";
import graphsJa from "./locales/ja/graphs.json";
import compareJa from "./locales/ja/compare.json";
import annotationsJa from "./locales/ja/annotations.json";
import projectsJa from "./locales/ja/projects.json";
import errorsJa from "./locales/ja/errors.json";
import shellDe from "./locales/de/shell.json";
import analyzersDe from "./locales/de/analyzers.json";
import graphsDe from "./locales/de/graphs.json";
import compareDe from "./locales/de/compare.json";
import annotationsDe from "./locales/de/annotations.json";
import projectsDe from "./locales/de/projects.json";
import errorsDe from "./locales/de/errors.json";
import shellZh from "./locales/zh-CN/shell.json";
import analyzersZh from "./locales/zh-CN/analyzers.json";
import graphsZh from "./locales/zh-CN/graphs.json";
import compareZh from "./locales/zh-CN/compare.json";
import annotationsZh from "./locales/zh-CN/annotations.json";
import projectsZh from "./locales/zh-CN/projects.json";
import errorsZh from "./locales/zh-CN/errors.json";
import shellEs from "./locales/es/shell.json";
import analyzersEs from "./locales/es/analyzers.json";
import graphsEs from "./locales/es/graphs.json";
import compareEs from "./locales/es/compare.json";
import annotationsEs from "./locales/es/annotations.json";
import projectsEs from "./locales/es/projects.json";
import errorsEs from "./locales/es/errors.json";
import shellFr from "./locales/fr/shell.json";
import analyzersFr from "./locales/fr/analyzers.json";
import graphsFr from "./locales/fr/graphs.json";
import compareFr from "./locales/fr/compare.json";
import annotationsFr from "./locales/fr/annotations.json";
import projectsFr from "./locales/fr/projects.json";
import errorsFr from "./locales/fr/errors.json";
import shellPtBr from "./locales/pt-BR/shell.json";
import analyzersPtBr from "./locales/pt-BR/analyzers.json";
import graphsPtBr from "./locales/pt-BR/graphs.json";
import comparePtBr from "./locales/pt-BR/compare.json";
import annotationsPtBr from "./locales/pt-BR/annotations.json";
import projectsPtBr from "./locales/pt-BR/projects.json";
import errorsPtBr from "./locales/pt-BR/errors.json";
import shellKo from "./locales/ko/shell.json";
import analyzersKo from "./locales/ko/analyzers.json";
import graphsKo from "./locales/ko/graphs.json";
import compareKo from "./locales/ko/compare.json";
import annotationsKo from "./locales/ko/annotations.json";
import projectsKo from "./locales/ko/projects.json";
import errorsKo from "./locales/ko/errors.json";
import shellRu from "./locales/ru/shell.json";
import analyzersRu from "./locales/ru/analyzers.json";
import graphsRu from "./locales/ru/graphs.json";
import compareRu from "./locales/ru/compare.json";
import annotationsRu from "./locales/ru/annotations.json";
import projectsRu from "./locales/ru/projects.json";
import errorsRu from "./locales/ru/errors.json";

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
  ja: {
    shell: shellJa,
    analyzers: analyzersJa,
    graphs: graphsJa,
    compare: compareJa,
    annotations: annotationsJa,
    projects: projectsJa,
    errors: errorsJa,
  },
  de: {
    shell: shellDe,
    analyzers: analyzersDe,
    graphs: graphsDe,
    compare: compareDe,
    annotations: annotationsDe,
    projects: projectsDe,
    errors: errorsDe,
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
  es: {
    shell: shellEs,
    analyzers: analyzersEs,
    graphs: graphsEs,
    compare: compareEs,
    annotations: annotationsEs,
    projects: projectsEs,
    errors: errorsEs,
  },
  fr: {
    shell: shellFr,
    analyzers: analyzersFr,
    graphs: graphsFr,
    compare: compareFr,
    annotations: annotationsFr,
    projects: projectsFr,
    errors: errorsFr,
  },
  "pt-BR": {
    shell: shellPtBr,
    analyzers: analyzersPtBr,
    graphs: graphsPtBr,
    compare: comparePtBr,
    annotations: annotationsPtBr,
    projects: projectsPtBr,
    errors: errorsPtBr,
  },
  ko: {
    shell: shellKo,
    analyzers: analyzersKo,
    graphs: graphsKo,
    compare: compareKo,
    annotations: annotationsKo,
    projects: projectsKo,
    errors: errorsKo,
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
};

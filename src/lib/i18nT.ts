/**
 * Namespace-bound translators (M44.C).
 *
 * `useTranslation(ns)` from `solid-i18next` uses `ns` only to **load** the namespace; the
 * returned `t` still resolves against the i18next instance's `defaultNS` (here `shell`).
 * `useNsT` wraps it so every call carries its own `ns`, and stays reactive because it
 * delegates to the hook's `t` on each call. M44.B's `useAnalyzerT` is now a thin alias.
 *
 * `translate` is the same lookup without a component: stores, command getters, canvas
 * painters and other module-level helpers. It reads a revision signal that
 * `i18next.languageChanged` bumps, so a call inside a memo or JSX re-runs after a switch.
 */
import i18next, { type TFunction } from "i18next";
import { createSignal } from "solid-js";
import { useTranslation } from "solid-i18next";
import type { Namespace } from "../i18n/catalogues";

/** A translator whose keys resolve in one namespace. */
export type Translate = (key: string, options?: Record<string, unknown>) => string;

/** Bumped whenever i18next changes language, so `translate` is tracked where it matters.
 *  Exported for imperative re-labellers (the Workbench tab titles) that must re-run when
 *  the language changes. */
const [languageRevision, setLanguageRevision] = createSignal(0);
export { languageRevision };
i18next.on("languageChanged", () => setLanguageRevision((revision) => revision + 1));

/** A translator whose keys resolve in `namespace`, reactive to a language change. */
export function useNsT(namespace: Namespace): Translate {
  const [t] = useTranslation(namespace);
  const translate = t as TFunction;
  return (key, options) => translate(key, { ns: namespace, ...(options ?? {}) });
}

/** A one-off translation in `namespace` — for code with no component to hook into. */
export function translate(
  namespace: Namespace,
  key: string,
  options?: Record<string, unknown>,
): string {
  languageRevision();
  return i18next.t(key, { ns: namespace, ...(options ?? {}) });
}

/**
 * A translator bound to the `analyzers` namespace (M44.B).
 *
 * Kept as the name M44.B's call sites import; the implementation is the general
 * [`useNsT`](./i18nT.ts) so every namespace resolves its own keys despite i18next's
 * shared `defaultNS`.
 */
import { useNsT, type Translate } from "./i18nT";

/** A translator whose keys resolve in the `analyzers` namespace. */
export type AnalyzerTranslate = Translate;

export function useAnalyzerT(): AnalyzerTranslate {
  return useNsT("analyzers");
}

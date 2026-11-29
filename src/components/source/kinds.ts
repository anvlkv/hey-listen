import type { SourceChoice } from "../../state/capture";

/**
 * The source kinds the picker offers (the synth renders from the Sources rail). Only the
 * ids live here; their labels are the `projects.kinds.<id>` i18next keys.
 */
export const SOURCE_KINDS: SourceChoice[] = ["file", "mic", "system", "process", "mix", "synth"];

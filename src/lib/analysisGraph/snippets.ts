import type { Axis } from "../../bindings/Axis";
import type { Family } from "../../bindings/Family";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";

/**
 * Built-in Rhai node examples (M48.E-d2a): each is a complete `rhai` node payload
 * (`script`, declared `inputs`, typed `outputs`) that the palette can drop as a
 * pre-filled node. They follow the restricted subset in `.agents/skills/rhai`.
 */

export interface RhaiSnippet {
  /** Stable palette id, unique within the code group. */
  id: string;
  label: string;
  hint: string;
  script: string;
  inputs: string[];
  outputs: Record<string, { family: Family; axis: Axis }>;
}

export const RHAI_SNIPPETS: RhaiSnippet[] = [
  {
    id: "spectrum-sum",
    label: "Sum a spectrum",
    hint: "Sum the magnitude bins of a spectrum input into one scalar.",
    script: `fn main(spec) {
  let total = 0.0;
  for value in spec.magDb {
    total += value;
  }
  total
}`,
    inputs: ["spec"],
    outputs: { total: { family: "scalar", axis: "scalar" } },
  },
  {
    id: "series-mean",
    label: "Mean of a series",
    hint: "Average the values of a series input into one scalar.",
    script: `fn main(series) {
  let values = series;
  if type_of(series) == "map" {
    values = series.values;
  }
  let total = 0.0;
  let count = 0;
  for value in values {
    if value != () {
      total += value;
      count += 1;
    }
  }
  if count == 0 { 0.0 } else { total / count }
}`,
    inputs: ["series"],
    outputs: { mean: { family: "scalar", axis: "scalar" } },
  },
  {
    id: "notes-loudest",
    label: "Keep the loudest 5 notes",
    hint: "Sort detected notes by RMS level and keep the loudest five.",
    script: `fn main(notes) {
  let sorted = [];
  for note in notes {
    sorted.push(note);
  }
  let n = sorted.len();
  for i in 0..n {
    for j in 0..(n - i - 1) {
      if sorted[j].rmsDb < sorted[j + 1].rmsDb {
        let held = sorted[j];
        sorted[j] = sorted[j + 1];
        sorted[j + 1] = held;
      }
    }
  }
  let kept = [];
  let limit = if n < 5 { n } else { 5 };
  for i in 0..limit {
    kept.push(sorted[i]);
  }
  kept
}`,
    inputs: ["notes"],
    outputs: { loudest: { family: "notes", axis: "time" } },
  },
];

/** The payload a plain dropped `rhai` node starts with (never an empty script). */
export const RHAI_DEFAULT_SNIPPET: RhaiSnippet = RHAI_SNIPPETS[0];

function edgeTypeJson(edgeType: { family: Family; axis: Axis }): JsonValue {
  return { family: edgeType.family, axis: edgeType.axis };
}

/** A snippet's keyed node params (`script` + `inputs` + `outputs`), copied fresh. */
export function rhaiSnippetParams(snippet: RhaiSnippet): Record<string, JsonValue> {
  return {
    script: snippet.script,
    inputs: [...snippet.inputs],
    outputs: Object.fromEntries(
      Object.entries(snippet.outputs).map(([name, edgeType]) => [name, edgeTypeJson(edgeType)]),
    ),
  };
}

/** The default params for a newly added `rhai` node (one example snippet). */
export function rhaiDefaultParams(): Record<string, JsonValue> {
  return rhaiSnippetParams(RHAI_DEFAULT_SNIPPET);
}

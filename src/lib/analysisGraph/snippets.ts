import type { Axis } from "../../bindings/Axis";
import type { Family } from "../../bindings/Family";
import type { JsonValue } from "../../bindings/serde_json/JsonValue";

/**
 * Built-in Rhai node examples (M48.E/M48.L): each is a complete `rhai` node payload
 * (`script`, declared `inputs`, typed `outputs`) that the palette can drop as a
 * pre-filled node, grouped by category. The plain empty node is the kind's own default
 * (`RHAI_BLANK_SNIPPET`); the examples follow it.
 */

export interface RhaiSnippet {
  /** Stable palette id, unique within the code palette. */
  id: string;
  /** Palette group the snippet belongs to. */
  category: string;
  label: string;
  hint: string;
  script: string;
  inputs: string[];
  outputs: Record<string, { family: Family; axis: Axis }>;
}

/** The plain empty node a freshly added `rhai` kind starts with. */
const RHAI_BLANK_SNIPPET: RhaiSnippet = {
  id: "blank",
  category: "Basics",
  label: "Rhai code",
  hint: "A sandboxed Rhai transform; start from an empty script and declare ports.",
  script: `fn main() {
  0.0
}`,
  inputs: [],
  outputs: { out: { family: "scalar", axis: "scalar" } },
};

const SERIES_VALUES_NOTE = "Expects a series input (a map with `values` or a plain array).";

/** The transform the default analysis example starts with (`spectrum → rhai → viz:spectrum`). */
export const RHAI_SEED_SNIPPET: RhaiSnippet = {
  id: "spectrum-gain",
  category: "Reshape",
  label: "Boost a spectrum",
  hint: "Add 3 dB to every magnitude bin of a spectrum input.",
  script: `fn main(spec) {
  let mag = [];
  for value in spec.magDb {
    mag.push(value + 3.0);
  }
  #{ freqs: spec.freqs, magDb: mag }
}`,
  inputs: ["spec"],
  outputs: { out: { family: "spectrum", axis: "frequency" } },
};

export const RHAI_SNIPPETS: RhaiSnippet[] = [
  {
    id: "print-value",
    category: "Basics",
    label: "Print a value",
    hint: "Write a message to the console (shown in the code tab and on the node).",
    script: `fn main() {
  print("hello from Rhai");
  1.0
}`,
    inputs: [],
    outputs: { out: { family: "scalar", axis: "scalar" } },
  },
  {
    id: "spectrum-sum",
    category: "Math",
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
    id: "spectrum-peak",
    category: "Math",
    label: "Peak frequency",
    hint: "Find the frequency of the strongest bin in a spectrum.",
    script: `fn main(spec) {
  let best = -1.0e30;
  let best_index = 0;
  let index = 0;
  for value in spec.magDb {
    if value > best {
      best = value;
      best_index = index;
    }
    index += 1;
  }
  if spec.freqs.len() == 0 { 0.0 } else { spec.freqs[best_index] }
}`,
    inputs: ["spec"],
    outputs: { peakHz: { family: "scalar", axis: "scalar" } },
  },
  RHAI_SEED_SNIPPET,
  {
    id: "series-mean",
    category: "Math",
    label: "Mean of a series",
    hint: `${SERIES_VALUES_NOTE} Average the non-gap values into one scalar.`,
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
    id: "series-max",
    category: "Math",
    label: "Max of a series",
    hint: `${SERIES_VALUES_NOTE} Return the largest non-gap value.`,
    script: `fn main(series) {
  let values = series;
  if type_of(series) == "map" {
    values = series.values;
  }
  let best = -1.0e30;
  for value in values {
    if value != () && value > best {
      best = value;
    }
  }
  best
}`,
    inputs: ["series"],
    outputs: { max: { family: "scalar", axis: "scalar" } },
  },
  {
    id: "series-normalize",
    category: "Reshape",
    label: "Normalize a series 0..1",
    hint: `${SERIES_VALUES_NOTE} Rescale values into 0..1 (gaps stay gaps).`,
    script: `fn main(series) {
  let values = series;
  if type_of(series) == "map" {
    values = series.values;
  }
  let lo = 1.0e30;
  let hi = -1.0e30;
  for value in values {
    if value != () {
      if value < lo { lo = value; }
      if value > hi { hi = value; }
    }
  }
  let span = hi - lo;
  let out = [];
  for value in values {
    if value == () {
      out.push(());
    } else if span == 0.0 {
      out.push(0.0);
    } else {
      out.push((value - lo) / span);
    }
  }
  out
}`,
    inputs: ["series"],
    outputs: { values: { family: "series", axis: "time" } },
  },
  {
    id: "series-moving-average",
    category: "Scientific",
    label: "Moving average",
    hint: `${SERIES_VALUES_NOTE} Smooth with a 5-point moving mean (rhai-sci).`,
    script: `fn main(series) {
  let values = series;
  if type_of(series) == "map" {
    values = series.values;
  }
  movmean(values, 5)
}`,
    inputs: ["series"],
    outputs: { values: { family: "series", axis: "time" } },
  },
  {
    id: "series-rms",
    category: "Scientific",
    label: "RMS of a series",
    hint: `${SERIES_VALUES_NOTE} Root-mean-square via the bundled rhai-sci package.`,
    script: `fn main(series) {
  let values = series;
  if type_of(series) == "map" {
    values = series.values;
  }
  rms(values)
}`,
    inputs: ["series"],
    outputs: { rms: { family: "scalar", axis: "scalar" } },
  },
  {
    id: "notes-loudest",
    category: "Events",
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
  {
    id: "notes-count",
    category: "Events",
    label: "Count notes",
    hint: "Count the detected note records.",
    script: `fn main(notes) {
  let count = 0;
  for note in notes {
    count += 1;
  }
  count + 0.0
}`,
    inputs: ["notes"],
    outputs: { count: { family: "scalar", axis: "scalar" } },
  },
  {
    id: "random-scalar",
    category: "Random",
    label: "Random value 0..1",
    hint: "A uniform random number in [0, 1) from the bundled rhai-rand package.",
    script: `fn main() {
  rand_float()
}`,
    inputs: [],
    outputs: { value: { family: "scalar", axis: "scalar" } },
  },
];

/** The categories the snippet palette groups by, in display order. */
export const RHAI_SNIPPET_CATEGORIES = [
  "Basics",
  "Math",
  "Reshape",
  "Events",
  "Scientific",
  "Random",
];

/** The payload a plain dropped `rhai` node starts with (an empty script). */
export const RHAI_DEFAULT_SNIPPET: RhaiSnippet = RHAI_BLANK_SNIPPET;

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

/** The default params for a newly added `rhai` node (the empty template). */
export function rhaiDefaultParams(): Record<string, JsonValue> {
  return rhaiSnippetParams(RHAI_DEFAULT_SNIPPET);
}

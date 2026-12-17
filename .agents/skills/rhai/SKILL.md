---
name: rhai
description: Author a Hey Listen Rhai code node (M48) — the restricted sandbox subset, the exact script/inputs/outputs params schema, the fn entry signature and return rules, the sandbox limits, and the Family/Axis output shapes. Load when writing, reviewing, or debugging a Rhai node in an analysis graph.
---

# Writing a Hey Listen Rhai node

A `kind: "rhai"` node is a **sandboxed transform** in an analysis graph. Rhai is the
glue tier: analyzers do the DSP; a Rhai script filters, reshapes, reroutes and derives
scalars from their outputs. This skill documents the **restricted subset** the node
allows — not the whole Rhai language.

## Node params (exact schema)

A `rhai` node carries exactly three keys. Any other key is rejected.

```jsonc
{
  "id": "total",
  "kind": "rhai",
  "params": {
    "script": "fn main(spec) { let total = 0.0; for v in spec.magDb { total += v; } total }",
    "inputs": ["spec"],
    "outputs": {
      "total": { "family": "scalar", "axis": "scalar" }
    }
  }
}
```

- **`script`** (required unless `scriptFile` is set) — inline Rhai source.
- **`scriptFile`** — path to a `.rhai` file instead of inline `script` (mutually exclusive
  with `script`). A relative path resolves against the project directory.
- **`inputs`** (optional, default `[]`) — ordered array of unique non-empty port names.
  Incoming edges feed the function's parameters **positionally** in this order; the
  parameter names in the script are yours to choose. An unconnected input port arrives
  as Rhai unit `()` (JSON `null`). Port index `toPort` is the index in this array.
- **`outputs`** (required, non-empty object) — port name → edge type
  `{ "family": "<family>", "axis": "<axis>" }` (see Families and axes).
  Output port indices (`fromPort`) follow the JSON object's **alphabetical key order**
  (`serde_json`'s `BTreeMap`), not the order you wrote them.

## Entry function

- Define **one** entry function: `fn main` if present, otherwise the script's only `fn`.
  Helper `fn`s are allowed only when the entry is named `main`; multiple `fn`s without
  `main` is a compile error.
- Its arity must equal `inputs.len()` (checked at compile time, before any analysis).
- It takes one parameter per declared input, in `inputs` order.

## Return value

- **One output port:** return the value directly.
- **Two or more output ports:** return a Rhai map keyed by the output port names
  (`#{ a: ..., b: ... }`). A missing key is an error; extra keys are ignored.

Each returned value is checked **structurally** against its declared `Family`; a
mismatch is a `RhaiOutput` error. `Axis` is declared metadata only (a plain JSON value
has no axis), so it is not checked at runtime.

## Families and axes

`Family` (lowercase strings):

| Family | Accepted return shape |
| --- | --- |
| `scalar` | a number, or a flat map of scalar leaves (number / bool / string / null) |
| `series` | an array of numbers/null, or a map with a numeric `values` array |
| `spectrum` | a numeric array, or a map with `freqs` **and** `magDb` arrays |
| `matrix` | a map with a `values` array, or a **non-empty** array of numeric rows |
| `spectrogram` | a map with a `magDb` or `values` array, or a non-empty array of numeric rows |
| `events` / `notes` | an array, or a map with at least one array field |

`Axis` (lowercase strings): `time`, `frequency`, `band`, `channel`, `bin`, `index`,
`scalar`. Pick the axis that describes the dimension; only the family shape is enforced.

## Input values

Upstream JSON crosses into Rhai as plain Rhai maps and arrays:
objects → map, arrays → array, strings → string, numbers → integer when exact else
float, `null` → unit `()`. Some notes:

- A shaped analyzer result is a plain map — e.g. a `spectrum` with `includeData: true`
  arrives as `{ freqs: [...], magDb: [...] }`. To keep it small, set `maxPoints` on the
  upstream analyzer.
- A `summaryOnly` analyzer feeds the canonical summary map:
  `{ tool, label, text, items, values }` — read numbers from `values.<key>`.
- An upstream Rhai node feeds the selected port's value.

## Sandbox and limits

The engine is shared, immutable, and hardened. Exceeding a bound is a `Rhai` runtime
error (it terminates; it does not hang):

- `import` and `eval` are disabled — there is no module loading or dynamic evaluation.
- No host functions are registered: calling `read_file(...)` etc. is a runtime
  "function not found" error.
- `print` / `debug` are captured into a bounded console (256 lines, 1 KiB each) and
  returned with the run envelope — shown in the code tab's console and on the node.
- Limits: **1,000,000 operations**, expression depth **64**, call depth **64**,
  string size **1 MiB**, array length **1,000,000**, map size **100,000**.
- Non-finite floats (`NaN`, `inf`) cannot be returned; reject/guard divisions.

## Bundled packages

The engine registers two Rhai ecosystem packages in addition to the language core:

- **rhai-sci** — statistics and linear algebra: `mean`, `median`, `std`, `variance`,
  `rms`, `sum`, `min`, `max`, `argmin`, `argmax`, `diff`, `cumsum`, `cumprod`, `trapz`,
  `interp1`, `linspace`, `movmean`, `movmedian`, `movmax`, `movmin`, `movstd`, `prctile`,
  `regress`, `inv`, `qr`, `svd`, `mtimes`, `dot`, `transpose`, `eye`, `ones`, `zeros`, …
  (the file-reading `read_matrix` is **not** enabled — there is no filesystem access).
- **rhai-rand** — randomness: `rand()`, `rand_int`-style ranges (`rand(1..=6)`),
  `rand_float()`, `rand_bool()`, array `shuffle()` and `sample()`.

## Trimmed cheatsheet

```rhai
// Values
let n = 0;            // integer
let total = 0.0;      // float — start accumulators as float
let s = "peak";
let a = [1, 2, 3];    // array, 0-indexed: a[0], a.len(), a.push(4)
let m = #{ peak: 440.0, count: 3 }; // map: m.peak or m["peak"]
let u = ();           // unit (JSON null)

// Control flow
if n < 3 { n += 1; } else { n = 0; }
while n > 0 { n -= 1; }
for item in a { total += item; }
for (item, i) in a { /* value, index */ }  // Rhai yields the element first, the index second

// Functions (helpers only when an entry is named `main`)
fn clamp(x, lo, hi) { if x < lo { lo } else if x > hi { hi } else { x } }

// Strings and math
let label = `peak ${m.peak} Hz`;
let d = a.len();      // count
let mean = total / d; // guard d == 0
```

Operators: `+ - * / %`, comparisons `== != < <= > >=`, booleans `&& || !`.
Watch integer vs float input: JSON integers arrive as integers, so `0.0` accumulators
keep sums floating point.

## Worked example: spectrum → scalar

Graph: a `spectrum` analyzer node (`includeData: true`, `maxPoints: 32`) edge
`fromPort: 0` → a Rhai node `toPort: 0`.

```jsonc
{
  "script": "fn main(spec) { let total = 0.0; for value in spec.magDb { total += value; } total }",
  "inputs": ["spec"],
  "outputs": { "total": { "family": "scalar", "axis": "scalar" } }
}
```

`spec.magDb` is the shaped magnitude array; the single output returns a number, which
matches the declared `scalar` family.

## Errors you may see

- `Rhai` — parse/compile error, bad `rhai` params, entry/arity mismatch, a disabled
  symbol (`import`/`eval`), an unknown host function, or a limit exceeded.
- `RhaiOutput` — the returned shape does not match the declared `Family`, a multi-output
  map is missing a declared key, or a value cannot be converted to JSON.

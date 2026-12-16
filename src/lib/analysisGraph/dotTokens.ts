/**
 * The lexical layer for the analysis-graph DOT interchange (M48.E-d2b).
 *
 * Mirrors the canonical text form the core owns (`audio/analysis_graph/dot/`):
 * quoted strings with `\n`/`\r`/`\t`/`\"`/`\uXXXX` escapes, bare identifiers and
 * numerals, record labels, and `id:port` edge endpoints. The frontend needs it only
 * because the app bridge parses/emits analysis DOT without a dedicated Tauri command
 * (see `state/mcp/graphArgs.ts`).
 */

export type DotToken =
  | { kind: "string"; value: string }
  | { kind: "word"; value: string }
  | { kind: "punct"; value: string };

const PUNCT = new Set(["{", "}", "[", "]", ";", ",", "=", ":"]);

function unescape(text: string): string {
  let out = "";
  for (let index = 0; index < text.length; index++) {
    const ch = text[index];
    if (ch !== "\\") {
      out += ch;
      continue;
    }
    const next = text[++index];
    if (next === undefined) {
      out += "\\";
      break;
    }
    if (next === "n") out += "\n";
    else if (next === "r") out += "\r";
    else if (next === "t") out += "\t";
    else if (next === '"') out += '"';
    else if (next === "\\") out += "\\";
    else if (next === "u") {
      const hex = text.slice(index + 1, index + 5);
      index += 4;
      const code = /^[0-9a-fA-F]{4}$/.test(hex) ? Number.parseInt(hex, 16) : NaN;
      if (Number.isInteger(code) && code >= 0 && code <= 0x10ffff) {
        out += String.fromCodePoint(code);
      } else {
        out += `\\u${hex}`;
      }
    } else {
      out += `\\${next}`;
    }
  }
  return out;
}

/** Tokenize DOT text into strings, words and punctuation. */
export function tokenizeDot(source: string): DotToken[] {
  const tokens: DotToken[] = [];
  let index = 0;
  while (index < source.length) {
    const ch = source[index];
    if (/\s/.test(ch)) {
      index++;
      continue;
    }
    if (ch === "#" || (ch === "/" && source[index + 1] === "/")) {
      while (index < source.length && source[index] !== "\n") index++;
      continue;
    }
    if (ch === "/" && source[index + 1] === "*") {
      const end = source.indexOf("*/", index + 2);
      index = end < 0 ? source.length : end + 2;
      continue;
    }
    if (ch === '"') {
      let body = "";
      index++;
      let closed = false;
      while (index < source.length) {
        const current = source[index++];
        if (current === "\\") {
          body += current + (source[index++] ?? "");
          continue;
        }
        if (current === '"') {
          closed = true;
          break;
        }
        body += current;
      }
      if (!closed) throw new Error("unterminated DOT string");
      tokens.push({ kind: "string", value: unescape(body) });
      continue;
    }
    if (ch === "<") {
      const end = source.indexOf(">", index + 1);
      if (end < 0) throw new Error("unterminated DOT HTML id");
      tokens.push({ kind: "string", value: source.slice(index + 1, end) });
      index = end + 1;
      continue;
    }
    if (ch === "-" && source[index + 1] === ">") {
      tokens.push({ kind: "punct", value: "->" });
      index += 2;
      continue;
    }
    if (PUNCT.has(ch)) {
      tokens.push({ kind: "punct", value: ch });
      index++;
      continue;
    }
    let word = "";
    while (index < source.length) {
      const current = source[index];
      if (
        /\s/.test(current) ||
        current === '"' ||
        current === "<" ||
        PUNCT.has(current) ||
        (current === "-" && source[index + 1] === ">")
      ) {
        break;
      }
      word += current;
      index++;
    }
    if (!word) {
      index++;
      continue;
    }
    tokens.push({ kind: "word", value: word });
  }
  return tokens;
}

/** Escape a DOT string body the canonical way (backslash is written `\u005c`). */
function escapeDotText(text: string): string {
  let out = "";
  for (const ch of text) {
    if (ch === "\\") out += "\\u005c";
    else if (ch === '"') out += '\\"';
    else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (ch === "\t") out += "\\t";
    else out += ch;
  }
  return out;
}

/** A DOT quoted string literal. */
export function quoteDot(text: string): string {
  return `"${escapeDotText(text)}"`;
}

/** Whether a port name must be quoted because DOT reads its first letter as compass. */
function needsPortQuoting(name: string): boolean {
  return /^[neswc]/.test(name);
}

/** Whether `id` can be emitted bare. */
function isBareDotId(id: string): boolean {
  return (
    /^[A-Za-z_][A-Za-z0-9_]*$/.test(id) &&
    !["node", "edge", "graph", "digraph", "subgraph", "strict"].includes(id)
  );
}

export function dotId(id: string): string {
  return isBareDotId(id) ? id : quoteDot(id);
}

export function portToken(name: string): string {
  return needsPortQuoting(name) || !isBareDotId(name) ? quoteDot(name) : name;
}

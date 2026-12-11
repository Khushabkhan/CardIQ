import type { ParsedStatement, StatementParser } from "./types";
import { SAMPLE_STATEMENTS } from "./fixtures/sample";

const KEY = "cardiq.mockParser.next";
let memo = 0;

/** Rotates month 1 → 2 → 3 → 1 … (remembered in the browser across reloads). */
function nextIndex(): number {
  const ls = typeof window !== "undefined" ? window.localStorage : null;
  const i = ls ? Number(ls.getItem(KEY) ?? 0) || 0 : memo;
  const n = (i + 1) % SAMPLE_STATEMENTS.length;
  if (ls) ls.setItem(KEY, String(n));
  else memo = n;
  return i % SAMPLE_STATEMENTS.length;
}

export const mockParser: StatementParser = {
  async parse(file: File): Promise<ParsedStatement> {
    if (!file) throw new Error("No file selected");
    // The file and password are ignored: this parser returns sample data only.
    return structuredClone(SAMPLE_STATEMENTS[nextIndex()]);
  },
};

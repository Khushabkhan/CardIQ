// The ONLY module that imports a concrete parser. Swap the implementation here.
import { mockParser } from "./mock";
import type { StatementParser } from "./types";

export const parser: StatementParser = mockParser;
export type { ParsedStatement, Txn, StatementParser } from "./types";

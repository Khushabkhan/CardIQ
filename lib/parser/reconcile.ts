import type { ParsedStatement } from "./types";

const paise = (n: number) => Math.round(n * 100);

/** opening + sum(txns) + finance should equal totalDue, to 2 decimals. */
export function reconcile(s: Pick<ParsedStatement, "opening" | "finance" | "txns" | "totalDue">) {
  const calcPaise =
    paise(s.opening) + paise(s.finance) + s.txns.reduce((a, t) => a + paise(t.amount), 0);
  const calc = calcPaise / 100;
  const stated = paise(s.totalDue) / 100;
  return { ok: calcPaise === paise(s.totalDue), calc, stated };
}

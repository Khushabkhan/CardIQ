/**
 * Report narrative. Figures live ONLY in `facts` (computed from the database).
 * Text is a template with {placeholders}; the AI may reword the template but
 * never sees or writes figures, and its output is rejected unless isSafeTemplate passes.
 */
export type Facts = Record<string, string>;

export function templateFor(f: Facts): string {
  const s = [`In {month} you spent {spend} across {cards}.`];
  if (f.change) s.push(`That is {change} compared with {prevMonth}.`);
  if (f.topCategory) s.push(`Your largest category was {topCategory} at {topCategoryShare} of spending.`);
  if (f.refunds) s.push(`Refunds of {refunds} are already netted.`);
  if (f.costs) s.push(`Fees, interest and forex charges came to {costs}.`);
  if (f.recurringCount) s.push(`You have {recurringCount} recurring charges, about {recurringYearly} a year.`);
  return s.join(" ");
}

export const fillTemplate = (tpl: string, f: Facts) =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => f[k] ?? "")
    .replace(/\b(an?) (an?) /gi, "$2 "); // a reworded "a {change}" + "a decrease…" must not read "a a"

const PLACEHOLDER = /\{(\w+)\}/g;
// Anything that could state or imply a figure or a direction must come from a placeholder.
const FORBIDDEN = /[0-9₹%$€£]|\b(rs|inr|rupees?|lakhs?|crores?|thousands?|hundreds?|millions?|percent|half|double|twice|triple|one|two|three|four|five|six|seven|eight|nine|ten|increas\w*|decreas\w*|rise|rose|risen|fell|fall\w*|drop\w*|grew|grow\w*|higher|lower|up|down|surg\w*|spik\w*|jump\w*|declin\w*|more|less|saved?|savings?)\b/i;

/** True when a (possibly AI-written) template is safe to fill: known placeholders only, no figures. */
export function isSafeTemplate(tpl: string, f: Facts): boolean {
  if (!tpl || tpl.length > 800) return false;
  const keys = [...tpl.matchAll(PLACEHOLDER)].map((m) => m[1]);
  if (!keys.includes("spend") || keys.some((k) => !(k in f) || !f[k])) return false;
  const prose = tpl.replace(PLACEHOLDER, "").replace(/[{}]/g, "");
  return !FORBIDDEN.test(prose);
}

/** The rewording must keep exactly the original template's placeholders (none dropped, none added). */
export function samePlaceholders(original: string, reworded: string): boolean {
  const keys = (s: string) => [...s.matchAll(PLACEHOLDER)].map((m) => m[1]).sort().join(",");
  return keys(original) === keys(reworded);
}

const sentences = (s: string) => (s.match(/[.!?](\s|$)/g) ?? []).length;

/** The rewording may not add sentences (no filler, no new claims). */
export const noExtraSentences = (original: string, reworded: string) =>
  sentences(reworded) <= sentences(original);

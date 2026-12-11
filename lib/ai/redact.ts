/**
 * Removes personal data before any text is sent to a model:
 * card numbers (full or masked), emails and UPI IDs, phone numbers,
 * addresses (house/street patterns and PIN codes) and names (titles, UPI payee names).
 * Order matters: card numbers are removed before phone numbers.
 */
const RULES: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[EMAIL]"],
  [/\b[\w.-]+@[a-z]{2,}\b/gi, "[UPI-ID]"],
  [/\b(?:\d[ -]?){12,18}\d\b/g, "[CARD]"],
  [/[X*•]{4,}[ -]?(?:[X*•]{4}[ -]?){0,2}\d{4}\b/gi, "[CARD]"],
  [/(?:\+91[\s-]?|\b0)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, "[PHONE]"],
  [/\b(?:FLAT|HOUSE|NO\.?|#)?\s*\d+[A-Z]?[,/ ]+[\w ./-]*\b(?:ROAD|RD|STREET|ST|NAGAR|LAYOUT|CROSS|MAIN|SECTOR|COLONY|LANE|APARTMENTS?|BLOCK)\b/gi, "[ADDRESS]"],
  [/\b\d{3}\s?\d{3}\b/g, "[PIN]"],
  [/\b(?:MR|MRS|MS|DR|SHRI|SMT)\.?\s+[A-Z][A-Z]+(?:\s+[A-Z][A-Z]+)?/gi, "[NAME]"],
  [/\b(UPI[/-])[A-Z][A-Z ]+?([/-])/gi, "$1[NAME]$2"],
];

export function redact(text: string): string {
  return RULES.reduce((s, [re, sub]) => s.replace(re, sub), text);
}

import type { TxnKind } from "./categories";

const PREFIXES = /^(REFUND|REVERSAL|REV|CREDIT|CR)\b[\s:-]*/;
const NOISE = new Set([
  "POS", "PVT", "PRIVATE", "LTD", "LIMITED", "INC", "LLC", "CO", "CORP", "INDIA", "IN", "IND",
  "SYSTEMS", "TECHNOLOGIES", "SERVICES", "SOLUTIONS",
  "BANGALORE", "BENGALURU", "MUMBAI", "DELHI", "NEW", "GURGAON", "GURUGRAM", "NOIDA",
  "CHENNAI", "HYDERABAD", "PUNE", "KOLKATA", "AHMEDABAD", "SAN", "FRANCISCO",
]);

/**
 * Stable merchant key from a statement description, used for overrides and caching.
 * "REFUND AMAZON PAY INDIA PVT LTD" → "AMAZON PAY"; "NETFLIX.COM MUMBAI" → "NETFLIX".
 */
export function normaliseMerchant(description: string, kind?: TxnKind): string {
  if (kind === "payment") return "PAYMENT";
  const words = description
    .toUpperCase()
    .replace(PREFIXES, "")
    .replace(/\b(USD|EUR|GBP|AED|SGD|AUD|CAD|JPY)\s+\d[\d,]*(\.\d+)?/g, " ") // "USD 20.00"
    .replace(/\.(COM|IN|CO\.IN|NET)\b/g, " ")
    .replace(/[^A-Z0-9& ]+/g, " ")
    .split(/\s+/)
    .filter((w) => w && !NOISE.has(w) && !/\d/.test(w));
  return words.slice(0, 3).join(" ") || "UNKNOWN";
}

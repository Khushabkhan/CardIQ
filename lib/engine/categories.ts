export const CATEGORIES = [
  "Food & Dining", "Groceries", "Shopping", "Travel", "Fuel", "Bills & Utilities",
  "Subscriptions", "Health", "Entertainment", "Fees & Interest", "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];
export type CategorySource = "override" | "rule" | "ai" | "fallback";
export type TxnKind = "purchase" | "refund" | "payment" | "fee" | "interest";

export const isCategory = (c: unknown): c is Category =>
  typeof c === "string" && (CATEGORIES as readonly string[]).includes(c);

// Ordered: first match wins, so specific keywords come before general ones.
const RULES: [RegExp, Category][] = [
  [/\b(NETFLIX|SPOTIFY|HOTSTAR|PRIME VIDEO|YOUTUBE PREMIUM|APPLE\.COM\/BILL)\b/, "Subscriptions"],
  [/\b(INSTAMART|BIGBASKET|BLINKIT|ZEPTO|DMART|JIOMART)\b/, "Groceries"],
  [/\b(SWIGGY|ZOMATO|DOMINOS|STARBUCKS|MCDONALDS)\b/, "Food & Dining"],
  [/\b(PETROL|FUEL|INDIAN OIL|BHARAT PETROLEUM|IOCL|HPCL|BPCL)\b/, "Fuel"],
  [/\b(PHARMACY|NETMEDS|PHARMEASY|1MG|HOSPITAL)\b/, "Health"],
  [/\b(UBER|OLA|RAPIDO|IRCTC|INDIGO|MAKEMYTRIP)\b/, "Travel"],
];

/** Deterministic category, or null when the model is needed. Payments have no category. */
export function ruleCategory(kind: TxnKind, merchant: string): Category | null {
  if (kind === "fee" || kind === "interest") return "Fees & Interest";
  for (const [re, cat] of RULES) if (re.test(merchant)) return cat;
  return null;
}

/**
 * Precedence: user override > rule > AI > fallback "Other". Payments are never categorised.
 * The override always wins, including over rules.
 */
export function resolveCategory(input: {
  kind: TxnKind;
  merchant: string;
  override?: Category | null;
  ai?: Category | null;
}): { category: Category | null; source: CategorySource | null } {
  if (input.kind === "payment") return { category: null, source: null };
  if (input.override) return { category: input.override, source: "override" };
  const rule = ruleCategory(input.kind, input.merchant);
  if (rule) return { category: rule, source: "rule" };
  if (input.ai) return { category: input.ai, source: "ai" };
  return { category: "Other", source: "fallback" };
}

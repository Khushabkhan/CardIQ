import { z } from "zod";
import { CATEGORIES, isCategory } from "@/lib/engine/categories";
import { parseAmount } from "@/lib/engine/advisor";
import { getAiCall, type AiCall } from "./client";
import { TtlCache } from "./cache";
import { callJson } from "./json";
import { redact } from "./redact";
import type { AiStatus } from "./categorise";

export type Interpretation = { amount: number | null; category: string; merchant: string; international: boolean };

const SPEND = CATEGORIES.filter((c) => c !== "Fees & Interest");
const SYSTEM = `You read a short description of a planned purchase in India and extract fields.
- amount: the rupee amount the user wrote, as a number (80k = 80000, 1.2 lakh = 120000). null if none.
- category: exactly one of: ${SPEND.join(", ")}. Use "Other" if unsure.
- merchant: the shop or website, short, or "" if none.
- international: true only if the purchase is clearly in a foreign currency or from a foreign merchant/website.
Reply with JSON only: {"amount":<number|null>,"category":"<category>","merchant":"<text>","international":<true|false>}`;

const schema = z.object({
  amount: z.number().positive().max(1e9).nullable(),
  category: z.string(),
  merchant: z.string().max(80),
  international: z.boolean(),
});
const cache = new TtlCache<Interpretation>(24 * 3600_000, 500);

/** Never throws. On "unavailable"/"error" the caller shows a manual form, prefilled with a local amount guess. */
export async function interpretPurchase(
  text: string, deps: { call?: AiCall | null } = {},
): Promise<{ status: AiStatus; value: Interpretation }> {
  const clean = redact(text.slice(0, 300));
  const manual: Interpretation = { amount: parseAmount(clean), category: "Other", merchant: "", international: false };
  const hit = cache.get(clean);
  if (hit) return { status: "ok", value: hit };
  const call = deps.call === undefined ? getAiCall() : deps.call;
  if (!call) return { status: "unavailable", value: manual };
  try {
    const r = await callJson(call, { system: SYSTEM, user: clean, maxTokens: 200 }, schema, { deadlineMs: 10000 });
    const value: Interpretation = {
      amount: r.amount, merchant: r.merchant.trim(), international: r.international,
      category: isCategory(r.category) && r.category !== "Fees & Interest" ? r.category : "Other",
    };
    cache.set(clean, value);
    return { status: "ok", value };
  } catch (e) {
    console.error("AI purchase parse failed:", e instanceof Error ? e.message : e);
    return { status: "error", value: manual };
  }
}

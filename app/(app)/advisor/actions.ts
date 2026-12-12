"use server";

import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { interpretPurchase, type AiStatus, type Interpretation } from "@/lib/ai";
import { loadRewardsData } from "@/lib/data/rewards";
import { rankCards, type Advice, type CapUsage } from "@/lib/engine/advisor";
import { rewardEfficiency } from "@/lib/engine/rewards";
import { CATEGORIES } from "@/lib/engine/categories";
import { monthOf } from "@/lib/engine/spend";
import { todayIST } from "@/lib/date";

export async function interpret(text: string): Promise<{ status: AiStatus; value: Interpretation } | { error: string }> {
  const { user } = await requireUser();
  if (!user) return { error: "Please sign in again." };
  if (!text.trim()) return { error: "Describe the purchase first." };
  return interpretPurchase(text);
}

const input = z.object({
  amount: z.number().positive().max(1e9),
  category: z.enum(CATEGORIES),
  international: z.boolean(),
});

export type AdviceResult =
  | { ok: true; rows: Advice[]; month: string; unverified: boolean }
  | { ok: false; error: string };

/** Ranks the user's owned cards for one confirmed purchase. Caps use points already earned this calendar month. */
export async function advise(raw: unknown): Promise<AdviceResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const p = input.safeParse(raw);
  if (!p.success) return { ok: false, error: "Enter an amount above ₹0 and pick a category." };
  const data = await loadRewardsData(supabase);
  if (!data) return { ok: false, error: "Could not load your cards. Please try again." };
  if (!data.ownedProducts.length) return { ok: false, error: "Choose the cards you hold in My cards first." };

  const month = monthOf(todayIST());
  const cardProduct = Object.fromEntries(data.cards.map((c) => [c.id, c.product]));
  const thisMonth = rewardEfficiency(data.txns.filter((t) => monthOf(t.date) === month), [], cardProduct);
  const used: CapUsage = {};
  for (const l of thisMonth.rows.flatMap((r) => r.actualLegs)) {
    if (l.productKey) used[`${l.productKey}|${l.ruleCategory}`] = (used[`${l.productKey}|${l.ruleCategory}`] ?? 0) + l.points;
  }
  const rows = rankCards(p.data, data.ownedProducts, used);
  return { ok: true, rows, month, unverified: rows.some((r) => r.unverified) };
}

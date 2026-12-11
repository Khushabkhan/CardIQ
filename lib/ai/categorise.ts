import { z } from "zod";
import { CATEGORIES, isCategory, type Category } from "@/lib/engine/categories";
import { getAiCall, type AiCall } from "./client";
import { TtlCache } from "./cache";
import { callJson } from "./json";
import { redact } from "./redact";

export type AiStatus = "ok" | "unavailable" | "error";

const replySchema = z.object({
  results: z.array(z.object({ i: z.number().int().nonnegative(), category: z.string() })),
});

const SYSTEM = `You categorise merchants from Indian credit card statements.
For each numbered merchant choose exactly one category from this list:
${CATEGORIES.map((c) => `- ${c}`).join("\n")}
If you are not sure, use "Other". Do not invent categories.
Reply with JSON only, no prose: {"results":[{"i":<number>,"category":"<category>"}]} with one entry per merchant.`;

const defaultCache = new TtlCache<Category>();

/**
 * Categorises normalised merchant names in ONE model call.
 * Cached merchants skip the model. Names are redacted before sending.
 * Never throws: on any failure the status says why and missing merchants are simply absent
 * (callers fall back to "Other").
 */
export async function categoriseMerchants(
  merchants: string[],
  deps: { call?: AiCall | null; cache?: TtlCache<Category> } = {},
): Promise<{ categories: Map<string, Category>; status: AiStatus; calledModel: boolean }> {
  const cache = deps.cache ?? defaultCache;
  const categories = new Map<string, Category>();
  const misses: string[] = [];
  for (const m of new Set(merchants)) {
    const hit = cache.get(m);
    if (hit) categories.set(m, hit);
    else misses.push(m);
  }
  if (misses.length === 0) return { categories, status: "ok", calledModel: false };

  const call = deps.call === undefined ? getAiCall() : deps.call;
  if (!call) return { categories, status: "unavailable", calledModel: false };

  try {
    const list = misses.map((m, i) => `${i}. ${redact(m)}`).join("\n");
    const reply = await callJson(
      call,
      { system: SYSTEM, user: `Merchants:\n${list}`, maxTokens: 64 + misses.length * 24 },
      replySchema,
    );
    for (const { i, category } of reply.results) {
      const m = misses[i];
      if (!m) continue;
      const cat: Category = isCategory(category) ? category : "Other";
      categories.set(m, cat);
      cache.set(m, cat);
    }
    return { categories, status: "ok", calledModel: true };
  } catch (e) {
    console.error("AI categorisation failed:", e instanceof Error ? e.message : e);
    return { categories, status: "error", calledModel: true };
  }
}

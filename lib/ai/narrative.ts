import { z } from "zod";
import { fillTemplate, isSafeTemplate, noExtraSentences, samePlaceholders, type Facts } from "@/lib/engine/narrative";
import { getAiCall, type AiCall } from "./client";
import { TtlCache } from "./cache";
import { callJson } from "./json";

const SYSTEM = `You reword a short spending-summary template for a personal finance app used in India.
Rules:
- The placeholders already contain the figures and directions (for example {change} becomes "a decrease of 5.0%").
- Keep EVERY placeholder listed by the user exactly once, exactly as written. Never drop one, never add one.
- Do NOT write any numbers, amounts, currency, percentages, or number words.
- Do NOT describe direction or size (no up/down/higher/lower/increase/decrease/more/less).
- No advice, no judgement, no new facts, no extra sentences: use at most as many sentences as the template. Plain friendly English.
Reply with JSON only: {"text":"<reworded template>"}`;

const schema = z.object({ text: z.string().max(800) });
// Keyed by the template, which contains placeholders only (no personal data or figures).
const cache = new TtlCache<string>(7 * 24 * 3600_000, 500);

/**
 * Returns the summary text. The model only rewords the placeholder template; figures are
 * always inserted afterwards from `facts`. Unsafe or failed rewording falls back to the template.
 */
export async function writeNarrative(
  template: string,
  facts: Facts,
  deps: { call?: AiCall | null } = {},
): Promise<{ text: string; aiWorded: boolean }> {
  const plain = { text: fillTemplate(template, facts), aiWorded: false };
  const cached = cache.get(template);
  if (cached) return { text: fillTemplate(cached, facts), aiWorded: true };

  const call = deps.call === undefined ? getAiCall() : deps.call;
  if (!call) return plain;
  try {
    const keys = [...new Set([...template.matchAll(/\{(\w+)\}/g)].map((x) => `{${x[1]}}`))].join(" ");
    const user = `Placeholders to keep: ${keys}\nTemplate: ${template}`;
    const { text } = await callJson(call, { system: SYSTEM, user, maxTokens: 400 }, schema, { deadlineMs: 8000 });
    if (!isSafeTemplate(text, facts) || !samePlaceholders(template, text) || !noExtraSentences(template, text)) return plain;
    cache.set(template, text);
    return { text: fillTemplate(text, facts), aiWorded: true };
  } catch (e) {
    console.error("AI narrative failed:", e instanceof Error ? e.message : e);
    return plain;
  }
}

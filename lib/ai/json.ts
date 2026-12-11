import type { z } from "zod";
import type { AiCall, AiRequest } from "./client";

/** Pulls the JSON object out of a reply that may be wrapped in prose or code fences. */
export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON object in reply");
  return JSON.parse(text.slice(start, end + 1));
}

const timeout = (ms: number) =>
  new Promise<never>((_, rej) => setTimeout(() => rej(new Error(`AI timed out after ${ms} ms`)), ms));

/**
 * Calls the model and validates the reply with zod. Retries once when the reply
 * is not valid JSON for the schema; the whole thing is bounded by deadlineMs.
 */
export async function callJson<S extends z.ZodType>(
  call: AiCall,
  req: AiRequest,
  schema: S,
  { attempts = 2, deadlineMs = 30_000 } = {},
): Promise<z.infer<S>> {
  const run = async () => {
    let last: unknown;
    for (let i = 0; i < attempts; i++) {
      const text = await call(req); // API errors propagate (the SDK already retried)
      try {
        return schema.parse(extractJson(text));
      } catch (e) {
        last = e;
      }
    }
    throw last;
  };
  return Promise.race([run(), timeout(deadlineMs)]);
}

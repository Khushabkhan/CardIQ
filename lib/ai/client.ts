import { AnthropicBedrock } from "@anthropic-ai/bedrock-sdk";

export type AiRequest = { system: string; user: string; maxTokens: number };
/** One model call returning the reply text. Injected so tests can fake it. */
export type AiCall = (req: AiRequest) => Promise<string>;

export const DEFAULT_MODEL = "us.anthropic.claude-sonnet-4-6";

/**
 * Claude via Amazon Bedrock (server only). Returns null when no key is configured,
 * so callers can fall back without throwing.
 * Reads AWS_BEARER_TOKEN_BEDROCK, AWS_REGION and BEDROCK_MODEL.
 */
export function getAiCall(): AiCall | null {
  if (!process.env.AWS_BEARER_TOKEN_BEDROCK) return null;
  const client = new AnthropicBedrock({
    awsRegion: process.env.AWS_REGION || "us-east-1",
    timeout: 15_000, // ms per request
    maxRetries: 1, // SDK retries network errors, 429 and 5xx
  });
  const model = process.env.BEDROCK_MODEL || DEFAULT_MODEL;

  return async ({ system, user, maxTokens }) => {
    const res = await client.messages.create({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
    });
    if (res.stop_reason === "refusal") throw new Error("Model declined the request");
    return res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  };
}

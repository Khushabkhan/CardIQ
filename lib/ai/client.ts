import "server-only";
import { AnthropicBedrock } from "@anthropic-ai/bedrock-sdk";

export type AiRequest = { system: string; user: string; maxTokens: number };
/** One model call returning the reply text. Injected so tests can fake it. */
export type AiCall = (req: AiRequest) => Promise<string>;

export const DEFAULT_MODEL = "us.amazon.nova-pro-v1:0";
const TIMEOUT_MS = 15_000;

/**
 * A model on Amazon Bedrock (server only). Returns null when no key is configured,
 * so callers can fall back without throwing.
 * Reads AWS_BEARER_TOKEN_BEDROCK, AWS_REGION and BEDROCK_MODEL.
 * Claude models ("anthropic." in the id) use the Anthropic SDK; others (e.g. Amazon Nova)
 * use Bedrock's Converse API.
 */
export function getAiCall(): AiCall | null {
  const token = process.env.AWS_BEARER_TOKEN_BEDROCK;
  if (!token) return null;
  const region = process.env.AWS_REGION || "us-east-1";
  const model = process.env.BEDROCK_MODEL || DEFAULT_MODEL;
  return model.includes("anthropic.") ? claudeCall(region, model) : converseCall(region, model, token);
}

function claudeCall(region: string, model: string): AiCall {
  const client = new AnthropicBedrock({ awsRegion: region, timeout: TIMEOUT_MS, maxRetries: 1 });
  return async ({ system, user, maxTokens }) => {
    const res = await client.messages.create({
      model, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }],
    });
    if (res.stop_reason === "refusal") throw new Error("Model declined the request");
    return res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  };
}

type ConverseReply = {
  output?: { message?: { content?: { text?: string }[] } };
  stopReason?: string;
  message?: string;
};

function converseCall(region: string, model: string, token: string): AiCall {
  const url = `https://bedrock-runtime.${region}.amazonaws.com/model/${encodeURIComponent(model)}/converse`;
  return async ({ system, user, maxTokens }) => {
    const body = JSON.stringify({
      system: [{ text: system }],
      messages: [{ role: "user", content: [{ text: user }] }],
      inferenceConfig: { maxTokens, temperature: 0 },
    });
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(url, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const json = (await res.json().catch(() => ({}))) as ConverseReply;
      if (res.ok) {
        if (json.stopReason === "content_filtered" || json.stopReason === "guardrail_intervened") {
          throw new Error("Model declined the request");
        }
        return (json.output?.message?.content ?? []).map((c) => c.text ?? "").join("");
      }
      const retryable = res.status === 429 || res.status >= 500;
      if (!retryable || attempt >= 1) throw new Error(`Bedrock ${res.status}: ${json.message ?? res.statusText}`);
      await new Promise((r) => setTimeout(r, 800));
    }
  };
}

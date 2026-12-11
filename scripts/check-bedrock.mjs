// Run: node --env-file=.env.local scripts/check-bedrock.mjs
// Sends one tiny request to Claude on Bedrock to confirm the key, region and model work.
import { AnthropicBedrockMantle } from "@anthropic-ai/bedrock-sdk";

const model = process.env.BEDROCK_MODEL || "anthropic.claude-sonnet-5-5";
if (!process.env.AWS_BEARER_TOKEN_BEDROCK) {
  console.error("AWS_BEARER_TOKEN_BEDROCK is not set in .env.local");
  process.exit(1);
}
try {
  const client = new AnthropicBedrockMantle(); // reads AWS_BEARER_TOKEN_BEDROCK + AWS_REGION
  const res = await client.messages.create({
    model,
    max_tokens: 256,
    output_config: { effort: "low" },
    messages: [{ role: "user", content: "Reply with just the word OK." }],
  });
  const text = res.content.find((b) => b.type === "text")?.text ?? "";
  console.log(`✓ Bedrock works. Region ${process.env.AWS_REGION}, model ${model}, reply: ${text.trim()}`);
} catch (e) {
  console.error(`✗ Bedrock call failed (${e.status ?? "no status"}): ${e.message}`);
  process.exit(1);
}

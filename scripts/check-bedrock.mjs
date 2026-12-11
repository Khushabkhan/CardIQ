// Run: node --env-file=.env.local scripts/check-bedrock.mjs
// Sends one tiny request to the configured Bedrock model (Converse API) to confirm key, region and model.
const model = process.env.BEDROCK_MODEL || "us.amazon.nova-pro-v1:0";
const region = process.env.AWS_REGION || "us-east-1";
const token = process.env.AWS_BEARER_TOKEN_BEDROCK;
if (!token) {
  console.error("AWS_BEARER_TOKEN_BEDROCK is not set in .env.local");
  process.exit(1);
}
const res = await fetch(`https://bedrock-runtime.${region}.amazonaws.com/model/${encodeURIComponent(model)}/converse`, {
  method: "POST",
  headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify({
    messages: [{ role: "user", content: [{ text: "Reply with just the word OK." }] }],
    inferenceConfig: { maxTokens: 20 },
  }),
});
const json = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error(`✗ Bedrock call failed (${res.status}): ${json.message ?? res.statusText}`);
  process.exit(1);
}
const text = (json.output?.message?.content ?? []).map((c) => c.text).join("").trim();
console.log(`✓ Bedrock works. Region ${region}, model ${model}, reply: ${text}`);

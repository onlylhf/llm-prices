// Fail fast before an expensive batch job: estimate the cost and pick the cheapest model that fits.
// Run: node examples/budget-guard.mjs   (after `npm run build`)
import { cheapest, estimateCost, estimateTokens, formatUsd } from "../dist/esm/index.js";

const prompt = "Summarise this support ticket in three bullet points: ...".repeat(200);
const docs = 5_000; // documents in the batch
const inputTokens = estimateTokens(prompt) * docs;
const outputTokens = 150 * docs;

const preferred = "anthropic/claude-sonnet-4.5";
const cost = estimateCost(preferred, inputTokens, outputTokens);
console.log(`${preferred}: ${formatUsd(cost.total)} for ${docs} documents`);

const budget = 5;
if (cost.total > budget) {
  const [alt] = cheapest({ tools: true, minContext: 128_000 }, { inputTokens, outputTokens });
  console.log(`Over the ${formatUsd(budget)} budget → cheapest alternative: ${alt.model.id} at ${formatUsd(alt.cost.total)}`);
}

import assert from "node:assert/strict";
import test from "node:test";
import {
  allModels, cheapest, compare, estimateCost, estimateTokens, fetchModels, filterModels, formatUsd,
  getModel, modelUrl, models, rankByCost, tokensForBudget, updated, useModels,
} from "../dist/esm/index.js";

const fixture = [
  { id: "acme/big", slug: "acme-big", name: "Acme Big", provider: "acme", providerName: "Acme", released: "2026-10-01", context: 1_000_000, maxOutput: 64_000, input: 3, output: 15, cacheRead: 0.3, inputModalities: ["text", "image"], outputModalities: ["text"], reasoning: true, tools: true, structuredOutputs: true, openWeights: false, intelligenceIndex: 60, firstSeen: "2026-10-01" },
  { id: "acme/small", slug: "acme-small", name: "Acme Small", provider: "acme", providerName: "Acme", released: "2026-09-01", context: 128_000, maxOutput: 16_000, input: 0.1, output: 0.4, cacheRead: null, inputModalities: ["text"], outputModalities: ["text"], reasoning: false, tools: true, structuredOutputs: false, openWeights: true, intelligenceIndex: null, firstSeen: "2026-09-01" },
  { id: "beta/old", slug: "beta-old", name: "Beta Old", provider: "beta", providerName: "Beta Labs", released: "2024-01-01", context: 8_000, maxOutput: 4_000, input: 0.01, output: 0.02, cacheRead: null, inputModalities: ["text"], outputModalities: ["text"], reasoning: false, tools: false, structuredOutputs: false, openWeights: false, intelligenceIndex: null, firstSeen: "2024-01-01", retired: "2026-11-01" },
];

test("bundled snapshot is non-trivial and dated", () => {
  useModels();
  assert.match(updated, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(models().length > 100, `only ${models().length} models`);
  assert.ok(allModels().length >= models().length);
  assert.ok(getModel("anthropic/claude-sonnet-4.5"), "a well-known model is present");
});

test("estimateCost: input, output and cached input", () => {
  useModels(fixture);
  const c = estimateCost("acme/big", 12_000, 1_500);
  assert.equal(c.input, 0.036);
  assert.equal(c.output, 0.0225);
  assert.equal(c.total, 0.0585);
  assert.equal(c.currency, "USD");
  const cached = estimateCost("acme/big", 12_000, 1_500, { cachedInputTokens: 10_000 });
  assert.equal(cached.input, 0.006);
  assert.equal(cached.cachedInput, 0.003);
  assert.equal(cached.total, 0.0315);
  // No cache price → cached tokens billed at the normal input rate; cached can't exceed input.
  const noCache = estimateCost("acme/small", 1000, 0, { cachedInputTokens: 5000 });
  assert.equal(noCache.cachedInputTokens, 1000);
  assert.equal(noCache.total, 0.0001);
  assert.equal(estimateCost("acme/small", 0).total, 0);
});

test("estimateCost rejects unknown models and bad token counts", () => {
  useModels(fixture);
  assert.throws(() => estimateCost("nope/model", 1, 1), /unknown model/);
  assert.throws(() => estimateCost("acme/big", -1, 1), RangeError);
  assert.throws(() => estimateCost("acme/big", Number.NaN, 1), RangeError);
});

test("getModel matches id, bare id, slug, display name; prefers active", () => {
  useModels(fixture);
  assert.equal(getModel("acme/big")?.id, "acme/big");
  assert.equal(getModel("BIG")?.id, "acme/big");
  assert.equal(getModel("acme-small")?.id, "acme/small");
  assert.equal(getModel("acme small")?.id, "acme/small");
  assert.equal(getModel("Beta Old")?.retired, "2026-11-01");
  assert.equal(getModel(""), undefined);
  assert.equal(getModel("missing"), undefined);
  const obj = fixture[0];
  assert.equal(getModel(obj), obj);
});

test("filterModels: capabilities, provider, context, price, retired", () => {
  useModels(fixture);
  assert.deepEqual(filterModels().map((m) => m.id), ["acme/big", "acme/small"]);
  assert.deepEqual(filterModels({ includeRetired: true }).map((m) => m.id), ["acme/big", "acme/small", "beta/old"]);
  assert.deepEqual(filterModels({ vision: true }).map((m) => m.id), ["acme/big"]);
  assert.deepEqual(filterModels({ openWeights: true }).map((m) => m.id), ["acme/small"]);
  assert.deepEqual(filterModels({ minContext: 200_000 }).map((m) => m.id), ["acme/big"]);
  assert.deepEqual(filterModels({ maxInputPrice: 1 }).map((m) => m.id), ["acme/small"]);
  assert.deepEqual(filterModels({ provider: ["Beta Labs"], includeRetired: true }).map((m) => m.id), ["beta/old"]);
  assert.deepEqual(filterModels({ search: "small" }).map((m) => m.id), ["acme/small"]);
  assert.deepEqual(filterModels({ releasedAfter: "2026-09-15" }).map((m) => m.id), ["acme/big"]);
});

test("cheapest / rankByCost / compare order by workload cost", () => {
  useModels(fixture);
  assert.equal(cheapest()[0].model.id, "acme/small");
  assert.equal(cheapest({ reasoning: true })[0].model.id, "acme/big");
  assert.equal(cheapest({}, undefined, 5).length, 2);
  assert.equal(cheapest({}, undefined, 0).length, 0);
  const ranked = rankByCost({}, { inputTokens: 1e6, outputTokens: 0 });
  assert.deepEqual(ranked.map((r) => r.cost.total), [0.1, 3]);
  const cmp = compare(["acme/big", "acme-small"], { inputTokens: 1e6, outputTokens: 1e6 });
  assert.deepEqual(cmp.map((r) => [r.model.id, r.cost.total]), [["acme/small", 0.5], ["acme/big", 18]]);
});

test("helpers: tokensForBudget, estimateTokens, formatUsd, modelUrl", () => {
  useModels(fixture);
  assert.deepEqual(tokensForBudget("acme/small", 1, 0), { inputTokens: 10_000_000, outputTokens: 0 });
  assert.equal(estimateTokens("abcdefgh"), 2);
  assert.equal(estimateTokens("你好世界"), 4);
  assert.equal(formatUsd(12.3), "$12.30");
  assert.equal(formatUsd(0.004217), "$0.00422");
  assert.equal(formatUsd(0), "$0");
  assert.equal(modelUrl("acme/big"), "https://aimodels.apphelp.net/en/models/acme-big");
});

test("fetchModels uses an injected fetch and can swap the dataset", async () => {
  useModels();
  const fakeFetch = async (url) => ({ ok: true, status: 200, json: async () => ({ url, models: fixture }) });
  const list = await fetchModels({ fetch: fakeFetch, use: true });
  assert.equal(list.length, 3);
  assert.equal(models().length, 2);
  await assert.rejects(fetchModels({ fetch: async () => ({ ok: false, status: 503 }) }), /503/);
  await assert.rejects(fetchModels({ fetch: async () => ({ ok: true, json: async () => ({}) }) }), /unexpected/);
  useModels();
  assert.ok(models().length > 100);
});

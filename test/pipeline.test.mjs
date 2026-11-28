import assert from "node:assert/strict";
import test from "node:test";
import { mergeModels, normalizeModel, toSlug } from "../scripts/pipeline.mjs";

const raw = (id, over = {}) => ({
  id,
  name: `Provider: ${id.split("/")[1]}`,
  created: 1790000000,
  context_length: 128000,
  architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
  pricing: { prompt: "0.000002", completion: "0.000008" },
  top_provider: { max_completion_tokens: 16000 },
  supported_parameters: ["tools", "reasoning"],
  ...over,
});

test("normalizes prices to USD per 1M tokens and strips the provider prefix", () => {
  const m = normalizeModel(raw("openai/gpt-x"));
  assert.equal(m.input, 2);
  assert.equal(m.output, 8);
  assert.equal(m.name, "gpt-x");
  assert.equal(m.slug, "gpt-x");
  assert.equal(m.tools, true);
  assert.equal(m.reasoning, true);
});

test("skips unknown providers, variants and free/router entries", () => {
  assert.equal(normalizeModel(raw("someone/model")), null);
  assert.equal(normalizeModel(raw("openai/gpt-x:free")), null);
  assert.equal(normalizeModel(raw("openai/gpt-y", { pricing: { prompt: "0", completion: "0" } })), null);
  assert.equal(normalizeModel(raw("openai/gpt-z", { pricing: { prompt: "-1", completion: "-1" } })), null);
});

test("slugs never contain dots (would bypass locale routing)", () => {
  assert.equal(toSlug("google/gemini-2.5-pro"), "google-gemini-2-5-pro");
});

test("diff records new models, price changes and keeps delisted models", () => {
  const first = mergeModels({ previous: [], upstream: [raw("openai/a"), raw("openai/b")], today: "2026-11-24" });
  assert.equal(first.events.length, 0);
  const second = mergeModels({
    previous: first.models,
    upstream: [raw("openai/a", { pricing: { prompt: "0.000001", completion: "0.000008" } }), raw("anthropic/c")],
    today: "2026-11-25",
  });
  const types = second.events.map((e) => `${e.type}:${e.id}`).sort();
  assert.deepEqual(types, ["added:anthropic/c", "price:openai/a", "retired:openai/b"]);
  const b = second.models.find((m) => m.id === "openai/b");
  assert.equal(b.retired, "2026-11-25");
  const c = second.models.find((m) => m.id === "anthropic/c");
  assert.equal(c.firstSeen, "2026-11-25");
});

test("slugs are unique, stable and match the hub URLs", async () => {
  const { readFile } = await import("node:fs/promises");
  assert.equal(toSlug("openai/gpt-4o"), "gpt-4o");
  const data = JSON.parse(await readFile(new URL("../data/models.json", import.meta.url), "utf8"));
  const slugs = data.models.map((m) => m.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const m of data.models) assert.equal(m.slug, toSlug(m.id));
});

test("summarize renders a markdown change report", async () => {
  const { summarize } = await import("../scripts/pipeline.mjs");
  const models = [normalizeModel(raw("anthropic/c"))].map((m) => ({ ...m, firstSeen: "2026-11-25" }));
  const text = summarize([{ date: "2026-11-25", type: "added", id: "anthropic/c" }, { date: "2026-11-25", type: "price", id: "anthropic/c", field: "input", from: 3, to: 2 }], models);
  assert.match(text, /NEW: c \(Anthropic\)/);
  assert.match(text, /PRICE: c input \$3 → \$2 per 1M/);
});

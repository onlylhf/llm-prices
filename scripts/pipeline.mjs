// Normalisation + diff pipeline for llm-prices.
// This is the same code that powers https://aimodels.apphelp.net (AI Model Tracker):
// OpenRouter's public model list (https://openrouter.ai/api/v1/models, no key needed)
// is normalised to USD per 1M tokens, filtered to first-party models from major
// providers, and diffed against the previous snapshot to produce a dated changelog.
//
// - Models that disappear upstream are kept with `retired: "YYYY-MM-DD"`.
// - Files only change when a model, price or spec changes.

import { toSlug } from "./slug.mjs";

export {
  WAF_BLOCKED_FRAGMENTS,
  WAF_BLOCKED_SEGMENT_PREFIXES,
  isWafSafePath,
  isWafSafeSlug,
  providerSlug,
  toSlug,
} from "./slug.mjs";

export const SOURCE_URL = "https://openrouter.ai/api/v1/models";

export const PROVIDERS = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  "x-ai": "xAI",
  deepseek: "DeepSeek",
  qwen: "Qwen (Alibaba)",
  mistralai: "Mistral AI",
  "meta-llama": "Meta",
  meta: "Meta",
  moonshotai: "Moonshot AI",
  "z-ai": "Z.ai (Zhipu)",
  minimax: "MiniMax",
  amazon: "Amazon",
  cohere: "Cohere",
  nvidia: "NVIDIA",
  microsoft: "Microsoft",
  "bytedance-seed": "ByteDance Seed",
  tencent: "Tencent",
  baidu: "Baidu",
  xiaomi: "Xiaomi",
  perplexity: "Perplexity",
  "ai21": "AI21 Labs",
  inception: "Inception",
  stepfun: "StepFun",
};

export const MAX_CHANGELOG = 1000;

function perMillion(value) {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  // Round to 4 decimals of a dollar per 1M tokens to avoid float noise.
  return Math.round(n * 1e6 * 10000) / 10000;
}

function isoDate(epochSeconds) {
  if (!epochSeconds) return null;
  return new Date(epochSeconds * 1000).toISOString().slice(0, 10);
}

function cleanDescription(text) {
  if (!text) return "";
  const t = text.replace(/\s+/g, " ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
  if (t.length <= 420) return t;
  const cut = t.slice(0, 420);
  const end = cut.lastIndexOf(". ");
  return (end > 200 ? cut.slice(0, end + 1) : `${cut.trimEnd()}…`);
}

/** Normalises one upstream record; returns null for records we don't publish. */
export function normalizeModel(raw) {
  if (!raw || typeof raw.id !== "string") return null;
  const [providerKey] = raw.id.split("/");
  if (!PROVIDERS[providerKey]) return null;
  if (raw.id.includes(":")) return null; // :free / :extended variants duplicate the base model
  const input = perMillion(raw.pricing?.prompt);
  const output = perMillion(raw.pricing?.completion);
  if (input === null || output === null) return null;
  if (input === 0 && output === 0) return null; // free/router aliases have no price story
  const params = new Set(raw.supported_parameters ?? []);
  const name = String(raw.name ?? raw.id).replace(/^[^:]+:\s*/, "");
  return {
    id: raw.id,
    slug: toSlug(raw.id),
    name,
    provider: providerKey === "meta" ? "meta-llama" : providerKey,
    providerName: PROVIDERS[providerKey],
    released: isoDate(raw.created),
    context: raw.context_length ?? raw.top_provider?.context_length ?? null,
    maxOutput: raw.top_provider?.max_completion_tokens ?? null,
    input,
    output,
    cacheRead: perMillion(raw.pricing?.input_cache_read),
    image: perMillion(raw.pricing?.image),
    inputModalities: raw.architecture?.input_modalities ?? ["text"],
    outputModalities: raw.architecture?.output_modalities ?? ["text"],
    reasoning: params.has("reasoning") || params.has("include_reasoning"),
    tools: params.has("tools"),
    structuredOutputs: params.has("structured_outputs") || params.has("response_format"),
    openWeights: Boolean(raw.hugging_face_id),
    intelligenceIndex: raw.benchmarks?.artificial_analysis?.intelligence_index ?? null,
    description: cleanDescription(raw.description),
  };
}

const PRICE_FIELDS = ["input", "output", "cacheRead"];
const SPEC_FIELDS = ["context", "maxOutput"];

export function mergeModels({ previous, upstream, today }) {
  const prevById = new Map(previous.map((m) => [m.id, m]));
  const seen = new Set();
  const events = [];
  const merged = [];
  const firstRun = previous.length === 0;

  for (const raw of upstream) {
    const model = normalizeModel(raw);
    if (!model || seen.has(model.id)) continue;
    seen.add(model.id);
    const prev = prevById.get(model.id);
    if (!prev) {
      model.firstSeen = firstRun ? (model.released ?? today) : today;
      if (!firstRun) events.push({ date: today, type: "added", id: model.id });
    } else {
      model.firstSeen = prev.firstSeen ?? model.released ?? today;
      for (const f of PRICE_FIELDS) {
        if ((prev[f] ?? null) !== (model[f] ?? null)) {
          events.push({ date: today, type: "price", id: model.id, field: f, from: prev[f] ?? null, to: model[f] ?? null });
        }
      }
      for (const f of SPEC_FIELDS) {
        if ((prev[f] ?? null) !== (model[f] ?? null)) {
          events.push({ date: today, type: "spec", id: model.id, field: f, from: prev[f] ?? null, to: model[f] ?? null });
        }
      }
      if (prev.retired) events.push({ date: today, type: "relisted", id: model.id });
    }
    merged.push(model);
  }

  for (const prev of previous) {
    if (seen.has(prev.id)) continue;
    const retired = prev.retired ?? today;
    if (!prev.retired) events.push({ date: today, type: "retired", id: prev.id });
    merged.push({ ...prev, retired });
  }

  merged.sort((a, b) =>
    (b.released ?? "").localeCompare(a.released ?? "") || a.id.localeCompare(b.id),
  );
  return { models: merged, events };
}

/** First run: seed the release log from upstream release dates (last 120 days). */
export function seedChangelog(models, today) {
  const cutoff = new Date(Date.parse(today) - 120 * 86400000).toISOString().slice(0, 10);
  return models
    .filter((m) => m.released && m.released >= cutoff)
    .map((m) => ({ date: m.released, type: "added", id: m.id }));
}

export function sortEvents(events) {
  return events.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

function money(n) {
  return n === null || n === undefined ? "n/a" : `$${n}`;
}

export function summarize(events, models) {
  const byId = new Map(models.map((m) => [m.id, m]));
  const lines = [];
  for (const e of events) {
    const m = byId.get(e.id);
    const name = m?.name ?? e.id;
    const url = m ? `https://aimodels.apphelp.net/en/models/${m.slug}` : "";
    if (e.type === "added") {
      lines.push(`- NEW: ${name} (${m?.providerName}) — ${money(m?.input)}/1M in, ${money(m?.output)}/1M out, ${m?.context?.toLocaleString("en-US") ?? "?"} ctx ${url}`);
    } else if (e.type === "price") {
      lines.push(`- PRICE: ${name} ${e.field} ${money(e.from)} → ${money(e.to)} per 1M ${url}`);
    } else if (e.type === "spec") {
      lines.push(`- SPEC: ${name} ${e.field} ${e.from ?? "?"} → ${e.to ?? "?"} ${url}`);
    } else {
      lines.push(`- ${e.type.toUpperCase()}: ${name} ${url}`);
    }
  }
  return lines.join("\n");
}

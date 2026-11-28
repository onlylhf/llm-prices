import { MODELS, SOURCE, UPDATED } from "./snapshot.generated.js";
import type {
  CostBreakdown,
  CostOptions,
  Model,
  ModelFilter,
  ModelRef,
  RankedModel,
  Workload,
} from "./types.js";

export type { CostBreakdown, CostOptions, Model, ModelFilter, ModelRef, RankedModel, Workload } from "./types.js";

/** Date (YYYY-MM-DD) of the bundled data snapshot. */
export const updated: string = UPDATED;
/** Upstream source of the bundled data. */
export const source: string = SOURCE;
/** Human-facing hub with a page per model, comparisons and a cost calculator. */
export const HUB_URL = "https://aimodels.apphelp.net";

let dataset: readonly Model[] = MODELS;

/** Every model in the active dataset, including retired ones. */
export function allModels(): readonly Model[] {
  return dataset;
}

/** Models currently listed (not retired). */
export function models(): Model[] {
  return dataset.filter((m) => !m.retired);
}

/**
 * Swap the dataset used by every helper, e.g. with fresher data from `fetchModels()`.
 * Pass nothing to go back to the bundled snapshot.
 */
export function useModels(next?: readonly Model[]): void {
  dataset = next ?? MODELS;
}

const norm = (s: string) => s.trim().toLowerCase();
const bare = (id: string) => id.slice(id.indexOf("/") + 1);
const loose = (s: string) => norm(s).replace(/[^a-z0-9]+/g, "");

/**
 * Finds a model by id ("anthropic/claude-sonnet-4.5"), bare id ("claude-sonnet-4.5"),
 * slug, or display name ("Claude Sonnet 4.5"). Case-insensitive; active models win over retired.
 */
export function getModel(ref: ModelRef): Model | undefined {
  if (typeof ref !== "string") return ref;
  const q = norm(ref);
  if (!q) return undefined;
  const ordered = [...dataset].sort((a, b) => Number(Boolean(a.retired)) - Number(Boolean(b.retired)));
  return (
    ordered.find((m) => norm(m.id) === q) ??
    ordered.find((m) => norm(bare(m.id)) === q) ??
    ordered.find((m) => m.slug === q) ??
    ordered.find((m) => norm(m.name) === q) ??
    ordered.find((m) => loose(bare(m.id)) === loose(q) || loose(m.name) === loose(q))
  );
}

function requireModel(ref: ModelRef): Model {
  const m = getModel(ref);
  if (!m) throw new Error(`llm-prices: unknown model "${String(ref)}"`);
  return m;
}

function checkTokens(name: string, n: number): number {
  if (!Number.isFinite(n) || n < 0) throw new RangeError(`llm-prices: ${name} must be a non-negative number`);
  return n;
}

const round = (n: number) => Math.round(n * 1e10) / 1e10;

/**
 * Estimated USD cost of one request (or a whole workload).
 *
 * @example estimateCost("claude-sonnet-4.5", 10_000, 2_000).total
 */
export function estimateCost(ref: ModelRef, inputTokens: number, outputTokens = 0, options: CostOptions = {}): CostBreakdown {
  const m = requireModel(ref);
  checkTokens("inputTokens", inputTokens);
  checkTokens("outputTokens", outputTokens);
  const cached = Math.min(checkTokens("cachedInputTokens", options.cachedInputTokens ?? 0), inputTokens);
  const cacheRate = m.cacheRead ?? m.input;
  const input = round(((inputTokens - cached) * m.input) / 1e6);
  const cachedInput = round((cached * cacheRate) / 1e6);
  const output = round((outputTokens * m.output) / 1e6);
  return {
    model: m.id,
    currency: "USD",
    inputTokens,
    cachedInputTokens: cached,
    outputTokens,
    input,
    cachedInput,
    output,
    total: round(input + cachedInput + output),
  };
}

function hasProvider(m: Model, provider: string | string[]): boolean {
  const list = (Array.isArray(provider) ? provider : [provider]).map(norm);
  return list.includes(norm(m.provider)) || list.includes(norm(m.providerName));
}

/** Models matching every given criterion, newest first. */
export function filterModels(filter: ModelFilter = {}): Model[] {
  const q = filter.search ? norm(filter.search) : "";
  return dataset
    .filter((m) => filter.includeRetired || !m.retired)
    .filter((m) => !filter.provider || hasProvider(m, filter.provider))
    .filter((m) => filter.minContext === undefined || (m.context ?? 0) >= filter.minContext)
    .filter((m) => filter.minOutput === undefined || (m.maxOutput ?? 0) >= filter.minOutput)
    .filter((m) => filter.maxInputPrice === undefined || m.input <= filter.maxInputPrice)
    .filter((m) => filter.maxOutputPrice === undefined || m.output <= filter.maxOutputPrice)
    .filter((m) => filter.reasoning === undefined || m.reasoning === filter.reasoning)
    .filter((m) => filter.tools === undefined || m.tools === filter.tools)
    .filter((m) => filter.structuredOutputs === undefined || m.structuredOutputs === filter.structuredOutputs)
    .filter((m) => filter.openWeights === undefined || m.openWeights === filter.openWeights)
    .filter((m) => filter.vision === undefined || m.inputModalities.includes("image") === filter.vision)
    .filter((m) => !filter.releasedAfter || (m.released ?? "") >= filter.releasedAfter)
    .filter((m) => !q || norm(m.id).includes(q) || norm(m.name).includes(q))
    .sort((a, b) => (b.released ?? "").localeCompare(a.released ?? "") || a.id.localeCompare(b.id));
}

/** Default workload for ranking: a typical chat/RAG mix of 3 input tokens per output token. */
export const DEFAULT_WORKLOAD: Workload = { inputTokens: 750_000, outputTokens: 250_000 };

/** Ranks models (cheapest first) by the cost of `workload` (default: 750K in + 250K out). */
export function rankByCost(filter: ModelFilter = {}, workload: Workload = DEFAULT_WORKLOAD): RankedModel[] {
  return filterModels(filter)
    .map((model) => ({
      model,
      cost: estimateCost(model, workload.inputTokens, workload.outputTokens, { cachedInputTokens: workload.cachedInputTokens }),
    }))
    .sort((a, b) => a.cost.total - b.cost.total || a.model.id.localeCompare(b.model.id));
}

/** The cheapest model(s) matching `filter` for `workload`. */
export function cheapest(filter: ModelFilter = {}, workload: Workload = DEFAULT_WORKLOAD, limit = 1): RankedModel[] {
  return rankByCost(filter, workload).slice(0, Math.max(0, limit));
}

/** Side-by-side cost of the same workload on several models, cheapest first. */
export function compare(refs: ModelRef[], workload: Workload = DEFAULT_WORKLOAD): RankedModel[] {
  return refs
    .map((ref) => {
      const model = requireModel(ref);
      return { model, cost: estimateCost(model, workload.inputTokens, workload.outputTokens, { cachedInputTokens: workload.cachedInputTokens }) };
    })
    .sort((a, b) => a.cost.total - b.cost.total);
}

/** Largest number of input tokens that fits in `budgetUsd` (with outputs in the given ratio). */
export function tokensForBudget(ref: ModelRef, budgetUsd: number, outputPerInput = 1 / 3): { inputTokens: number; outputTokens: number } {
  const m = requireModel(ref);
  const perInputToken = (m.input + m.output * outputPerInput) / 1e6;
  const inputTokens = perInputToken > 0 ? Math.floor(budgetUsd / perInputToken) : Number.POSITIVE_INFINITY;
  return { inputTokens, outputTokens: Math.floor(inputTokens * outputPerInput) };
}

/**
 * Very rough token estimate for planning (≈ 4 characters per token for English,
 * ≈ 1 token per CJK character). Use the provider's tokenizer for billing-grade numbers.
 */
export function estimateTokens(text: string): number {
  let cjk = 0;
  for (const ch of text) if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/.test(ch)) cjk++;
  const rest = [...text].length - cjk;
  return cjk + Math.ceil(rest / 4);
}

/** Public URL of the model's page (specs, cost calculator, alternatives) on the AI Model Tracker hub. */
export function modelUrl(ref: ModelRef): string {
  return `${HUB_URL}/en/models/${requireModel(ref).slug}`;
}

/** Formats a USD amount for display: $12.30, $0.0042. */
export function formatUsd(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "$0";
  if (Math.abs(n) >= 1) return `$${n.toFixed(2)}`;
  return `$${Number(n.toPrecision(3))}`;
}

/** Default location of the always-fresh data file (published from this repo's main branch). */
export const DEFAULT_DATA_URL = "https://cdn.jsdelivr.net/gh/onlylhf/llm-prices@main/data/models.json";

/**
 * Downloads the latest dataset (refreshed daily). Pass `{ use: true }` to make every helper use it.
 * Works in Node 18+, Deno, Bun, browsers and edge runtimes (uses global `fetch`).
 */
export async function fetchModels(options: { url?: string; fetch?: typeof fetch; use?: boolean } = {}): Promise<Model[]> {
  const doFetch = options.fetch ?? globalThis.fetch;
  if (!doFetch) throw new Error("llm-prices: no fetch implementation available");
  const res = await doFetch(options.url ?? DEFAULT_DATA_URL);
  if (!res.ok) throw new Error(`llm-prices: data download failed (${res.status})`);
  const body = (await res.json()) as { models?: Model[] };
  if (!Array.isArray(body.models)) throw new Error("llm-prices: unexpected data format");
  if (options.use) useModels(body.models);
  return body.models;
}

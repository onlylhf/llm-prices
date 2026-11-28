/** One LLM API model. All prices are USD per 1 million tokens. */
export interface Model {
  /** Canonical id, e.g. "anthropic/claude-sonnet-4.5" (OpenRouter-style `provider/model`). */
  id: string;
  /** URL slug on https://aimodels.apphelp.net/en/models/<slug>. */
  slug: string;
  /** Human-readable name, e.g. "Claude Sonnet 4.5". */
  name: string;
  /** Provider key, e.g. "anthropic", "google", "openai". */
  provider: string;
  /** Provider display name, e.g. "Anthropic". */
  providerName: string;
  /** Release date (YYYY-MM-DD) when known. */
  released: string | null;
  /** Context window in tokens. */
  context: number | null;
  /** Maximum output tokens per request. */
  maxOutput: number | null;
  /** USD per 1M input (prompt) tokens. */
  input: number;
  /** USD per 1M output (completion) tokens. */
  output: number;
  /** USD per 1M cached input tokens (prompt-cache read), when offered. */
  cacheRead: number | null;
  inputModalities: string[];
  outputModalities: string[];
  /** Supports reasoning / thinking tokens. */
  reasoning: boolean;
  /** Supports tool / function calling. */
  tools: boolean;
  /** Supports JSON schema / structured outputs. */
  structuredOutputs: boolean;
  /** Weights are openly available (Hugging Face). */
  openWeights: boolean;
  /** Artificial Analysis Intelligence Index, when published. */
  intelligenceIndex: number | null;
  /** Date this dataset first saw the model (YYYY-MM-DD). */
  firstSeen: string;
  /** Date the model disappeared from the source, if retired. */
  retired?: string;
}

/** A model reference: a Model object, its id ("google/gemini-2.5-pro"), slug, bare name ("gpt-4o") or display name. */
export type ModelRef = string | Model;

export interface CostOptions {
  /** How many of the input tokens are served from the prompt cache (billed at `cacheRead`). Default 0. */
  cachedInputTokens?: number;
}

export interface CostBreakdown {
  model: string;
  currency: "USD";
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  /** Cost of the uncached input tokens. */
  input: number;
  /** Cost of the cached input tokens. */
  cachedInput: number;
  /** Cost of the output tokens. */
  output: number;
  /** input + cachedInput + output. */
  total: number;
}

export interface Workload {
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens?: number;
}

export interface ModelFilter {
  /** Provider key(s), e.g. "anthropic" or ["google", "x-ai"]. Case-insensitive. */
  provider?: string | string[];
  /** Minimum context window in tokens. */
  minContext?: number;
  /** Minimum max-output tokens. */
  minOutput?: number;
  /** Maximum USD per 1M input tokens. */
  maxInputPrice?: number;
  /** Maximum USD per 1M output tokens. */
  maxOutputPrice?: number;
  reasoning?: boolean;
  tools?: boolean;
  structuredOutputs?: boolean;
  openWeights?: boolean;
  /** Accepts image input. */
  vision?: boolean;
  /** Released on or after this date (YYYY-MM-DD). */
  releasedAfter?: string;
  /** Include models that are no longer listed by the source. Default false. */
  includeRetired?: boolean;
  /** Free-text match on id / name. */
  search?: string;
}

export interface RankedModel {
  model: Model;
  cost: CostBreakdown;
}

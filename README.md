<h1 align="center">llm-prices</h1>

<p align="center">
  <b>Every major LLM API's price, context window and specs — as daily-updated JSON + CSV,<br/>plus a tiny zero-dependency TypeScript library to estimate what your prompts cost.</b>
</p>

<p align="center">
  <a href="https://github.com/onlylhf/llm-prices/actions/workflows/refresh-data.yml"><img alt="daily data refresh" src="https://github.com/onlylhf/llm-prices/actions/workflows/refresh-data.yml/badge.svg"></a>
  <a href="https://github.com/onlylhf/llm-prices/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/onlylhf/llm-prices/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="zero dependencies" src="https://img.shields.io/badge/dependencies-0-brightgreen">
  <a href="LICENSE"><img alt="code: MIT" src="https://img.shields.io/badge/code-MIT-blue"></a>
  <a href="DATA_LICENSE.md"><img alt="data: CC BY 4.0" src="https://img.shields.io/badge/data-CC%20BY%204.0-lightgrey"></a>
</p>

<p align="center">
<!-- auto:badges:start -->
[![models](https://img.shields.io/badge/models-265-blue)](data/models.json) [![updated](https://img.shields.io/badge/data-2026--12--17-brightgreen)](data/changelog.json)
<!-- auto:badges:end -->
</p>

<p align="center">
  🌐 <a href="https://aimodels.apphelp.net"><b>Browse it: AI Model Tracker</b></a> — a page per model, side-by-side comparisons, “cheapest model for X” and a token-cost calculator, in 6 languages.
</p>

<!-- auto:stats:start -->
**265 models · 21 providers · updated 2026-12-17**
<!-- auto:stats:end -->

---

- 📦 **Data you can just download** — [`data/models.json`](data/models.json), [`data/models.csv`](data/models.csv) and a dated [`data/changelog.json`](data/changelog.json) of new models, price cuts and spec changes.
- 🔄 **Fresh every day** — a GitHub Action re-pulls prices every morning and commits only when something changed, so `git log data/` *is* the price history.
- 🧮 **`estimateCost()` in one line** — input, cached-input and output tokens, USD, with ESM + CommonJS builds and full types. No dependencies, works offline (data is bundled), in Node, Deno, Bun, browsers and edge runtimes.
- 🔎 **Find the right model** — `cheapest()`, `filterModels()`, `compare()` by context window, vision, reasoning, tool calling, open weights, provider or budget.
- 💻 **CLI** — `npx github:onlylhf/llm-prices claude-sonnet-4.5 10k 2k`.

## Quickstart

```bash
npm i github:onlylhf/llm-prices
```

```ts
import { estimateCost, getModel, cheapest, compare, formatUsd } from "llm-prices";

// 1. What does one request cost?
const cost = estimateCost("anthropic/claude-sonnet-4.5", 12_000, 1_500);
console.log(formatUsd(cost.total)); // e.g. "$0.0585"

// Prompt caching: 10k of the 12k input tokens hit the cache
estimateCost("claude-sonnet-4.5", 12_000, 1_500, { cachedInputTokens: 10_000 });

// 2. Look a model up by id, bare id, slug or display name
getModel("gemini-2.5-pro"); // → { id, name, input, output, cacheRead, context, maxOutput, reasoning, tools, … }

// 3. Cheapest vision model with ≥ 1M context and tool calling, for 2M in + 500K out per day
cheapest({ vision: true, tools: true, minContext: 1_000_000 }, { inputTokens: 2e6, outputTokens: 5e5 }, 3);

// 4. Same workload, several models, cheapest first
compare(["gpt-4o", "claude-sonnet-4.5", "deepseek/deepseek-chat"], { inputTokens: 1e6, outputTokens: 2e5 });
```

CommonJS works too: `const { estimateCost } = require("llm-prices")`.

**Always-fresh data without upgrading the package:**

```ts
import { fetchModels, estimateCost } from "llm-prices";
await fetchModels({ use: true }); // downloads today's data/models.json; every helper now uses it
```

**No JavaScript? Use the files directly:**

```bash
curl -sL https://cdn.jsdelivr.net/gh/onlylhf/llm-prices@main/data/models.csv -o llm-prices.csv
# DuckDB: cheapest models with ≥ 200K context
duckdb -c "select id, input_per_1m, output_per_1m from 'llm-prices.csv' where context >= 200000 order by input_per_1m limit 10"
```

```python
import json, urllib.request
url = "https://cdn.jsdelivr.net/gh/onlylhf/llm-prices@main/data/models.json"
models = {m["id"]: m for m in json.load(urllib.request.urlopen(url))["models"] if not m.get("retired")}
m = models["anthropic/claude-sonnet-4.5"]
print((12_000 * m["input"] + 1_500 * m["output"]) / 1e6)
```

## CLI

```text
$ npx github:onlylhf/llm-prices claude-sonnet-4.5 10k 2k
Claude Sonnet 4.5 (anthropic/claude-sonnet-4.5) — Anthropic
  price     $3.00 in · $15.00 out · $0.3 cached per 1M tokens
  context   1M · max output 64K
  cost      10K in + 2K out = $0.06
  details   https://aimodels.apphelp.net/en/models/anthropic-claude-sonnet-4-5

$ npx github:onlylhf/llm-prices cheapest --min-context 128k --tools --limit 5
$ npx github:onlylhf/llm-prices compare gpt-4o claude-sonnet-4.5 gemini-2.5-pro --in 1m --out 200k
$ npx github:onlylhf/llm-prices list --provider deepseek --json
```

## Popular models

Newest three models from each major provider. Prices in USD per 1M tokens. Click a name for the full spec sheet,
cost calculator and cheaper alternatives on [AI Model Tracker](https://aimodels.apphelp.net).

<!-- auto:popular:start -->
| Model | Provider | Input / 1M | Output / 1M | Cached input / 1M | Context | id |
|---|---|--:|--:|--:|--:|---|
| [GPT-6.3 Astra](https://aimodels.apphelp.net/en/models/gpt-6-3-astra) | OpenAI | $8.00 | $40.00 | $0.4 | 1.05M | `openai/gpt-6.3-astra` |
| [GPT-6.2 Astra](https://aimodels.apphelp.net/en/models/gpt-6-2-astra) | OpenAI | $8.00 | $40.00 | $0.4 | 1.05M | `openai/gpt-6.2-astra` |
| [GPT-6.2 Astra Pro](https://aimodels.apphelp.net/en/models/gpt-6-2-astra-pro) | OpenAI | $8.00 | $40.00 | $0.4 | 1.05M | `openai/gpt-6.2-astra-pro` |
| [Claude Fable 5.2](https://aimodels.apphelp.net/en/models/anthropic-claude-fable-5-2) | Anthropic | $8.00 | $40.00 | $0.2 | 1M | `anthropic/claude-fable-5.2` |
| [Claude Mythos 5.2](https://aimodels.apphelp.net/en/models/anthropic-claude-mythos-5-2) | Anthropic | $8.00 | $40.00 | $0.2 | 1M | `anthropic/claude-mythos-5.2` |
| [Claude Mythos 5](https://aimodels.apphelp.net/en/models/anthropic-claude-mythos-5) | Anthropic | $10.00 | $50.00 | $1.00 | 1M | `anthropic/claude-mythos-5` |
| [Nano Banana 3](https://aimodels.apphelp.net/en/models/google-gemini-nano-banana-3) | Google | $1.50 | $7.50 | — | 131K | `google/gemini-nano-banana-3` |
| [Gemini 4 Neon](https://aimodels.apphelp.net/en/models/google-gemini-4-neon) | Google | $3.00 | $15.00 | $0.15 | 1.05M | `google/gemini-4-neon` |
| [Gemini 4 Hydrogen](https://aimodels.apphelp.net/en/models/google-gemini-4-hydrogen) | Google | $1.50 | $7.50 | $0.075 | 1.05M | `google/gemini-4-hydrogen` |
| [Grok 4.7](https://aimodels.apphelp.net/en/models/x-ai-grok-4-7) | xAI | $2.00 | $6.00 | $0.5 | 500K | `x-ai/grok-4.7` |
| [Grok 4.6](https://aimodels.apphelp.net/en/models/x-ai-grok-4-6) | xAI | $2.00 | $6.00 | $0.5 | 500K | `x-ai/grok-4.6` |
| [Grok 4.5](https://aimodels.apphelp.net/en/models/x-ai-grok-4-5) | xAI | $2.00 | $6.00 | $0.3 | 500K | `x-ai/grok-4.5` |
| [DeepSeek V4.1 Flash 1214](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1214) | DeepSeek | $0.034 | $0.46 | $0.009 | 1.05M | `deepseek/deepseek-v4.1-flash-1214` |
| [DeepSeek V4.1 Flash 1017](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1017) | DeepSeek | $0.045 | $0.25 | $0.0025 | 1.05M | `deepseek/deepseek-v4.1-flash-1017` |
| [DeepSeek V4.1 Flash](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash) | DeepSeek | $0.05 | $0.48 | $0.018 | 1.05M | `deepseek/deepseek-v4.1-flash` |
| [Qwen3.8 Flash Next](https://aimodels.apphelp.net/en/models/qwen-qwen3-8-flash-next) | Qwen (Alibaba) | $0.15 | $0.5 | $0.03 | 262K | `qwen/qwen3.8-flash-next` |
| [Qwen4 35B A3B](https://aimodels.apphelp.net/en/models/qwen-qwen4-35b-a3b) | Qwen (Alibaba) | $0.024 | $0.144 | $0.0012 | 1.05M | `qwen/qwen4-35b-a3b` |
| [Qwen4 Max](https://aimodels.apphelp.net/en/models/qwen-qwen4-max) | Qwen (Alibaba) | $1.43 | $4.28 | $0.0713 | 1M | `qwen/qwen4-max` |
| [Pixtral Large 2502](https://aimodels.apphelp.net/en/models/mistralai-pixtral-large-2502) | Mistral AI | $2.00 | $6.00 | — | 128K | `mistralai/pixtral-large-2502` |
| [Mistral Large 4](https://aimodels.apphelp.net/en/models/mistralai-mistral-large-4-0) | Mistral AI | $0.7 | $2.10 | $0.07 | 1.05M | `mistralai/mistral-large-4-0` |
| [Mistral Medium 3.5](https://aimodels.apphelp.net/en/models/mistralai-mistral-medium-3-5) | Mistral AI | $1.50 | $7.50 | — | 262K | `mistralai/mistral-medium-3-5` |
| [Muse Ember 1.1](https://aimodels.apphelp.net/en/models/meta-muse-ember-1-1) | Meta | $0.07 | $0.35 | $0.002 | 1.05M | `meta/muse-ember-1.1` |
| [Muse Ember](https://aimodels.apphelp.net/en/models/meta-muse-ember) | Meta | $0.1 | $0.5 | $0.004 | 1.05M | `meta/muse-ember` |
| [Muse Spark Open](https://aimodels.apphelp.net/en/models/meta-muse-spark-open) | Meta | $1.25 | $4.25 | $0.15 | 1.05M | `meta/muse-spark-open` |
| [Kimi K3.1 Pro](https://aimodels.apphelp.net/en/models/moonshotai-kimi-k3-1-pro) | Moonshot AI | $0.21 | $8.10 | $0.18 | 1.05M | `moonshotai/kimi-k3.1-pro` |
| [Kimi K3](https://aimodels.apphelp.net/en/models/moonshotai-kimi-k3) | Moonshot AI | $0.192 | $15.90 | $0.182 | 1.05M | `moonshotai/kimi-k3` |
| [Kimi K2.7 Code](https://aimodels.apphelp.net/en/models/moonshotai-kimi-k2-7-code) | Moonshot AI | $0.63 | $3.50 | $0.15 | 262K | `moonshotai/kimi-k2.7-code` |
| [GLM 5.4](https://aimodels.apphelp.net/en/models/z-ai-glm-5-4) | Z.ai (Zhipu) | $1.40 | $4.40 | $0.26 | 1.05M | `z-ai/glm-5.4` |
| [GLM 5.3 FlashX Legal](https://aimodels.apphelp.net/en/models/z-ai-glm-5-3-flashx-legal) | Z.ai (Zhipu) | $0.37 | $1.25 | $0.075 | 1.05M | `z-ai/glm-5.3-flashx-legal` |
| [GLM 5.3 Prime](https://aimodels.apphelp.net/en/models/z-ai-glm-5-3-prime) | Z.ai (Zhipu) | $1.68 | $5.28 | $0.336 | 1M | `z-ai/glm-5.3-prime` |
<!-- auto:popular:end -->

### Cheapest models with ≥ 128K context and tool calling

Ranked by a typical 3:1 input:output mix. Full rankings by use case: [cheapest model for coding, vision, 1M context…](https://aimodels.apphelp.net/en/cheapest).

<!-- auto:cheapest:start -->
| # | Model | Provider | Input / 1M | Output / 1M | Context | 1M in + 250K out |
|--:|---|---|--:|--:|--:|--:|
| 1 | [Mistral Nemo](https://aimodels.apphelp.net/en/models/mistralai-mistral-nemo) | Mistral AI | $0.029 | $0.03 | 131K | $0.0365 |
| 2 | [Qwen4 35B A3B](https://aimodels.apphelp.net/en/models/qwen-qwen4-35b-a3b) | Qwen (Alibaba) | $0.024 | $0.144 | 1.05M | $0.06 |
| 3 | [gpt-oss-20b](https://aimodels.apphelp.net/en/models/gpt-oss-20b) | OpenAI | $0.03 | $0.13 | 131K | $0.0625 |
| 4 | [Qwen3.7 Flash](https://aimodels.apphelp.net/en/models/qwen-qwen3-7-flash) | Qwen (Alibaba) | $0.03 | $0.13 | 1M | $0.0625 |
| 5 | [Llama 3.1 8B Instruct](https://aimodels.apphelp.net/en/models/meta-llama-llama-3-1-8b-instruct) | Meta | $0.05 | $0.08 | 131K | $0.07 |
| 6 | [Nemotron 3.5 Lightning](https://aimodels.apphelp.net/en/models/nvidia-nemotron-3-5-lightning) | NVIDIA | $0.03 | $0.15 | 1.05M | $0.0675 |
| 7 | [Nova Micro 1.0](https://aimodels.apphelp.net/en/models/amazon-nova-micro-v1) | Amazon | $0.035 | $0.14 | 128K | $0.07 |
| 8 | [Command R7B (12-2024)](https://aimodels.apphelp.net/en/models/cohere-command-r7b-12-2024) | Cohere | $0.0375 | $0.15 | 128K | $0.075 |
| 9 | [Gemma 3 12B](https://aimodels.apphelp.net/en/models/google-gemma-3-12b-it) | Google | $0.05 | $0.15 | 131K | $0.0875 |
| 10 | [DeepSeek V4 Flash 0731](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-flash-0731) | DeepSeek | $0.06 | $0.18 | 1.05M | $0.105 |
<!-- auto:cheapest:end -->

### What changed in the last 7 days

<!-- auto:changes:start -->
- 2026-12-17 · [DeepSeek V4 Pro 0423](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-pro) input: $0.592 → $0.612 / 1M
- 2026-12-17 · [DeepSeek V4 Pro 0423](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-pro) output: $1.52 → $1.51 / 1M
- 2026-12-17 · [DeepSeek V4.1 Flash 1017](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1017) input: $0.036 → $0.045 / 1M
- 2026-12-17 · [DeepSeek V4.1 Flash 1017](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1017) output: $0.5 → $0.25 / 1M
- 2026-12-17 · [DeepSeek V4.1 Flash 1017](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1017) cached input: $0.01 → $0.0025 / 1M
- 2026-12-17 · [DeepSeek V4.1 Flash 1214](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1214) input: $0.3 → $0.034 / 1M
- 2026-12-17 · [DeepSeek V4.1 Flash 1214](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1214) output: $1.20 → $0.46 / 1M
- 2026-12-17 · [DeepSeek V4.1 Flash 1214](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1214) cached input: $0.006 → $0.009 / 1M
- 2026-12-17 · 🆕 [Muse Ember 1.1](https://aimodels.apphelp.net/en/models/meta-muse-ember-1-1) — $0.07 in / $0.35 out, 1.05M context
- 2026-12-17 · [Qwen3 Next 80B A3B Instruct](https://aimodels.apphelp.net/en/models/qwen-qwen3-next-80b-a3b-instruct) input: $0.09 → $0.1 / 1M
- 2026-12-17 · [Qwen3 Next 80B A3B Instruct](https://aimodels.apphelp.net/en/models/qwen-qwen3-next-80b-a3b-instruct) cached input: — → $0.07 / 1M
- 2026-12-17 · [Qwen3 Next 80B A3B Instruct](https://aimodels.apphelp.net/en/models/qwen-qwen3-next-80b-a3b-instruct) max output: 16K → 236K
- 2026-12-17 · [Qwen3 VL 235B A22B Instruct](https://aimodels.apphelp.net/en/models/qwen-qwen3-vl-235b-a22b-instruct) input: $0.2 → $0.21 / 1M
- 2026-12-17 · [Qwen3 VL 235B A22B Instruct](https://aimodels.apphelp.net/en/models/qwen-qwen3-vl-235b-a22b-instruct) output: $0.88 → $1.90 / 1M
- 2026-12-17 · [Qwen3 VL 235B A22B Instruct](https://aimodels.apphelp.net/en/models/qwen-qwen3-vl-235b-a22b-instruct) cached input: $0.11 → $0.1 / 1M
- 2026-12-17 · [Qwen3 VL 235B A22B Instruct](https://aimodels.apphelp.net/en/models/qwen-qwen3-vl-235b-a22b-instruct) max output: 16K → 33K
- 2026-12-17 · [Qwen3.5-35B-A3B](https://aimodels.apphelp.net/en/models/qwen-qwen3-5-35b-a3b) input: $0.15 → $0.065 / 1M
- 2026-12-17 · [Qwen3.5-35B-A3B](https://aimodels.apphelp.net/en/models/qwen-qwen3-5-35b-a3b) output: $1.00 → $0.75 / 1M
- 2026-12-17 · [Qwen3.5-35B-A3B](https://aimodels.apphelp.net/en/models/qwen-qwen3-5-35b-a3b) cached input: $0.05 → $0.0325 / 1M
- 2026-12-17 · [Qwen3.5-35B-A3B](https://aimodels.apphelp.net/en/models/qwen-qwen3-5-35b-a3b) max output: 236K → 131K
- … and 214 more in [`data/changelog.json`](data/changelog.json)
<!-- auto:changes:end -->

Subscribe to price changes and new models: [RSS feed](https://aimodels.apphelp.net/feed.xml) or ⭐ star / 👀 watch this repo.

## Price badges

The SVGs live in this repo's `badges/` folder and are regenerated daily with the data.

<!-- auto:live-badges:start -->
| Model | Price | Context |
|---|---|---|
| [GPT-6.3 Astra](https://aimodels.apphelp.net/en/models/gpt-6-3-astra) | [![GPT-6.3 Astra API price](badges/gpt-6-3-astra.svg)](https://aimodels.apphelp.net/en/models/gpt-6-3-astra) | [![GPT-6.3 Astra context window](badges/gpt-6-3-astra-context.svg)](https://aimodels.apphelp.net/en/models/gpt-6-3-astra) |
| [Claude Fable 5.2](https://aimodels.apphelp.net/en/models/anthropic-claude-fable-5-2) | [![Claude Fable 5.2 API price](badges/anthropic-claude-fable-5-2.svg)](https://aimodels.apphelp.net/en/models/anthropic-claude-fable-5-2) | [![Claude Fable 5.2 context window](badges/anthropic-claude-fable-5-2-context.svg)](https://aimodels.apphelp.net/en/models/anthropic-claude-fable-5-2) |
| [Nano Banana 3](https://aimodels.apphelp.net/en/models/google-gemini-nano-banana-3) | [![Nano Banana 3 API price](badges/google-gemini-nano-banana-3.svg)](https://aimodels.apphelp.net/en/models/google-gemini-nano-banana-3) | [![Nano Banana 3 context window](badges/google-gemini-nano-banana-3-context.svg)](https://aimodels.apphelp.net/en/models/google-gemini-nano-banana-3) |
| [Grok 4.7](https://aimodels.apphelp.net/en/models/x-ai-grok-4-7) | [![Grok 4.7 API price](badges/x-ai-grok-4-7.svg)](https://aimodels.apphelp.net/en/models/x-ai-grok-4-7) | [![Grok 4.7 context window](badges/x-ai-grok-4-7-context.svg)](https://aimodels.apphelp.net/en/models/x-ai-grok-4-7) |
| [DeepSeek V4.1 Flash 1214](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1214) | [![DeepSeek V4.1 Flash 1214 API price](badges/deepseek-deepseek-v4-1-flash-1214.svg)](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1214) | [![DeepSeek V4.1 Flash 1214 context window](badges/deepseek-deepseek-v4-1-flash-1214-context.svg)](https://aimodels.apphelp.net/en/models/deepseek-deepseek-v4-1-flash-1214) |
| [Qwen3.8 Flash Next](https://aimodels.apphelp.net/en/models/qwen-qwen3-8-flash-next) | [![Qwen3.8 Flash Next API price](badges/qwen-qwen3-8-flash-next.svg)](https://aimodels.apphelp.net/en/models/qwen-qwen3-8-flash-next) | [![Qwen3.8 Flash Next context window](badges/qwen-qwen3-8-flash-next-context.svg)](https://aimodels.apphelp.net/en/models/qwen-qwen3-8-flash-next) |
<!-- auto:live-badges:end -->

### Embed a badge elsewhere

Use the model's `<slug>` — the file name in `badges/`, same as its `aimodels.apphelp.net/en/models/<slug>` page:

```markdown
[![Price](https://raw.githubusercontent.com/onlylhf/llm-prices/main/badges/<slug>.svg)](https://aimodels.apphelp.net/en/models/<slug>)
[![Context window](https://raw.githubusercontent.com/onlylhf/llm-prices/main/badges/<slug>-context.svg)](https://aimodels.apphelp.net/en/models/<slug>)
```

```html
<a href="https://aimodels.apphelp.net/en/models/<slug>"><img alt="price" src="https://raw.githubusercontent.com/onlylhf/llm-prices/main/badges/<slug>.svg"></a>
<a href="https://aimodels.apphelp.net/en/models/<slug>"><img alt="context window" src="https://raw.githubusercontent.com/onlylhf/llm-prices/main/badges/<slug>-context.svg"></a>
```

Badges update when the data updates (daily); note that `raw.githubusercontent.com` may cache for a few minutes.

## API

| Function | Returns |
|---|---|
| `estimateCost(model, inputTokens, outputTokens?, { cachedInputTokens? })` | `{ model, currency, input, cachedInput, output, total, … }` in USD |
| `getModel(ref)` | `Model \| undefined` — `ref` = id, bare id, slug or display name (case-insensitive) |
| `models()` / `allModels()` | active models / every model incl. retired |
| `filterModels(filter)` | models matching `{ provider, minContext, minOutput, maxInputPrice, maxOutputPrice, vision, reasoning, tools, structuredOutputs, openWeights, releasedAfter, search, includeRetired }`, newest first |
| `cheapest(filter?, workload?, limit = 1)` / `rankByCost(filter?, workload?)` | `{ model, cost }[]`, cheapest first (default workload 750K in + 250K out) |
| `compare(refs, workload?)` | `{ model, cost }[]` for the given models, cheapest first |
| `tokensForBudget(model, usd, outputPerInput = 1/3)` | how many tokens a budget buys |
| `estimateTokens(text)` | rough token count (≈4 chars/token, 1/CJK char) — planning only |
| `modelUrl(model)` | the model's page on aimodels.apphelp.net |
| `fetchModels({ url?, fetch?, use? })` | downloads the latest data; `use: true` swaps it in |
| `useModels(models?)` | use your own dataset (or reset to the bundled snapshot) |
| `formatUsd(n)`, `updated`, `source` | helpers / snapshot metadata |

Unknown models throw (`estimateCost`, `compare`) or return `undefined` (`getModel`) — no silent zeros.

## Data schema

`data/models.json` → `{ source, updated, models: Model[] }`. Every price is **USD per 1 million tokens**.

| Field | Type | Example | Notes |
|---|---|---|---|
| `id` | string | `anthropic/claude-sonnet-4.5` | `provider/model`, stable key |
| `slug` | string | `anthropic-claude-sonnet-4-5` | page at `aimodels.apphelp.net/en/models/<slug>` |
| `name` | string | `Claude Sonnet 4.5` | display name |
| `provider` / `providerName` | string | `anthropic` / `Anthropic` | |
| `released` | date \| null | `2025-09-29` | upstream release date |
| `context` | int \| null | `1000000` | context window, tokens |
| `maxOutput` | int \| null | `64000` | max output tokens per request |
| `input` / `output` | number | `3` / `15` | USD per 1M input / output tokens |
| `cacheRead` | number \| null | `0.3` | USD per 1M cached input tokens |
| `image` | number \| null | | USD per input image, when billed separately |
| `inputModalities` / `outputModalities` | string[] | `["text","image"]` | |
| `reasoning`, `tools`, `structuredOutputs`, `openWeights` | boolean | | capabilities |
| `intelligenceIndex` | number \| null | `63.2` | Artificial Analysis index, when available |
| `description` | string | | short upstream description |
| `firstSeen` | date | `2025-09-29` | first day this dataset listed the model |
| `retired` | date? | `2026-11-28` | set when the model disappeared upstream; kept so links never break |

`data/models.csv` — active models only, snake_case columns:
`id, name, provider, provider_name, input_per_1m, output_per_1m, cached_input_per_1m, context, max_output, released, first_seen, reasoning, tools, structured_outputs, vision, open_weights, url`.

`data/changelog.json` → `{ events: { date, type: "added" | "price" | "spec" | "retired" | "relisted", id, field?, from?, to? }[] }`, newest first.

## How it works

```text
OpenRouter public models API ──► scripts/pipeline.mjs ──► data/models.json + changelog.json
  (no key, ~daily)                normalise to $/1M,          │
                                  first-party models only,    ├─► data/models.csv
                                  diff vs yesterday           ├─► src/snapshot.generated.ts (bundled in the npm package)
                                                              └─► README tables (this page)
```

- **Source:** [OpenRouter's public model list](https://openrouter.ai/api/v1/models) — one consistent schema for 20+ providers. Only first-party models from major labs are kept (OpenAI, Anthropic, Google, xAI, DeepSeek, Qwen, Mistral, Meta, Moonshot, Z.ai, MiniMax, Amazon, Cohere, NVIDIA, Microsoft, ByteDance Seed, Tencent, Baidu, Xiaomi, Perplexity, AI21, StepFun…); `:free`/`:extended` variants and zero-priced router aliases are dropped.
- **Same pipeline as [aimodels.apphelp.net](https://aimodels.apphelp.net)**, so the site, the browser extension and this repo always agree.
- **Safety rails:** the refresh refuses to write if upstream returns < 50 models or the active count drops by > 30 %.
- **Caveat:** prices are what OpenRouter lists for each model (usually the provider's list price). Batch discounts, regional pricing, long-context surcharges and free tiers are not modelled. Always check the provider before committing budget.

## Why another pricing list?

| | llm-prices | Provider pricing pages | Hand-maintained lists / blog posts |
|---|---|---|---|
| All major providers in one schema | ✅ | ❌ one each | ⚠️ partial |
| Machine-readable (JSON + CSV + npm) | ✅ | ❌ HTML | ⚠️ sometimes |
| Updated automatically every day | ✅ | ✅ | ❌ goes stale |
| Price-change history | ✅ `changelog.json` + git | ❌ | ❌ |
| Context window, max output, capabilities | ✅ | ⚠️ scattered | ⚠️ |
| Cost calculator library + CLI, zero deps | ✅ | ❌ | ❌ |
| Human-friendly pages, 6 languages | ✅ [aimodels.apphelp.net](https://aimodels.apphelp.net) | ✅ | ⚠️ |

## Related

- 🌐 **[AI Model Tracker](https://aimodels.apphelp.net)** — the website built on this data: [newest models](https://aimodels.apphelp.net/en/new), [comparisons](https://aimodels.apphelp.net/en/compare), [providers](https://aimodels.apphelp.net/en/providers), [cheapest model for X](https://aimodels.apphelp.net/en/cheapest), [open data / API](https://aimodels.apphelp.net/en/open-data).
- 🧩 **AppHelp Chrome extension** — LLM price lookup + token-cost calculator in your toolbar, plus JSON/Base64/JWT tools. *Chrome Web Store listing coming soon.*
- 🧰 **[AppHelp](https://apphelp.net)** — privacy-first, in-browser developer tools (JSON, encoders, cURL converters, PDF…).

## Contributing

Issues and PRs are welcome — wrong price, missing provider, new helper, better docs. See [CONTRIBUTING.md](CONTRIBUTING.md).
Please don't hand-edit `data/` (it is regenerated daily); fix the pipeline in `scripts/pipeline.mjs` instead.

## License

- **Code:** [MIT](LICENSE).
- **Data** (`data/`): [CC BY 4.0](DATA_LICENSE.md) — free for any use, including commercial. Attribution: *“LLM price data: [AI Model Tracker by AppHelp](https://aimodels.apphelp.net)”*.

If this saved you an afternoon of copying prices from five pricing pages, a ⭐ helps others find it.

#!/usr/bin/env node
import { cheapest, compare, estimateCost, filterModels, formatUsd, getModel, modelUrl, updated } from "./index.js";
import type { Model, ModelFilter } from "./types.js";

// Minimal Node typing so the library itself stays free of @types/node.
declare const process: { argv: string[]; exitCode?: number };

const HELP = `llm-prices — LLM API prices, context windows and cost estimates (data: ${updated})

Usage
  llm-prices <model> [inputTokens] [outputTokens]   cost of one request (default 1M in / 0 out)
  llm-prices compare <model> <model> [...] [--in N] [--out N]
  llm-prices cheapest [filters] [--in N] [--out N] [--limit N]
  llm-prices list [filters]

Filters
  --provider anthropic,google   --min-context 128k   --vision   --reasoning
  --tools   --open-weights   --search text

Token counts accept 1500, 10k, 1.5m.   Add --json for machine-readable output.
Every model has a page at https://aimodels.apphelp.net`;

function parseCount(v: string | undefined, fallback: number): number {
  if (v === undefined) return fallback;
  const m = /^(\d+(?:\.\d+)?)([km]?)$/i.exec(v.trim());
  if (!m) throw new Error(`not a token count: ${v}`);
  const mult = m[2].toLowerCase() === "m" ? 1e6 : m[2].toLowerCase() === "k" ? 1e3 : 1;
  return Math.round(Number(m[1]) * mult);
}

const tok = (n: number | null) => (n === null ? "—" : n === 0 ? "0" : (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n)));

function table(rows: string[][]): string {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  return rows.map((r) => r.map((c, i) => (i === 0 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join("  ")).join("\n");
}

export function run(argv: string[], out: (s: string) => void = console.log): number {
  const flags = new Map<string, string | true>();
  const pos: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      const boolean = ["vision", "reasoning", "tools", "open-weights", "json", "help"].includes(key);
      if (!boolean && next !== undefined && !next.startsWith("--")) {
        flags.set(key, next);
        i++;
      } else flags.set(key, true);
    } else pos.push(a);
  }
  const str = (k: string) => (typeof flags.get(k) === "string" ? (flags.get(k) as string) : undefined);
  const json = flags.has("json");
  if (flags.has("help") || pos.length === 0) {
    out(HELP);
    return pos.length === 0 && !flags.has("help") ? 1 : 0;
  }
  const filter: ModelFilter = {
    provider: str("provider")?.split(","),
    minContext: str("min-context") ? parseCount(str("min-context"), 0) : undefined,
    vision: flags.has("vision") || undefined,
    reasoning: flags.has("reasoning") || undefined,
    tools: flags.has("tools") || undefined,
    openWeights: flags.has("open-weights") || undefined,
    search: str("search"),
  };
  const workload = { inputTokens: parseCount(str("in"), 750_000), outputTokens: parseCount(str("out"), 250_000) };
  const rankRows = (list: { model: Model; cost: { total: number } }[]) =>
    table([
      ["model", "in/1M", "out/1M", "context", "workload cost"],
      ...list.map((r) => [r.model.id, formatUsd(r.model.input), formatUsd(r.model.output), tok(r.model.context), formatUsd(r.cost.total)]),
    ]);

  const [cmd, ...rest] = pos;
  if (cmd === "list") {
    const list = filterModels(filter);
    if (json) out(JSON.stringify(list, null, 2));
    else out(table([["model", "in/1M", "out/1M", "context", "released"], ...list.map((m) => [m.id, formatUsd(m.input), formatUsd(m.output), tok(m.context), m.released ?? "—"])]));
    return 0;
  }
  if (cmd === "cheapest") {
    const list = cheapest(filter, workload, parseCount(str("limit"), 10));
    if (json) out(JSON.stringify(list, null, 2));
    else out(`Cheapest for ${tok(workload.inputTokens)} in + ${tok(workload.outputTokens)} out:\n${rankRows(list)}`);
    return 0;
  }
  if (cmd === "compare") {
    const list = compare(rest, workload);
    if (json) out(JSON.stringify(list, null, 2));
    else out(`${tok(workload.inputTokens)} in + ${tok(workload.outputTokens)} out:\n${rankRows(list)}`);
    return 0;
  }
  const model = getModel(cmd);
  if (!model) {
    const hint = filterModels({ search: cmd }).slice(0, 5).map((m) => m.id);
    out(`Unknown model "${cmd}".${hint.length ? ` Did you mean: ${hint.join(", ")}?` : ""}`);
    return 2;
  }
  const cost = estimateCost(model, parseCount(rest[0], 1_000_000), parseCount(rest[1], 0));
  if (json) {
    out(JSON.stringify({ model, cost }, null, 2));
    return 0;
  }
  out(
    [
      `${model.name} (${model.id}) — ${model.providerName}`,
      `  price     ${formatUsd(model.input)} in · ${formatUsd(model.output)} out${model.cacheRead !== null ? ` · ${formatUsd(model.cacheRead)} cached` : ""} per 1M tokens`,
      `  context   ${tok(model.context)} · max output ${tok(model.maxOutput)}`,
      `  cost      ${tok(cost.inputTokens)} in + ${tok(cost.outputTokens)} out = ${formatUsd(cost.total)}`,
      `  details   ${modelUrl(model)}`,
    ].join("\n"),
  );
  return 0;
}

const invoked = process.argv[1] ?? "";
if (/cli\.(c?js|mjs)$/.test(invoked) || /llm-prices$/.test(invoked)) {
  try {
    process.exitCode = run(process.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  }
}

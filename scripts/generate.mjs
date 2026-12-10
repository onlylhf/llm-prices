#!/usr/bin/env node
// Builds every derived artefact from data/models.json + data/changelog.json:
//   data/models.csv               active models, one row per model (spreadsheet friendly)
//   src/snapshot.generated.ts     compact bundled snapshot used by the library (no network needed)
//   README.md                     tables between <!-- auto:* --> markers
// Deterministic: running it twice produces no diff.

import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { badgeFile, modelBadge } from "./badge.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HUB = "https://aimodels.apphelp.net";
const read = (p) => JSON.parse(readFileSync(path.join(ROOT, p), "utf8"));

export const hubUrl = (m) => `${HUB}/en/models/${m.slug}`;

export const CSV_COLUMNS = [
  "id", "name", "provider", "provider_name", "input_per_1m", "output_per_1m", "cached_input_per_1m",
  "context", "max_output", "released", "first_seen", "reasoning", "tools", "structured_outputs",
  "vision", "open_weights", "url",
];

function csvCell(v) {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(models) {
  const rows = models.map((m) => [
    m.id, m.name, m.provider, m.providerName, m.input, m.output, m.cacheRead, m.context, m.maxOutput,
    m.released, m.firstSeen, m.reasoning, m.tools, m.structuredOutputs,
    m.inputModalities.includes("image"), m.openWeights, hubUrl(m),
  ].map(csvCell).join(","));
  return `${CSV_COLUMNS.join(",")}\n${rows.join("\n")}\n`;
}

export function usd(n) {
  if (n === null || n === undefined) return "—";
  if (n === 0) return "$0";
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${Number(n.toPrecision(3))}`;
}

export function tokens(n) {
  if (!n) return "—";
  if (n >= 1_000_000) return `${Number((n / 1_000_000).toFixed(2))}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}K`;
  return String(n);
}

const POPULAR_PROVIDERS = ["openai", "anthropic", "google", "x-ai", "deepseek", "qwen", "mistralai", "meta-llama", "moonshotai", "z-ai"];
const LIVE_PROVIDERS = ["openai", "anthropic", "google", "x-ai", "deepseek", "qwen"];
const byNewest = (a, b) => (b.released ?? "").localeCompare(a.released ?? "") || a.id.localeCompare(b.id);
const link = (m) => `[${m.name.replace(/\|/g, "\\|")}](${hubUrl(m)})`;
const escapeName = (name) => name.replace(/\|/g, "\\|").replace(/\]/g, "\\]");

export function liveBadges(active) {
  const rows = [];
  for (const p of LIVE_PROVIDERS) {
    const m = active.filter((x) => x.provider === p).sort(byNewest)[0];
    if (!m) continue;
    const name = escapeName(m.name);
    const price = `[![${name} API price](badges/${m.slug}.svg)](${hubUrl(m)})`;
    const context = `[![${name} context window](badges/${m.slug}-context.svg)](${hubUrl(m)})`;
    rows.push(`| [${name}](${hubUrl(m)}) | ${price} | ${context} |`);
  }
  return ["| Model | Price | Context |", "|---|---|---|", ...rows].join("\n");
}

export function generateBadges(models) {
  const dir = path.join(ROOT, "badges");
  mkdirSync(dir, { recursive: true });
  const expected = new Set();
  for (const m of models) {
    for (const variant of ["price", "context"]) {
      const rel = badgeFile(m, variant);
      expected.add(rel);
      writeFileSync(path.join(ROOT, rel), `${modelBadge(m, variant)}\n`);
    }
  }
  if (existsSync(dir)) {
    for (const f of readdirSync(dir)) {
      if (f.endsWith(".svg") && !expected.has(`badges/${f}`)) unlinkSync(path.join(dir, f));
    }
  }
  return expected.size;
}

function popularTable(active) {
  const rows = [];
  for (const p of POPULAR_PROVIDERS) {
    for (const m of active.filter((x) => x.provider === p).sort(byNewest).slice(0, 3)) {
      rows.push(`| ${link(m)} | ${m.providerName} | ${usd(m.input)} | ${usd(m.output)} | ${usd(m.cacheRead)} | ${tokens(m.context)} | \`${m.id}\` |`);
    }
  }
  return ["| Model | Provider | Input / 1M | Output / 1M | Cached input / 1M | Context | id |", "|---|---|--:|--:|--:|--:|---|", ...rows].join("\n");
}

const blended = (m) => (m.input * 3 + m.output) / 4;

function cheapestTable(active) {
  const pick = active.filter((m) => (m.context ?? 0) >= 128_000 && m.tools).sort((a, b) => blended(a) - blended(b) || a.id.localeCompare(b.id)).slice(0, 10);
  return [
    "| # | Model | Provider | Input / 1M | Output / 1M | Context | 1M in + 250K out |",
    "|--:|---|---|--:|--:|--:|--:|",
    ...pick.map((m, i) => `| ${i + 1} | ${link(m)} | ${m.providerName} | ${usd(m.input)} | ${usd(m.output)} | ${tokens(m.context)} | ${usd(m.input + m.output / 4)} |`),
  ].join("\n");
}

function changesList(events, byId) {
  if (!events.length) return "_No changes recorded yet._";
  const latest = events[0].date;
  const cutoff = new Date(Date.parse(latest) - 6 * 86400000).toISOString().slice(0, 10);
  const recent = events.filter((e) => e.date >= cutoff);
  const lines = recent.slice(0, 20).map((e) => {
    const m = byId.get(e.id);
    const name = m ? link(m) : `\`${e.id}\``;
    if (e.type === "price") return `- ${e.date} · ${name} ${e.field === "cacheRead" ? "cached input" : e.field}: ${usd(e.from)} → ${usd(e.to)} / 1M`;
    if (e.type === "spec") return `- ${e.date} · ${name} ${e.field === "maxOutput" ? "max output" : e.field}: ${tokens(e.from)} → ${tokens(e.to)}`;
    if (e.type === "added") return `- ${e.date} · 🆕 ${name}${m ? ` — ${usd(m.input)} in / ${usd(m.output)} out, ${tokens(m.context)} context` : ""}`;
    return `- ${e.date} · ${e.type} ${name}`;
  });
  const more = recent.length > 20 ? `\n- … and ${recent.length - 20} more in [\`data/changelog.json\`](data/changelog.json)` : "";
  return `${lines.join("\n")}${more}`;
}

export function replaceBlock(text, name, content) {
  const re = new RegExp(`(<!-- auto:${name}:start -->)[\\s\\S]*?(<!-- auto:${name}:end -->)`);
  if (!re.test(text)) throw new Error(`README marker auto:${name} missing`);
  return text.replace(re, (_, start, end) => `${start}\n${content}\n${end}`);
}

export function snapshotSource(file) {
  const compact = file.models.map((m) => {
    const { description, slug, image, ...rest } = m; // keep the bundle small
    return { ...rest, slug };
  });
  return `// AUTO-GENERATED by scripts/generate.mjs from data/models.json — do not edit.\nimport type { Model } from "./types.js";\n\nexport const UPDATED = ${JSON.stringify(file.updated)};\nexport const SOURCE = ${JSON.stringify(file.source)};\n\nexport const MODELS: readonly Model[] = ${JSON.stringify(compact)};\n`;
}

export function generate() {
  const file = read("data/models.json");
  const { events } = read("data/changelog.json");
  const active = file.models.filter((m) => !m.retired).sort((a, b) => a.id.localeCompare(b.id));
  const byId = new Map(file.models.map((m) => [m.id, m]));

  writeFileSync(path.join(ROOT, "data/models.csv"), toCsv(active));
  writeFileSync(path.join(ROOT, "src/snapshot.generated.ts"), snapshotSource(file));

  const badges = generateBadges(file.models);

  const readmePath = path.join(ROOT, "README.md");
  let readme = readFileSync(readmePath, "utf8");
  const providers = new Set(active.map((m) => m.provider)).size;
  readme = replaceBlock(readme, "stats", `**${active.length} models · ${providers} providers · updated ${file.updated}**`);
  readme = replaceBlock(readme, "badges", `[![models](https://img.shields.io/badge/models-${active.length}-blue)](data/models.json) [![updated](https://img.shields.io/badge/data-${file.updated.replace(/-/g, "--")}-brightgreen)](data/changelog.json)`);
  readme = replaceBlock(readme, "popular", popularTable(active));
  readme = replaceBlock(readme, "cheapest", cheapestTable(active));
  readme = replaceBlock(readme, "live-badges", liveBadges(active));
  readme = replaceBlock(readme, "changes", changesList(events, byId));
  writeFileSync(readmePath, readme);
  return { active: active.length, providers, badges };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = generate();
  console.log(`generated: ${r.active} active models, ${r.providers} providers, ${r.badges} badges`);
}

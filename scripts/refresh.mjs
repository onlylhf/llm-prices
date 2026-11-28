#!/usr/bin/env node
// Refreshes data/models.json + data/changelog.json from OpenRouter's public
// model list, then regenerates every derived artefact (CSV, library snapshot,
// README tables) via generate.mjs.
//
// Usage: node scripts/refresh.mjs [--input upstream.json] [--today YYYY-MM-DD]
//
// Prints a markdown summary. In GitHub Actions it is also appended to the job
// summary, and the one-line commit message is written to $GITHUB_OUTPUT.

import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MAX_CHANGELOG, SOURCE_URL, mergeModels, seedChangelog, sortEvents, summarize } from "./pipeline.mjs";
import { generate } from "./generate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODELS_PATH = path.join(ROOT, "data/models.json");
const CHANGELOG_PATH = path.join(ROOT, "data/changelog.json");

export function countEvents(events) {
  const c = { added: 0, price: 0, spec: 0, retired: 0, relisted: 0 };
  for (const e of events) c[e.type] = (c[e.type] ?? 0) + 1;
  return c;
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const today = opt("--today") ?? new Date().toISOString().slice(0, 10);

  let upstream;
  if (opt("--input")) {
    upstream = JSON.parse(readFileSync(opt("--input"), "utf8")).data;
  } else {
    const res = await fetch(SOURCE_URL, {
      headers: { "user-agent": "llm-prices-refresh/1.0 (+https://aimodels.apphelp.net)" },
    });
    if (!res.ok) throw new Error(`OpenRouter responded ${res.status}`);
    upstream = (await res.json()).data;
  }
  if (!Array.isArray(upstream) || upstream.length < 50) {
    throw new Error(`refusing to update: upstream returned ${upstream?.length ?? 0} models`);
  }

  const prevFile = existsSync(MODELS_PATH) ? JSON.parse(readFileSync(MODELS_PATH, "utf8")) : null;
  const previous = prevFile?.models ?? [];
  const prevLog = existsSync(CHANGELOG_PATH) ? JSON.parse(readFileSync(CHANGELOG_PATH, "utf8")).events : [];

  const { models, events } = mergeModels({ previous, upstream, today });
  const active = models.filter((m) => !m.retired).length;
  const prevActive = previous.filter((m) => !m.retired).length;
  if (previous.length && active < prevActive * 0.7) {
    throw new Error(`refusing to update: active models dropped from ${prevActive} to ${active}`);
  }
  const newLog = previous.length === 0 ? seedChangelog(models, today) : events;
  const changed = previous.length === 0 || events.length > 0;

  if (changed) {
    writeFileSync(MODELS_PATH, `${JSON.stringify({ source: SOURCE_URL, updated: today, models }, null, 1)}\n`);
    const log = sortEvents([...newLog, ...prevLog]).slice(0, MAX_CHANGELOG);
    writeFileSync(CHANGELOG_PATH, `${JSON.stringify({ events: log }, null, 1)}\n`);
  }
  generate();

  const c = countEvents(events);
  const subject = changed
    ? `data: ${today} (${c.added} new, ${c.price} price, ${c.spec} spec, ${c.retired} retired)`
    : "";
  const report = changed
    ? `### ${active} active models, ${events.length} change(s) on ${today}\n\n${summarize(newLog.slice(0, 80), models)}\n`
    : `No changes (${active} active models).\n`;
  process.stdout.write(report);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\nsubject=${subject}\n`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}

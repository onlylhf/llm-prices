import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CSV_COLUMNS, snapshotSource, toCsv } from "../scripts/generate.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const file = JSON.parse(read("data/models.json"));
const active = file.models.filter((m) => !m.retired);

test("models.json is well-formed", () => {
  assert.match(file.updated, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(active.length > 100);
  const ids = new Set();
  const slugs = new Set();
  for (const m of file.models) {
    assert.ok(!ids.has(m.id), `duplicate id ${m.id}`);
    assert.ok(!slugs.has(m.slug), `duplicate slug ${m.slug}`);
    ids.add(m.id);
    slugs.add(m.slug);
    assert.match(m.id, /^[a-z0-9-]+\/[^\s]+$/);
    assert.ok(Number.isFinite(m.input) && m.input >= 0, `${m.id} input`);
    assert.ok(Number.isFinite(m.output) && m.output >= 0, `${m.id} output`);
    assert.ok(m.input + m.output > 0, `${m.id} is not free`);
    assert.ok(m.cacheRead === null || m.cacheRead >= 0, `${m.id} cacheRead`);
    assert.ok(m.context === null || (Number.isInteger(m.context) && m.context > 0), `${m.id} context`);
    assert.ok(Array.isArray(m.inputModalities) && Array.isArray(m.outputModalities));
    assert.match(m.firstSeen, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("changelog.json is sorted newest first and references known models", () => {
  const { events } = JSON.parse(read("data/changelog.json"));
  const ids = new Set(file.models.map((m) => m.id));
  for (let i = 1; i < events.length; i++) assert.ok(events[i - 1].date >= events[i].date, `order at ${i}`);
  for (const e of events) {
    assert.ok(["added", "price", "spec", "retired", "relisted"].includes(e.type), e.type);
    assert.ok(ids.has(e.id), `unknown model in changelog: ${e.id}`);
  }
});

test("generated files are in sync with models.json (run `npm run generate`)", () => {
  const sorted = [...active].sort((a, b) => a.id.localeCompare(b.id));
  assert.equal(read("data/models.csv"), toCsv(sorted));
  assert.equal(read("src/snapshot.generated.ts"), snapshotSource(file));
  const header = read("data/models.csv").split("\n")[0];
  assert.equal(header, CSV_COLUMNS.join(","));
  assert.equal(read("data/models.csv").trim().split("\n").length, active.length + 1);
  assert.match(read("README.md"), new RegExp(`${active.length} models`));
});

test("README block replacement treats $ in content literally", async () => {
  const { replaceBlock } = await import("../scripts/generate.mjs");
  const out = replaceBlock("a <!-- auto:x:start -->old<!-- auto:x:end --> b", "x", "$15.00 $1 $&");
  assert.equal(out, "a <!-- auto:x:start -->\n$15.00 $1 $&\n<!-- auto:x:end --> b");
});

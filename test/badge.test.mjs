import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { badgeFile, badgeParts, badgeSize, badgeSvg } from "../scripts/badge.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("badgeSvg produces well-formed flat SVG with matching width", () => {
  const parts = { label: "GPT-4", message: "$1.50 in · $7.50 out /1M", color: "#007ec6" };
  const svg = badgeSvg(parts);
  assert.ok(svg.startsWith("<svg"));
  assert.match(svg, /<clipPath id="r">/);
  assert.match(svg, /<title>/);
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-label="GPT-4: \$1\.50 in · \$7\.50 out \/1M"/);
  const { width } = badgeSize(parts);
  assert.match(svg, new RegExp(`width="${width}"`));
  assert.match(svg, new RegExp(`viewBox="0 0 ${width} 20"`));
});

test("badgeSvg escapes & < > \" ' in label and message", () => {
  const svg = badgeSvg({ label: 'A & B <C> "D" \'E\'', message: 'x & y <z>', color: "#4c1" });
  assert.ok(svg.includes("A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos;"));
  assert.ok(svg.includes("x &amp; y &lt;z&gt;"));
  assert.ok(!svg.includes("<C>"));
  assert.ok(!svg.includes("<z>"));
});

test("labels truncate to 32 chars with … for both variants", () => {
  const name = "A".repeat(40);
  const base = { name, input: 1, output: 2, context: 1000, retired: false };
  assert.equal(badgeParts(base, "price").label, `${"A".repeat(32)}…`);
  assert.equal(badgeParts(base, "context").label, `${"A".repeat(32)}…`);
  assert.equal(badgeParts({ ...base, name: "short" }, "price").label, "short");
});

test("zero input and output render the free variant", () => {
  const parts = badgeParts({ name: "Free Model", input: 0, output: 0, context: 1000, retired: false }, "price");
  assert.equal(parts.message, "free");
  assert.equal(parts.color, "#4c1");
});

test("retired models render the delisted variant for both variants", () => {
  const base = { name: "Old Model", input: 1, output: 2, context: 1000, retired: "2026-01-01" };
  const price = badgeParts(base, "price");
  const context = badgeParts(base, "context");
  assert.equal(price.message, "delisted");
  assert.equal(context.message, "delisted");
  assert.equal(price.color, "#9f9f9f");
  assert.equal(context.color, "#9f9f9f");
});

test("context message shortens token counts", () => {
  assert.equal(badgeParts({ name: "M", input: 1, output: 2, context: 1048576, retired: false }, "context").message, "1M ctx");
  assert.equal(badgeParts({ name: "M", input: 1, output: 2, context: 131072, retired: false }, "context").message, "131K ctx");
  assert.equal(badgeParts({ name: "M", input: 1, output: 2, context: null, retired: false }, "context").message, "—");
});

test("price message matches the hub format", () => {
  const parts = badgeParts({ name: "M", input: 1.5, output: 7.5, context: 1000, retired: false }, "price");
  assert.equal(parts.message, "$1.50 in · $7.50 out /1M");
});

test("badgeFile maps variants to file names", () => {
  assert.equal(badgeFile({ slug: "gpt-4" }, "price"), "badges/gpt-4.svg");
  assert.equal(badgeFile({ slug: "gpt-4" }, "context"), "badges/gpt-4-context.svg");
});

test("badges/ mirrors models.json exactly", () => {
  const file = JSON.parse(read("data/models.json"));
  const expected = new Set();
  for (const m of file.models) {
    for (const variant of ["price", "context"]) expected.add(badgeFile(m, variant));
  }
  const actual = new Set(
    readdirSync(new URL("../badges", import.meta.url))
      .filter((f) => f.endsWith(".svg"))
      .map((f) => `badges/${f}`),
  );
  assert.deepEqual(actual, expected);
  for (const rel of expected) assert.ok(existsSync(new URL(`../${rel}`, import.meta.url)), `missing ${rel}`);
});

test("README live-badges block references only existing relative badge paths", () => {
  const readme = read("README.md");
  assert.doesNotMatch(readme, /aimodels\.apphelp\.net\/badge/);
  const block = readme.match(/<!-- auto:live-badges:start -->([\s\S]*?)<!-- auto:live-badges:end -->/);
  assert.ok(block, "live-badges markers missing");
  const refs = [...block[1].matchAll(/\]\((badges\/[^)]+\.svg)\)/g)].map((m) => m[1]);
  assert.ok(refs.length > 0, "no badge image references in live-badges block");
  for (const rel of refs) assert.ok(existsSync(new URL(`../${rel}`, import.meta.url)), `referenced but missing: ${rel}`);
});

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { run } from "../dist/esm/cli.js";

const capture = (args) => {
  const out = [];
  const code = run(args, (s) => out.push(s));
  return { code, text: out.join("\n") };
};

test("cli: single model cost", () => {
  const { code, text } = capture(["anthropic/claude-sonnet-4.5", "10k", "2k"]);
  assert.equal(code, 0);
  assert.match(text, /Claude Sonnet 4\.5/);
  assert.match(text, /10K in \+ 2K out = \$/);
  assert.match(text, /aimodels\.apphelp\.net\/en\/models\//);
});

test("cli: cheapest/compare/list and --json", () => {
  assert.match(capture(["cheapest", "--min-context", "128k", "--tools", "--limit", "3"]).text, /workload cost/);
  const json = JSON.parse(capture(["compare", "anthropic/claude-sonnet-4.5", "google/gemini-2.5-pro", "--json"]).text);
  assert.equal(json.length, 2);
  assert.ok(json[0].cost.total <= json[1].cost.total);
  const list = JSON.parse(capture(["list", "--provider", "anthropic", "--json"]).text);
  assert.ok(list.length > 0 && list.every((m) => m.provider === "anthropic"));
});

test("cli: unknown model and help exit codes", () => {
  assert.equal(capture(["no-such-model-xyz"]).code, 2);
  assert.equal(capture(["--help"]).code, 0);
  assert.equal(capture([]).code, 1);
});

test("cli: runs as an executable", () => {
  const bin = fileURLToPath(new URL("../dist/esm/cli.js", import.meta.url));
  const out = execFileSync(process.execPath, [bin, "anthropic/claude-sonnet-4.5", "1m"], { encoding: "utf8" });
  assert.match(out, /1M in \+ 0 out/);
});

const assert = require("node:assert/strict");
const test = require("node:test");

test("CommonJS build exposes the same API", () => {
  const lib = require("../dist/cjs/index.js");
  for (const fn of ["estimateCost", "getModel", "cheapest", "filterModels", "compare", "fetchModels"]) {
    assert.equal(typeof lib[fn], "function", fn);
  }
  const c = lib.estimateCost("anthropic/claude-sonnet-4.5", 1_000_000, 0);
  assert.equal(c.total, lib.getModel("anthropic/claude-sonnet-4.5").input);
});

test("package exports resolve for require and import", async () => {
  const pkg = require("../package.json");
  assert.equal(require.resolve("llm-prices"), require.resolve("../dist/cjs/index.js"));
  const esm = await import("llm-prices");
  assert.equal(typeof esm.estimateCost, "function");
  assert.equal(pkg.dependencies, undefined, "zero runtime dependencies");
});

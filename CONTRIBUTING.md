# Contributing to llm-prices

Thanks for helping keep LLM pricing data honest and easy to use! 🙌

## Ways to help

- **Report a wrong price or spec** — open an issue with the model id, the value we show, the correct value and a link to the provider's pricing page.
- **Request a provider** — tell us which provider / model family is missing and why it matters.
- **Improve the library or CLI** — new helpers (e.g. batch pricing, currency conversion), better docs, more examples.
- **Share how you use it** — a blog post, a dashboard, a notebook. Open a PR adding it to "Used by" in the README.

## Ground rules for data

- `data/` is **generated** — please don't hand-edit it. The daily workflow would overwrite your change.
  Fix the cause in [`scripts/pipeline.mjs`](scripts/pipeline.mjs) (normalisation, provider whitelist) instead.
- Every model is keyed by its stable `id` (`provider/model`). Removed models stay with a `retired` date so links never break.
- Prices are USD per 1M tokens, rounded to 4 decimals.

## Development

Requires Node.js 18+ (CI tests 18, 20, 22 and 24). The only dev dependency is TypeScript.

```bash
npm install
npm run refresh     # pull today's prices from the source (network) and regenerate everything
npm run generate    # regenerate CSV, bundled snapshot and README tables from data/models.json
npm run build       # generate + tsc → dist/esm and dist/cjs (with .d.ts)
npm test            # node:test — library, CJS interop, CLI, pipeline, data integrity
npm run typecheck
```

Offline refresh from a saved upstream response: `node scripts/refresh.mjs --input upstream.json --today 2026-01-01`.

## Pull requests

1. Fork and create a branch.
2. Keep the library **zero-dependency** and runtime-agnostic (no Node-only APIs in `src/index.ts`).
3. Add or update tests in `test/`, run `npm run build && npm test`.
4. Add a line under **Unreleased** in [CHANGELOG.md](CHANGELOG.md) for user-facing changes.
5. Open the PR with a short description of *why*.

By contributing you agree that code is licensed under MIT and data-related contributions under CC BY 4.0.

## Code of conduct

Be kind, assume good intent, and keep discussions technical. Harassment of any kind isn't tolerated.

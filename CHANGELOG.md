# Changelog

All notable changes to the **library and data format** are documented here
([Keep a Changelog](https://keepachangelog.com/en/1.1.0/), [SemVer](https://semver.org/)).
Day-to-day price and model changes are recorded in [`data/changelog.json`](data/changelog.json) and the git history of `data/`.

## [Unreleased]

## [0.1.0] - 2026-11-28

### Added
- Daily-updated dataset of first-party LLM API models from 20+ providers: `data/models.json`, `data/models.csv`, `data/changelog.json` (new models, price and spec changes, retirements).
- Zero-dependency TypeScript library (ESM + CommonJS + type declarations): `estimateCost()` with prompt-cache pricing, `getModel()`, `models()`, `filterModels()`, `cheapest()`, `rankByCost()`, `compare()`, `tokensForBudget()`, `estimateTokens()`, `modelUrl()`, `formatUsd()`, `fetchModels()`, `useModels()`.
- `llm-prices` CLI: single-model cost, `compare`, `cheapest`, `list`, `--json`.
- GitHub Actions: daily data refresh (commits only when something changed) and CI on Node 18/20/22/24.
- Auto-generated README tables (popular models, cheapest ≥128K-context models, last 7 days of changes).

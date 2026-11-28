#!/usr/bin/env node
// Dual build with nothing but `tsc`: dist/esm (ESM + .d.ts) and dist/cjs (CommonJS + .d.ts).
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tsc = path.join(ROOT, "node_modules/typescript/bin/tsc");
const run = (...args) => execFileSync(process.execPath, [tsc, ...args], { cwd: ROOT, stdio: "inherit" });

rmSync(path.join(ROOT, "dist"), { recursive: true, force: true });
run("-p", "tsconfig.json");
run("-p", "tsconfig.json", "--module", "CommonJS", "--moduleResolution", "Node10", "--outDir", "dist/cjs");
mkdirSync(path.join(ROOT, "dist/cjs"), { recursive: true });
writeFileSync(path.join(ROOT, "dist/cjs/package.json"), '{ "type": "commonjs" }\n');
writeFileSync(path.join(ROOT, "dist/esm/package.json"), '{ "type": "module" }\n');
chmodSync(path.join(ROOT, "dist/esm/cli.js"), 0o755);
console.log("built dist/esm + dist/cjs");

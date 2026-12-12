#!/usr/bin/env node
// Rewrites a run's report from its cells: node evals/report.mjs <runs-dir>/<run-id>
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { writeReport } from "./lib/report.mjs";

const EVALS = dirname(fileURLToPath(import.meta.url));
const runDir = resolve(process.argv[2] ?? "");
if (!process.argv[2] || !existsSync(join(runDir, "cells"))) {
  console.error("Usage: node evals/report.mjs <runs-dir>/<run-id>");
  process.exit(2);
}
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const meta = existsSync(join(runDir, "meta.json")) ? readJson(join(runDir, "meta.json")) : { runId: basename(runDir) };
const results = readdirSync(join(runDir, "cells"))
  .filter((c) => existsSync(join(runDir, "cells", c, "result.json")))
  .map((c) => ({ ...readJson(join(runDir, "cells", c, "result.json")), __dir: join(runDir, "cells", c) }));
const matrix = readJson(join(EVALS, "matrix.json"));
const out = writeReport({ meta, results, expectedDir: join(EVALS, "fixtures"), reportsDir: join(EVALS, "reports"), matrix });
console.log(out.md);

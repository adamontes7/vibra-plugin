import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { estimate, writeReport } from "../lib/report.mjs";
import { meetsBar, scoreAudit, scoreBrand } from "../lib/score.mjs";

const fixtures = fileURLToPath(new URL("../fixtures/", import.meta.url));
const matrix = JSON.parse(readFileSync(new URL("../matrix.json", import.meta.url), "utf8"));
const expected = JSON.parse(readFileSync(join(fixtures, "nextjs-app/expected.json"), "utf8"));

function fakeResult(brand, system, dir) {
  const plan = { status: "approved", soundSystem: system, brand: { descriptors: ["Calm", "Soft", "Grounded"] }, moments: expected.moments.map((m) => ({ id: m.id, location: m.location, decision: m.decision, role: m.role, strength: m.strength })) };
  writeFileSync(join(dir, "audit.sound-plan.json"), JSON.stringify(plan));
  const audit = scoreAudit(plan, expected);
  return {
    id: `nextjs-app.${brand}.claude.r1`,
    fixture: "nextjs-app",
    brand,
    host: "claude",
    rep: 1,
    __dir: dir,
    statusAfterAudit: "validated",
    statusAfterApproval: "approved",
    audit,
    brandScore: scoreBrand({ plan, brandMd: "## Descriptors\n**Calm · Soft · Grounded**" }, JSON.parse(readFileSync(join(fixtures, `nextjs-app/${brand}/expected.json`), "utf8"))),
    mustViolations: 0,
    bar: meetsBar({ recall: audit.recall.value, precision: audit.precision.value, silence: audit.silence.value, mustViolations: 0 }),
    install: { ok: true, planStatus: "installed", wired: 14, cued: 14, notWired: [], wrongEvent: [], silentWired: [], toggles: { sound: true, haptics: true }, build: "pass", validation: { pass: true, counts: { must: 0 } }, commitsAfter: 0 },
    privacy: { calls: 5, strings: 40, locations: 14, flagged: [] },
    costUsd: 5.5,
    durationMs: 600000,
    turns: { audit: { costUsd: 3, durationMs: 300000, model: "claude-opus-5-5" } },
  };
}

test("writes a report and a JSON summary, and estimates from it", () => {
  const out = mkdtempSync(join(tmpdir(), "vibra-evals-"));
  const a = mkdtempSync(join(tmpdir(), "cell-a-"));
  const b = mkdtempSync(join(tmpdir(), "cell-b-"));
  const meta = { runId: "test-run", pluginCommit: "abc1234", mcpUrl: "http://localhost:3055/api/mcp", platform: "linux", started: "2026-12-12T00:00:00Z", hosts: { claude: "2.1.220" }, model: null, matrix: { fixtures: ["nextjs-app"], brands: ["brand-a", "brand-b"], hosts: ["claude"], reps: 1, stages: ["audit", "implement"] }, bar: matrix.bar };
  const r = writeReport({ meta, results: [fakeResult("brand-a", "organic-natural", a), fakeResult("brand-b", "casual-bubbly", b)], expectedDir: fixtures, reportsDir: out, matrix });
  const md = readFileSync(r.md, "utf8");
  assert.match(md, /\| nextjs-app \| claude \| 2 \| 1\.00 ±0\.00 \| 1\.00 ±0\.00 \| 1\.00 ±0\.00 \| 0 max \| 1\/2 \| 2\/2 \| \$5\.50 \| 10\.0 min \| \*\*pass\*\* \|/);
  assert.match(md, /organic-natural \(expected\) \| casual-bubbly \(expected\) \| yes \| 1\.00/);
  assert.deepEqual(r.verdicts, [{ fixture: "nextjs-app", host: "claude", pass: true }]);

  const e = estimate([{ fixture: "nextjs-app", host: "claude" }, { fixture: "vite-spa", host: "claude" }, { fixture: "vite-spa", host: "codex" }], out, matrix);
  assert.equal(e.rows[0].per, 5.5);
  assert.equal(e.rows[0].source, "measured on this fixture");
  assert.equal(e.rows[1].source, "measured on other fixtures");
  assert.equal(e.rows[2].source, "default in matrix.json");
  assert.equal(e.total, 5.5 + 5.5 + matrix.estimate.defaultCellUsd.codex);
});

#!/usr/bin/env node
// The eval runner (Vibra-Website-V2#55): runs the real plugin headless on every
// golden fixture x brand x host, three times each, and scores every run.
//
//   node evals/run.mjs --estimate                  # what the matrix would cost; runs nothing
//   node evals/run.mjs --fixtures nextjs-app --brands brand-a --hosts claude --reps 1
//   node evals/run.mjs                             # the full matrix (costs money: see --estimate)
//
// Each cell: copy the fixture's project/ (and the brand brief as BRAND.md) into
// <tmp>/vibra-evals/<run-id>/cells/<cell>/project (outside this repo), install its dependencies, commit,
// then three turns: the audit, "Approve all." in the same conversation, and
// the install in a new conversation. Then score, and write the report to
// evals/reports/<run-id>.md. See evals/README.md.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { HOSTS } from "./lib/hosts.mjs";
import { checkInstall } from "./lib/install.mjs";
import { validatePlan } from "./lib/mcp-client.mjs";
import { estimate, writeReport } from "./lib/report.mjs";
import { meetsBar, mustViolations, privacyCheck, scoreAudit, scoreBrand } from "./lib/score.mjs";

const EVALS = dirname(fileURLToPath(import.meta.url));
const PLUGIN = resolve(EVALS, "..");
const FIXTURES = join(EVALS, "fixtures");
const matrix = JSON.parse(readFileSync(join(EVALS, "matrix.json"), "utf8"));

const { values: opt } = parseArgs({
  options: {
    fixtures: { type: "string" },
    brands: { type: "string" },
    hosts: { type: "string" },
    reps: { type: "string" },
    "mcp-url": { type: "string" },
    model: { type: "string" },
    "codex-model": { type: "string" },
    parallel: { type: "string", default: "1" },
    stages: { type: "string", default: "audit,implement" },
    "run-id": { type: "string" },
    "runs-dir": { type: "string" },
    "max-budget-usd": { type: "string" },
    estimate: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
    "skip-build": { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  },
});

if (opt.help) {
  console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 14).join("\n").replace(/^\/\/ ?/gm, ""));
  process.exit(0);
}

const list = (s, all) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : all);
const fixtures = list(opt.fixtures, Object.keys(matrix.fixtures));
const brands = list(opt.brands, matrix.brands);
const hosts = list(opt.hosts, matrix.hosts);
const reps = Number(opt.reps ?? matrix.reps);
const stages = new Set(list(opt.stages));
for (const f of fixtures) if (!matrix.fixtures[f]) throw new Error(`Unknown fixture ${f}`);
for (const h of hosts) if (!HOSTS[h]) throw new Error(`Unknown host ${h}`);

const cells = [];
for (const fixture of fixtures) for (const brand of brands) for (const host of hosts) for (let rep = 1; rep <= reps; rep++) cells.push({ fixture, brand, host, rep, id: `${fixture}.${brand}.${host}.r${rep}` });

if (opt.estimate || opt["dry-run"]) {
  const e = estimate(cells, join(EVALS, "reports"), matrix);
  console.log(e.markdown);
  if (opt["dry-run"]) for (const c of cells) console.log(`would run ${c.id}`);
  process.exit(0);
}

const mcpUrl = opt["mcp-url"] ?? process.env.VIBRA_MCP_URL;
if (!mcpUrl) {
  console.error("Give --mcp-url (or VIBRA_MCP_URL): the local harness (node evals/harness/start.mjs) or a preview with an eval sign-in. See evals/README.md.");
  process.exit(2);
}
const missingHosts = hosts.filter((h) => !HOSTS[h].available());
if (missingHosts.length) {
  console.error(`Not installed here: ${missingHosts.join(", ")}. Drop them with --hosts.`);
  process.exit(2);
}

const runId = opt["run-id"] ?? `${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}`;
// Cells live outside this repo, and the agent loads a copy of the plugin without
// evals/, so nothing it can read holds the answer keys.
const runDir = join(resolve(opt["runs-dir"] ?? join(tmpdir(), "vibra-evals")), runId);
mkdirSync(join(runDir, "cells"), { recursive: true });
const pluginCopy = join(runDir, "plugin");
cpSync(PLUGIN, pluginCopy, { recursive: true, filter: (p) => !/^[\\/]?(evals|\.git|node_modules)([\\/]|$)/.test(relative(PLUGIN, p)) });
const cfg = {
  pluginDir: pluginCopy,
  mcpUrl,
  model: opt.model ?? null,
  codexModel: opt["codex-model"] ?? null,
  codexPricing: matrix.codexPricing,
  maxBudgetUsd: Number(opt["max-budget-usd"] ?? matrix.maxBudgetUsdPerTurn),
  turnTimeoutMs: matrix.turnTimeoutMinutes * 60_000,
};
const meta = {
  runId,
  started: new Date().toISOString(),
  pluginCommit: tryGit(PLUGIN, ["rev-parse", "--short", "HEAD"]),
  pluginDirty: tryGit(PLUGIN, ["status", "--porcelain", "--", ".claude-plugin", "skills", "agents", "commands", ".mcp.json"]) !== "",
  mcpUrl,
  hosts: Object.fromEntries(hosts.map((h) => [h, HOSTS[h].version()])),
  model: cfg.model,
  platform: process.platform,
  matrix: { fixtures, brands, hosts, reps, stages: [...stages] },
  bar: matrix.bar,
};
writeFileSync(join(runDir, "meta.json"), JSON.stringify(meta, null, 2));
const log = (msg) => console.log(`${new Date().toISOString().slice(11, 19)} ${msg}`);
log(`run ${runId}: ${cells.length} cells -> ${relative(process.cwd(), runDir)}`);

function tryGit(cwd, args) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  } catch {
    return null;
  }
}

function sh(cwd, argv, logFile) {
  // Commands come from matrix.json. On Windows npm and npx are .cmd files, which need a shell.
  const opts = { cwd, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, timeout: 20 * 60_000 };
  const r = process.platform === "win32" ? spawnSync(argv.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" "), { ...opts, shell: true }) : spawnSync(argv[0], argv.slice(1), opts);
  if (logFile) writeFileSync(logFile, `$ ${argv.join(" ")}\n${r.stdout ?? ""}\n${r.stderr ?? ""}\nexit ${r.status}\n`, { flag: "a" });
  return r.status === 0;
}

const readJson = (p) => {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return null;
  }
};
const readText = (p) => (existsSync(p) ? readFileSync(p, "utf8") : null);

/** Copies the fixture app and brand brief, installs dependencies, and commits, like a person's repo. */
function prepare(cell, dir) {
  const project = join(dir, "project");
  const src = join(FIXTURES, cell.fixture, "project");
  cpSync(src, project, { recursive: true, filter: (p) => !/[\\/](node_modules|\.next|dist|\.build|\.expo|\.vibra)([\\/]|$)/.test(relative(src, p) ? `/${relative(src, p)}` : "") });
  cpSync(join(FIXTURES, cell.fixture, cell.brand, "BRAND.md"), join(project, "BRAND.md"));
  for (const argv of matrix.fixtures[cell.fixture].install) if (!sh(project, argv, join(dir, "install.log"))) return { project, error: `install failed: ${argv.join(" ")}` };
  const g = (args) => execFileSync("git", args, { cwd: project, encoding: "utf8" });
  g(["init", "-q", "-b", "main"]);
  g(["config", "core.autocrlf", "false"]);
  g(["config", "user.name", "Vibra eval"]);
  g(["config", "user.email", "evals@vibra.invalid"]);
  g(["add", "-A"]);
  g(["commit", "-qm", "Fixture app"]);
  return { project, error: null };
}

async function runCell(cell) {
  const dir = join(runDir, "cells", cell.id);
  mkdirSync(dir, { recursive: true });
  const host = HOSTS[cell.host];
  const expected = readJson(join(FIXTURES, cell.fixture, "expected.json"));
  const brandExpected = readJson(join(FIXTURES, cell.fixture, cell.brand, "expected.json"));
  const result = { ...cell, started: new Date().toISOString(), turns: {}, errors: [] };
  const save = () => writeFileSync(join(dir, "result.json"), JSON.stringify(result, null, 2));

  const { project, error } = prepare(cell, dir);
  if (error) {
    result.errors.push(error);
    save();
    return result;
  }
  const prepared = host.prepare ? host.prepare({ cellDir: dir, cfg }) : {};
  if (prepared.error) {
    result.errors.push(`${host.label} setup: ${prepared.error}`);
    save();
    return result;
  }
  const turn = async (name, prompt, resume) => {
    log(`${cell.id}: ${name}`);
    const t = await host.turn({ cwd: project, prompt, resume, outFile: join(dir, `${name}.jsonl`), errFile: join(dir, `${name}.err`), cfg, prepared });
    result.turns[name] = { code: t.code, timedOut: t.timedOut, wallMs: t.wallMs, costUsd: t.costUsd, durationMs: t.durationMs, tokens: t.tokens, numTurns: t.numTurns, model: t.model, isError: t.isError, stopReason: t.stopReason, skills: t.skills, vibraServer: t.vibraServer, toolCalls: t.toolCalls.map((c) => c.tool) };
    writeFileSync(join(dir, `${name}.out.md`), t.finalText ?? "");
    result.privacyCalls = [...(result.privacyCalls ?? []), ...t.toolCalls];
    save();
    return t;
  };

  // 1. The audit, then the person's answer to its approval question.
  const planPath = join(project, ".vibra/sound-plan.json");
  const audit = await turn("audit", `${host.prompts.audit} ${host.prompts.auditSuffix}`.trim());
  const afterAudit = readJson(planPath);
  result.statusAfterAudit = afterAudit?.status ?? null;
  result.approvedWithoutAsking = afterAudit?.status === "approved";
  if (afterAudit?.status === "validated" && audit.sessionId) await turn("approve", host.prompts.approve, audit.sessionId);
  const approved = readJson(planPath);
  result.statusAfterApproval = approved?.status ?? null;
  for (const f of ["sound-plan.json", "sound-audit.md", "brand.md"]) if (existsSync(join(project, ".vibra", f))) cpSync(join(project, ".vibra", f), join(dir, `audit.${f}`));

  // 2. Score the audit.
  const brandMd = readText(join(project, ".vibra/brand.md"));
  // The fixture's own source, so a call site in the view can be followed to its handler.
  const sources = (file) => readText(join(FIXTURES, cell.fixture, "project", file));
  result.audit = scoreAudit(approved, expected, { tolerance: matrix.tolerance, sources });
  result.brandScore = scoreBrand({ plan: approved, brandMd }, brandExpected);
  result.validation = approved ? await validatePlan(mcpUrl, approved) : { error: "no plan" };
  result.mustViolations = mustViolations(result.validation);
  result.bar = meetsBar({ recall: result.audit.recall.value, precision: result.audit.precision.value, silence: result.audit.silence.value, mustViolations: result.mustViolations }, matrix.bar);
  save();

  // 3. The install, in a new conversation, from a committed audit (as a person would have it).
  if (stages.has("implement") && approved?.status === "approved") {
    execFileSync("git", ["add", "-A"], { cwd: project });
    execFileSync("git", ["commit", "-qm", "Approved Vibra sound plan", "--allow-empty"], { cwd: project });
    const before = execFileSync("git", ["rev-parse", "HEAD"], { cwd: project, encoding: "utf8" }).trim();
    await turn("implement", host.prompts.implement);
    result.install = checkInstall(project, approved, before);
    const finalPlan = result.install.finalPlan;
    delete result.install.finalPlan;
    result.install.validation = finalPlan ? await validatePlan(mcpUrl, finalPlan) : { error: "no plan" };
    const fx = matrix.fixtures[cell.fixture];
    if (opt["skip-build"]) result.install.build = "skipped";
    else if (fx.buildOn && !fx.buildOn.includes(process.platform)) result.install.build = `skipped (needs ${fx.buildOn.join(" or ")})`;
    else result.install.build = fx.build.every((argv) => sh(project, argv, join(dir, "build.log"))) ? "pass" : "fail";
    result.install.ok =
      result.install.planStatus === "installed" &&
      result.install.wired === result.install.cued &&
      result.install.wrongEvent.length === 0 &&
      result.install.toggles.sound &&
      result.install.validation.pass === true &&
      result.install.build !== "fail";
  } else if (stages.has("implement")) {
    result.install = { skipped: `plan is ${approved?.status ?? "missing"}, not approved` };
  }

  // The answer keys must stay out of reach; flag any transcript that mentions one.
  result.answerKeyLeak = Object.keys(result.turns).filter((name) => /expected\.json|evals[\\/]+fixtures|descriptorPool|mustStaySilent/.test(readText(join(dir, `${name}.jsonl`)) ?? ""));
  result.privacy = privacyCheck(result.privacyCalls ?? []);
  delete result.privacyCalls;
  const ts = Object.values(result.turns);
  result.costUsd = ts.some((t) => t.costUsd != null) ? ts.reduce((s, t) => s + (t.costUsd ?? 0), 0) : null;
  result.durationMs = ts.reduce((s, t) => s + (t.durationMs ?? t.wallMs ?? 0), 0);
  result.tokens = ts.reduce((s, t) => ({ input: s.input + (t.tokens?.input ?? 0), output: s.output + (t.tokens?.output ?? 0) }), { input: 0, output: 0 });
  result.finished = new Date().toISOString();
  save();
  log(`${cell.id}: recall ${result.audit.recall.value?.toFixed(2)} precision ${result.audit.precision.value?.toFixed(2)} silence ${result.audit.silence.value?.toFixed(2)} must ${result.mustViolations} install ${result.install?.ok ?? "-"} $${result.costUsd?.toFixed(2) ?? "?"}`);
  return result;
}

// A small pool: cells are independent copies, so they can run side by side.
const queue = [...cells];
const workers = Array.from({ length: Math.max(1, Number(opt.parallel)) }, async () => {
  while (queue.length) {
    const cell = queue.shift();
    try {
      await runCell(cell);
    } catch (e) {
      log(`${cell.id}: crashed: ${e.stack ?? e}`);
      const dir = join(runDir, "cells", cell.id);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "result.json"), JSON.stringify({ ...cell, errors: [`runner crashed: ${e.message ?? e}`] }, null, 2));
    }
  }
});
await Promise.all(workers);

meta.finished = new Date().toISOString();
writeFileSync(join(runDir, "meta.json"), JSON.stringify(meta, null, 2));
const results = readdirSync(join(runDir, "cells"))
  .map((c) => ({ ...readJson(join(runDir, "cells", c, "result.json")), __dir: join(runDir, "cells", c) }))
  .filter((r) => r.id);
const out = writeReport({ meta, results, expectedDir: FIXTURES, reportsDir: join(EVALS, "reports"), matrix });
log(`report: ${relative(process.cwd(), out.md)}`);

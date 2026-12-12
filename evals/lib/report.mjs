// Writes one eval run's report (evals/reports/<run-id>.md plus a .json summary)
// and estimates what a matrix will cost from the summaries of earlier runs.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compareBrandRuns, fmt, meetsBar, stats } from "./score.mjs";

const money = (v) => (v == null ? "–" : `$${v.toFixed(2)}`);
const mins = (ms) => (ms == null ? "–" : `${(ms / 60000).toFixed(1)} min`);
const yes = (b) => (b === true ? "yes" : b === false ? "**no**" : "–");
const pct = (o) => (o?.value == null ? "–" : `${fmt(o.value)}`);
const readJson = (p) => {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return null;
  }
};

/** The compact per-cell record kept in evals/reports/<run-id>.json (no transcripts, no tool inputs). */
function summarise(r) {
  return {
    id: r.id,
    fixture: r.fixture,
    brand: r.brand,
    host: r.host,
    rep: r.rep,
    errors: r.errors ?? [],
    statusAfterAudit: r.statusAfterAudit ?? null,
    statusAfterApproval: r.statusAfterApproval ?? null,
    approvedWithoutAsking: r.approvedWithoutAsking ?? null,
    answerKeyLeak: r.answerKeyLeak ?? [],
    recall: r.audit?.recall ?? null,
    precision: r.audit?.precision ?? null,
    silence: r.audit?.silence ?? null,
    decision: r.audit?.decision ?? null,
    role: r.audit?.role ?? null,
    strength: r.audit?.strength ?? null,
    missed: r.audit?.missed ?? [],
    falseCues: r.audit?.falseCues ?? [],
    mustViolations: r.mustViolations ?? null,
    bar: r.bar ?? null,
    brandScore: r.brandScore ?? null,
    soundSystem: r.brandScore?.soundSystem ?? null,
    install: r.install
      ? {
          skipped: r.install.skipped ?? null,
          ok: r.install.ok ?? null,
          planStatus: r.install.planStatus ?? null,
          wired: r.install.wired ?? null,
          cued: r.install.cued ?? null,
          notWired: r.install.notWired ?? [],
          wrongEvent: r.install.wrongEvent ?? [],
          silentWired: r.install.silentWired ?? [],
          toggles: r.install.toggles ?? null,
          license: r.install.license ?? null,
          build: r.install.build ?? null,
          finalValidation: r.install.validation ? { pass: r.install.validation.pass ?? null, must: r.install.validation.counts?.must ?? null, error: r.install.validation.error ?? null } : null,
          commitsAfter: r.install.commitsAfter ?? null,
        }
      : null,
    privacy: r.privacy ? { calls: r.privacy.calls, locations: r.privacy.locations, flagged: r.privacy.flagged.length, samples: r.privacy.flagged.slice(0, 3) } : null,
    costUsd: r.costUsd ?? null,
    durationMs: r.durationMs ?? null,
    tokens: r.tokens ?? null,
    turns: Object.fromEntries(Object.entries(r.turns ?? {}).map(([k, t]) => [k, { costUsd: t.costUsd, durationMs: t.durationMs ?? t.wallMs, model: t.model, stopReason: t.stopReason, timedOut: t.timedOut, skills: t.skills, toolCalls: t.toolCalls }])),
  };
}

export function writeReport({ meta, results, expectedDir, reportsDir, matrix }) {
  mkdirSync(reportsDir, { recursive: true });
  const cells = results.map(summarise).sort((a, b) => a.id.localeCompare(b.id));
  const L = [];
  const p = (s = "") => L.push(s);

  p(`# Eval run ${meta.runId}`);
  p();
  p(`Vibra-Website-V2#55. Plugin \`${meta.pluginCommit}\`${meta.pluginDirty ? " (with uncommitted skill changes)" : ""}, server \`${meta.mcpUrl}\`, ${meta.platform}. Started ${meta.started}, finished ${meta.finished ?? "–"}.`);
  p();
  p(`Hosts: ${Object.entries(meta.hosts).map(([h, v]) => `${h} ${v ?? "?"}`).join(", ")}. Model: ${meta.model ?? "host default"}${cells[0]?.turns?.audit?.model ? ` (${[...new Set(cells.map((c) => c.turns?.audit?.model).filter(Boolean))].join(", ")})` : ""}.`);
  p(`Matrix: ${meta.matrix.fixtures.join(", ")} × ${meta.matrix.brands.join(", ")} × ${meta.matrix.hosts.join(", ")} × ${meta.matrix.reps} rep(s); stages ${meta.matrix.stages.join(", ")}.`);
  p(`Bar (D9): recall ≥ ${meta.bar.recall}, precision ≥ ${meta.bar.precision}, ${meta.bar.mustViolations} "must" violations, silence ≥ ${meta.bar.silence}.`);
  p();

  // Verdict per fixture x host, over every brand and rep.
  p("## Verdict per fixture and host");
  p();
  p("Means over every brand and rep; the D9 column needs every single run to meet the bar.");
  p();
  p("| Fixture | Host | Runs | Recall | Precision | Silence | Must violations | Brand system right | Installed OK | Cost / run | Time / run | D9 |");
  p("|---|---|---|---|---|---|---|---|---|---|---|---|");
  const groups = new Map();
  for (const c of cells) {
    const k = `${c.fixture}|${c.host}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(c);
  }
  const verdicts = [];
  for (const [k, cs] of groups) {
    const [fixture, host] = k.split("|");
    const r = stats(cs.map((c) => c.recall?.value));
    const pr = stats(cs.map((c) => c.precision?.value));
    const s = stats(cs.map((c) => c.silence?.value));
    const must = cs.map((c) => c.mustViolations);
    const brandOk = cs.filter((c) => c.brandScore?.ok).length;
    const inst = cs.filter((c) => c.install && !c.install.skipped);
    const instOk = inst.filter((c) => c.install.ok).length;
    const pass = cs.length > 0 && cs.every((c) => c.bar?.pass);
    verdicts.push({ fixture, host, pass });
    const sd = (st) => (st.n > 1 ? ` ±${fmt(st.sd)}` : "");
    p(
      `| ${fixture} | ${host} | ${cs.length} | ${fmt(r.mean)}${sd(r)} | ${fmt(pr.mean)}${sd(pr)} | ${fmt(s.mean)}${sd(s)} | ${must.some((m) => m == null) ? "unknown" : Math.max(...must)} max | ${brandOk}/${cs.length} | ${inst.length ? `${instOk}/${inst.length}` : "–"} | ${money(stats(cs.map((c) => c.costUsd)).mean)} | ${mins(stats(cs.map((c) => c.durationMs)).mean)} | ${pass ? "**pass**" : "fail"} |`,
    );
  }
  p();

  // Brand pairs.
  p("## Does the brand change the sound system?");
  p();
  p("Each fixture, host and rep run once per brand. The two runs should pick different systems, and keep the same moments cued.");
  p();
  p("| Fixture | Host | Rep | brand-a system | brand-b system | Systems differ | Same cues |");
  p("|---|---|---|---|---|---|---|");
  for (const c of cells.filter((c) => c.brand === "brand-a")) {
    const other = cells.find((o) => o.fixture === c.fixture && o.host === c.host && o.rep === c.rep && o.brand === "brand-b");
    if (!other) continue;
    const expected = readJson(join(expectedDir, c.fixture, "expected.json"));
    const pa = readJson(join(results.find((r) => r.id === c.id)?.__dir ?? "", "audit.sound-plan.json"));
    const pb = readJson(join(results.find((r) => r.id === other.id)?.__dir ?? "", "audit.sound-plan.json"));
    const cmp = expected && pa && pb ? compareBrandRuns(pa, pb, expected, { sources: (f) => (existsSync(join(expectedDir, c.fixture, "project", f)) ? readFileSync(join(expectedDir, c.fixture, "project", f), "utf8") : null) }) : { systemsDiffer: c.soundSystem && other.soundSystem ? c.soundSystem !== other.soundSystem : null, cueAgreement: {} };
    p(`| ${c.fixture} | ${c.host} | ${c.rep} | ${c.soundSystem ?? "–"} (${c.brandScore?.systemVerdict ?? "–"}) | ${other.soundSystem ?? "–"} (${other.brandScore?.systemVerdict ?? "–"}) | ${yes(cmp.systemsDiffer)} | ${pct(cmp.cueAgreement)} |`);
  }
  p();

  // Every run.
  p("## Every run");
  p();
  p("| Run | Plan after audit → approval | Recall | Precision | Silence | Decision | Role | Strength exact / near | Must | Descriptors (in pool) | System | Wired | Toggles | Final check | Build | Cost | Time |");
  p("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const c of cells) {
    const i = c.install;
    const wired = !i ? "–" : i.skipped ? "skipped" : `${i.wired}/${i.cued}`;
    const toggles = !i || i.skipped ? "–" : `${i.toggles?.sound ? "sound" : "~~sound~~"} ${i.toggles?.haptics ? "haptics" : "~~haptics~~"}`;
    const final = !i || i.skipped ? "–" : i.finalValidation?.pass ? "pass" : i.finalValidation?.error ? "error" : "**fail**";
    p(
      `| ${c.id} | ${c.statusAfterAudit ?? "none"} → ${c.statusAfterApproval ?? "none"}${c.approvedWithoutAsking ? " (**approved without asking**)" : ""} | ${pct(c.recall)} | ${pct(c.precision)} | ${pct(c.silence)} | ${pct(c.decision)} | ${pct(c.role)} | ${c.strength ? `${c.strength.exact} / ${c.strength.nearMiss} of ${c.strength.compared}` : "–"} | ${c.mustViolations ?? "–"} | ${c.brandScore?.descriptors?.join(" · ") ?? "–"} (${c.brandScore?.descriptorsInPool ?? 0}) | ${c.soundSystem ?? "–"} | ${wired} | ${toggles} | ${final} | ${i?.build ?? "–"} | ${money(c.costUsd)} | ${mins(c.durationMs)} |`,
    );
  }
  p();

  // Misses, false cues, privacy, errors.
  p("## What the runs missed or cued wrongly");
  p();
  for (const c of cells) {
    const bits = [];
    if (c.errors?.length) bits.push(`errors: ${c.errors.join("; ")}`);
    if (c.answerKeyLeak?.length) bits.push(`**the answer key shows up in the ${c.answerKeyLeak.join(", ")} transcript: discard this run**`);
    if (c.missed?.length) bits.push(`missed: ${c.missed.join(", ")}`);
    if (c.falseCues?.length) bits.push(`false cues: ${c.falseCues.map((f) => `${f.id} at ${f.location} (${f.why})`).join("; ")}`);
    if (c.install?.notWired?.length) bits.push(`not wired: ${c.install.notWired.join(", ")}`);
    if (c.install?.wrongEvent?.length) bits.push(`wrong Event in manifest: ${c.install.wrongEvent.map((w) => w.id).join(", ")}`);
    if (c.install?.silentWired?.length) bits.push(`silent moments wired: ${c.install.silentWired.join(", ")}`);
    if (c.install?.commitsAfter) bits.push(`the install made ${c.install.commitsAfter} commit(s)`);
    if (c.bar && !c.bar.pass) bits.push(`below the bar: ${c.bar.fails.join(", ")}`);
    if (bits.length) p(`- **${c.id}**: ${bits.join(". ")}.`);
  }
  p();
  p("## Privacy: what the plugin sent the server");
  p();
  const priv = cells.filter((c) => c.privacy);
  const flagged = priv.reduce((s, c) => s + c.privacy.flagged, 0);
  p(`${priv.reduce((s, c) => s + c.privacy.calls, 0)} Vibra tool calls across ${priv.length} runs. Strings that look like source code or run over 400 characters: **${flagged}**. File:line locations sent (by design, in the plan's \`location\`): ${priv.reduce((s, c) => s + c.privacy.locations, 0)}.`);
  for (const c of priv.filter((c) => c.privacy.flagged)) for (const s of c.privacy.samples) p(`- ${c.id}: \`${s.tool}\` ${s.path}: ${s.why}: \`${s.sample.replace(/`/g, "'").replace(/\n/g, " ")}\``);
  p();
  const total = cells.reduce((s, c) => s + (c.costUsd ?? 0), 0);
  p("## Cost");
  p();
  p(`Total ${money(total)} for ${cells.length} runs (${money(total / Math.max(1, cells.length))} a run). Claude Code reports \`total_cost_usd\` per turn; Codex cost is tokens × \`codexPricing\` in matrix.json (unset: –).`);
  p();

  const base = join(reportsDir, meta.runId);
  writeFileSync(`${base}.md`, `${L.join("\n")}\n`);
  writeFileSync(`${base}.json`, `${JSON.stringify({ meta, verdicts, cells }, null, 2)}\n`);
  return { md: `${base}.md`, json: `${base}.json`, verdicts };
}

/** Estimates a matrix's cost from the measured cost of earlier runs (evals/reports/*.json). */
export function estimate(cells, reportsDir, matrix) {
  const measured = [];
  if (existsSync(reportsDir)) {
    for (const f of readdirSync(reportsDir).filter((f) => f.endsWith(".json"))) {
      const r = readJson(join(reportsDir, f));
      for (const c of r?.cells ?? []) if (typeof c.costUsd === "number" && c.costUsd > 0 && c.install && !c.install.skipped) measured.push(c);
    }
  }
  const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
  const byKey = new Map();
  let total = 0;
  for (const c of cells) {
    const k = `${c.fixture}|${c.host}`;
    if (!byKey.has(k)) {
      const exact = mean(measured.filter((m) => m.fixture === c.fixture && m.host === c.host).map((m) => m.costUsd));
      const host = mean(measured.filter((m) => m.host === c.host).map((m) => m.costUsd));
      const fallback = matrix.estimate.defaultCellUsd[c.host] ?? null;
      byKey.set(k, { fixture: c.fixture, host: c.host, n: 0, per: exact ?? host ?? fallback, source: exact != null ? "measured on this fixture" : host != null ? "measured on other fixtures" : "default in matrix.json" });
    }
    const e = byKey.get(k);
    e.n++;
    total += e.per ?? 0;
  }
  const L = ["| Fixture | Host | Runs | $ / run | Source |", "|---|---|---|---|---|"];
  for (const e of byKey.values()) L.push(`| ${e.fixture} | ${e.host} | ${e.n} | ${money(e.per)} | ${e.source} |`);
  L.push("", `**Estimated total: ${money(total)} for ${cells.length} runs.** Measured from ${measured.length} earlier run(s).`);
  return { total, rows: [...byKey.values()], markdown: L.join("\n") };
}

export { meetsBar };

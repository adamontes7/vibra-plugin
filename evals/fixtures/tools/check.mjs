#!/usr/bin/env node
// Checks every golden fixture's answer key.
//
//   node tools/check.mjs          check, exit 1 on any problem
//   node tools/check.mjs --fix    also rewrite each location's line from its anchor
//
// For each fixture folder holding expected.json:
//   - expected.json validates against schema/expected.schema.json (which pulls in
//     the draft moment schema), and each moment, without the answer-key fields,
//     validates against the strict plan moment;
//   - every anchor occurs exactly once in its file, on the location's line;
//   - ids are unique across moments and mustStaySilent;
//   - every ruleRef is a known rule id (schema/rules.draft.json);
//   - the fixture README mentions every id;
//   - brand-a/ and brand-b/ each hold a brief and an expected.json that validates,
//     whose heroCandidates are real moment ids, and the two brands pick different systems.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fix = process.argv.includes("--fix");
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));

const ajv = new Ajv2020({ allErrors: true, strict: true, strictTypes: false, strictRequired: false });
addFormats(ajv);
const momentSchema = readJson(join(root, "schema/moment.schema.json"));
ajv.addSchema(momentSchema);
const validateExpected = ajv.compile(readJson(join(root, "schema/expected.schema.json")));
const validateBrand = ajv.compile(readJson(join(root, "schema/brand-expected.schema.json")));
const validateStrictMoment = ajv.getSchema(`${momentSchema.$id}#/$defs/strictMoment`);
const ruleIds = new Set(readJson(join(root, "schema/rules.draft.json")).rules.map((r) => r.id));

const problems = [];
const report = (fixture, msg) => problems.push(`${fixture}: ${msg}`);
// A failing allOf branch also makes every sibling look "unevaluated"; show those only when nothing else failed.
const fmt = (errors) => {
  const all = [...new Set(errors.map((e) => `${e.instancePath || "/"} ${e.message}`))];
  const real = all.filter((m) => !m.endsWith("must NOT have unevaluated properties") && !/must match "(then|else)" schema$/.test(m));
  return (real.length ? real : all).join("; ");
};

const fixtures = readdirSync(root).filter((d) => {
  const p = join(root, d);
  return statSync(p).isDirectory() && existsSync(join(p, "expected.json"));
});
if (fixtures.length === 0) problems.push("no fixtures found");

for (const name of fixtures) {
  const dir = join(root, name);
  const expectedPath = join(dir, "expected.json");
  const expected = readJson(expectedPath);
  let changed = false;

  if (!validateExpected(expected)) report(name, `expected.json: ${fmt(validateExpected.errors)}`);

  const appRoot = join(dir, expected.appRoot ?? "app");
  const all = [...(expected.moments ?? []), ...(expected.mustStaySilent ?? [])];
  const seen = new Set();

  for (const m of expected.moments ?? []) {
    const { anchor, accept, ...planMoment } = m;
    if (!validateStrictMoment(planMoment)) report(name, `moment ${m.id}: ${fmt(validateStrictMoment.errors)}`);
    if (accept?.includes(m.decision)) report(name, `moment ${m.id}: accept repeats its own decision`);
  }

  for (const m of all) {
    if (seen.has(m.id)) report(name, `duplicate id ${m.id}`);
    seen.add(m.id);
    for (const r of m.ruleRefs ?? []) if (!ruleIds.has(r)) report(name, `${m.id}: unknown rule ${r}`);

    const [file, lineStr] = String(m.location).split(/:(?=\d+$)/);
    const path = join(appRoot, file);
    if (!existsSync(path)) {
      report(name, `${m.id}: ${file} does not exist under ${expected.appRoot}`);
      continue;
    }
    const lines = readFileSync(path, "utf8").split(/\r?\n/);
    const hits = lines.flatMap((l, i) => (l.includes(m.anchor) ? [i + 1] : []));
    if (hits.length !== 1) {
      report(name, `${m.id}: anchor ${JSON.stringify(m.anchor)} found ${hits.length} times in ${file}`);
      continue;
    }
    if (Number(lineStr) !== hits[0]) {
      if (fix) {
        m.location = `${file}:${hits[0]}`;
        changed = true;
      } else report(name, `${m.id}: ${m.location} but its anchor is on line ${hits[0]}`);
    }
  }

  if (changed) writeFileSync(expectedPath, JSON.stringify(expected, null, 2) + "\n");

  const readmePath = join(dir, "README.md");
  if (!existsSync(readmePath)) report(name, "README.md missing");
  else {
    const readme = readFileSync(readmePath, "utf8");
    for (const id of seen) if (!readme.includes(`\`${id}\``)) report(name, `README.md never names \`${id}\``);
  }

  // The discovery answer key (optional): which cue wins when one gesture has
  // several outcomes, and which moments must not share a need.
  const needsPath = join(dir, "needs.expected.json");
  if (existsSync(needsPath)) {
    const needsKey = readJson(needsPath);
    const momentIds = new Set((expected.moments ?? []).map((m) => m.id));
    const known = (id, where) => { if (!momentIds.has(id)) report(name, `needs.expected.json ${where}: ${id} is not a labelled moment`); };
    for (const c of needsKey.coincidences ?? []) {
      if (!Array.isArray(c.order) || c.order.length < 2) report(name, `needs.expected.json ${c.id}: order needs at least two moments, the winner first`);
      for (const id of c.order ?? []) known(id, c.id);
      const [file, lineStr] = String(c.location).split(/:(?=\d+$)/);
      const path = join(appRoot, file);
      const hits = existsSync(path) ? readFileSync(path, "utf8").split(/\r?\n/).flatMap((l, i) => (l.includes(c.anchor) ? [i + 1] : [])) : [];
      if (hits.length !== 1 || hits[0] !== Number(lineStr)) report(name, `needs.expected.json ${c.id}: anchor not found once on ${c.location}`);
    }
    for (const d of needsKey.distinctNeeds ?? []) {
      for (const id of d.moments ?? []) known(id, "distinctNeeds");
      if (!d.why) report(name, `needs.expected.json distinctNeeds ${d.moments}: say why in one sentence`);
    }
  }

  const picks = [];
  for (const b of ["brand-a", "brand-b"]) {
    const bExpectedPath = join(dir, b, "expected.json");
    if (!existsSync(bExpectedPath)) {
      report(name, `${b}/expected.json missing`);
      continue;
    }
    const brand = readJson(bExpectedPath);
    if (!validateBrand(brand)) report(name, `${b}/expected.json: ${fmt(validateBrand.errors)}`);
    if (!existsSync(join(dir, b, brand.brief ?? ""))) report(name, `${b}: brief ${brand.brief} missing`);
    for (const h of brand.heroCandidates ?? []) if (!seen.has(h)) report(name, `${b}: hero candidate ${h} is not a moment id`);
    if (brand.mustNotPick?.includes(brand.soundSystem)) report(name, `${b}: mustNotPick includes its own pick`);
    picks.push(brand.soundSystem);
  }
  if (picks.length === 2 && picks[0] === picks[1]) report(name, "brand-a and brand-b pick the same sound system");

  const nSilent = expected.mustStaySilent?.length ?? 0;
  const nLabelled = expected.moments?.length ?? 0;
  console.log(`${name}: ${nLabelled} labelled moments, ${nSilent} must stay silent`);
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`\nAll ${fixtures.length} fixtures pass.${fix ? " (locations refreshed from anchors)" : ""}`);

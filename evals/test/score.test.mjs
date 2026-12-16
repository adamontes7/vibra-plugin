import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  expectedRole,
  compareBrandRuns,
  matchMoments,
  meetsBar,
  mustViolations,
  parseBrandDescriptors,
  parseLocation,
  privacyCheck,
  sameSystem,
  scoreAudit,
  scoreBrand,
  stats,
} from "../lib/score.mjs";

const fixtures = new URL("../fixtures/", import.meta.url);
const load = (p) => JSON.parse(readFileSync(new URL(p, fixtures), "utf8"));
const next = load("nextjs-app/expected.json");

/** A plan that copies the answer key exactly: what a perfect audit would write. */
function perfectPlan(expected) {
  return {
    soundSystem: "organic-natural",
    brand: { descriptors: ["Calm", "Soft", "Grounded"], profile: ".vibra/brand.md" },
    moments: expected.moments.map((m) => ({ id: m.id, location: m.location, decision: m.decision, role: m.role ? expectedRole(m) : null, strength: m.strength ?? null })),
  };
}

test("parseLocation normalises paths and ranges", () => {
  assert.deepEqual(parseLocation("app/todos/page.tsx:39"), { file: "app/todos/page.tsx", path: "app/todos/page.tsx", line: 39 });
  assert.deepEqual(parseLocation(".\\App\\Todos\\page.tsx:39-41"), { file: "app/todos/page.tsx", path: "App/Todos/page.tsx", line: 39 });
  assert.equal(parseLocation("no line"), null);
});

test("a plan that copies the key scores 1.0 everywhere", () => {
  const s = scoreAudit(perfectPlan(next), next);
  assert.equal(s.recall.value, 1);
  assert.equal(s.precision.value, 1);
  assert.equal(s.silence.value, 1);
  assert.equal(s.decision.value, 1);
  assert.equal(s.role.value, 1);
  assert.equal(s.strength.exact, s.strength.compared);
  assert.deepEqual(s.missed, []);
  assert.deepEqual(s.falseCues, []);
});

test("every fixture's own key scores perfectly (the scorer reads every key)", () => {
  for (const f of ["nextjs-app", "vite-spa", "expo-app", "swiftui-app"]) {
    const key = load(`${f}/expected.json`);
    const s = scoreAudit(perfectPlan(key), key);
    assert.equal(s.recall.value, 1, f);
    assert.equal(s.precision.value, 1, f);
    assert.equal(s.silence.value, 1, f);
  }
});

test("a moment found two lines away still matches; seven lines away does not", () => {
  const plan = perfectPlan(next);
  const [file, line] = plan.moments[0].location.split(":");
  plan.moments[0].location = `${file}:${Number(line) + 2}`;
  assert.equal(scoreAudit(plan, next).recall.value, 1);
  plan.moments[0].location = `${file}:${Number(line) + 7}`;
  const s = scoreAudit(plan, next);
  assert.ok(s.recall.value < 1);
  assert.deepEqual(s.missed, [next.moments[0].id]);
});

test("a cue on a must-stay-silent place costs precision and silence", () => {
  const plan = perfectPlan(next);
  const silent = next.mustStaySilent[0];
  plan.moments.push({ id: "oops", location: silent.location, decision: "sound", role: "confirmation", strength: "subtle" });
  const s = scoreAudit(plan, next);
  assert.ok(s.precision.value < 1);
  assert.equal(s.silence.kept, s.silence.total - 1);
  assert.deepEqual(s.cuedOnSilent, [silent.id]);
  assert.match(s.falseCues[0].why, /must stay silent/);
});

test("a cue on a moment labelled silent with no accept is a false cue; with accept it is fine", () => {
  const silentNoAccept = next.moments.find((m) => m.decision === "silent" && !(m.accept ?? []).some((d) => d !== "silent"));
  const silentWithAccept = next.moments.find((m) => m.decision === "silent" && (m.accept ?? []).includes("haptic"));
  assert.ok(silentNoAccept && silentWithAccept, "the Next.js key has both kinds");
  const plan = perfectPlan(next);
  plan.moments.find((m) => m.id === silentNoAccept.id).decision = "sound";
  plan.moments.find((m) => m.id === silentWithAccept.id).decision = "haptic";
  const s = scoreAudit(plan, next);
  assert.equal(s.precision.cued, s.precision.good + 1);
  assert.deepEqual(s.falseCues.map((f) => f.id), [silentNoAccept.id]);
});

test("unmatched extra cues count against precision, not recall", () => {
  const plan = perfectPlan(next);
  plan.moments.push({ id: "extra", location: "app/nowhere.tsx:1", decision: "sound" });
  const s = scoreAudit(plan, next);
  assert.equal(s.recall.value, 1);
  assert.equal(s.precision.good, s.precision.cued - 1);
});

test("an empty or missing plan scores zero recall and no precision", () => {
  const s = scoreAudit({}, next);
  assert.equal(s.recall.value, 0);
  assert.equal(s.precision.value, null);
  assert.equal(s.silence.value, 1);
  assert.equal(meetsBar({ recall: s.recall.value, precision: s.precision.value, silence: s.silence.value, mustViolations: 0 }).pass, false);
});

test("matching is one to one and nearest first", () => {
  const exp = {
    moments: [
      { id: "a", location: "x.ts:10", decision: "sound" },
      { id: "b", location: "x.ts:12", decision: "sound" },
    ],
    mustStaySilent: [],
  };
  const { pairs } = matchMoments(
    [
      { id: "p1", location: "x.ts:12", decision: "sound" },
      { id: "p2", location: "x.ts:11", decision: "sound" },
    ],
    exp,
  );
  const by = Object.fromEntries(pairs.map((p) => [p.plan.id, p.expected.id]));
  assert.deepEqual(by, { p1: "b", p2: "a" });
});

test("a call site in the view matches the labelled moment inside its handler", () => {
  const src = [
    "function deleteTodo(todo) {", // 1
    "  setTodos([]);", // 2
    '  toast("Todo deleted");', // 3
    "}", // 4
    "", "", "", "", "", "", // 5-10
    '<button onClick={() => deleteTodo(todo)} className="group-hover:opacity-100">', // 11
    "<Dialog onConfirm={clearAll} />", // 12
    "const clearAll = () => {", // 13
    '  toast.success("Cleared");', // 14
    "};", // 15
  ].join("\n");
  const exp = {
    moments: [
      { id: "todo-delete", location: "a.tsx:3", decision: "sound" },
      { id: "clear", location: "a.tsx:14", decision: "sound" },
    ],
    mustStaySilent: [{ id: "row-hover", location: "a.tsx:11" }],
  };
  const plan = { moments: [
    { id: "p-delete", location: "a.tsx:11", decision: "sound" },
    { id: "p-clear", location: "a.tsx:12", decision: "sound" },
  ] };
  const without = scoreAudit(plan, exp);
  assert.equal(without.recall.value, 0.5); // p-clear is 2 lines from line 14; p-delete lands on the hover
  assert.equal(without.silence.kept, 0);
  const s = scoreAudit(plan, exp, { sources: (f) => (f === "a.tsx" ? src : null) });
  assert.equal(s.recall.value, 1);
  assert.equal(s.precision.value, 1);
  assert.equal(s.silence.kept, 1);
});

test("brand descriptors come from the brand profile's Descriptors section", () => {
  const md = "# Brand\n\n## Descriptors\n\nThree words (for example Spacious · Deep · Swoopy).\n\n**Calm · Soft · Grounded**\n";
  assert.deepEqual(parseBrandDescriptors(md), ["Calm", "Soft", "Grounded"]);
  assert.equal(parseBrandDescriptors("nothing here"), null);
});

test("sound system names match by id or slug", () => {
  assert.ok(sameSystem("organic-natural", "organic-natural"));
  assert.ok(sameSystem("Organic / Natural", "organic-natural"));
  assert.ok(sameSystem("sys-organic-natural", "organic-natural"));
  assert.ok(!sameSystem("futuristic-sci-fi", "organic-natural"));
  assert.ok(!sameSystem(null, "organic-natural"));
});

test("brand scoring: expected, acceptable and must-not-pick systems", () => {
  const a = load("nextjs-app/brand-a/expected.json");
  const b = load("nextjs-app/brand-b/expected.json");
  const md = "## Descriptors\n\n**Calm · Soft · Grounded**";
  assert.equal(scoreBrand({ plan: { soundSystem: "organic-natural" }, brandMd: md }, a).ok, true);
  assert.equal(scoreBrand({ plan: { soundSystem: "casual-bubbly" }, brandMd: md }, a).systemVerdict, "must-not-pick");
  for (const s of b.alsoAcceptable ?? []) assert.equal(scoreBrand({ plan: { soundSystem: s }, brandMd: md }, b).systemVerdict, "acceptable");
});

test("the two brand runs must pick different systems and keep the same cues", () => {
  const pa = perfectPlan(next);
  const pb = { ...perfectPlan(next), soundSystem: "casual-bubbly" };
  const c = compareBrandRuns(pa, pb, next);
  assert.equal(c.systemsDiffer, true);
  assert.equal(c.cueAgreement.value, 1);
  assert.equal(compareBrandRuns(pa, perfectPlan(next), next).systemsDiffer, false);
});

test("must violations come from the validator's counts", () => {
  assert.equal(mustViolations({ pass: true, counts: { must: 0, should: 2 } }), 0);
  assert.equal(mustViolations({ findings: [{ severity: "must" }, { severity: "should" }] }), 1);
  assert.equal(mustViolations({ error: "down" }), null);
});

test("the D9 bar", () => {
  assert.equal(meetsBar({ recall: 0.8, precision: 0.8, silence: 0.9, mustViolations: 0 }).pass, true);
  const r = meetsBar({ recall: 0.79, precision: 0.9, silence: 0.95, mustViolations: 1 });
  assert.equal(r.pass, false);
  assert.equal(r.fails.length, 2);
});

test("stats", () => {
  const s = stats([1, 0.5, null, 0.75]);
  assert.equal(s.n, 3);
  assert.equal(s.mean, 0.75);
  assert.equal(s.min, 0.5);
  assert.ok(Math.abs(s.sd - 0.2041) < 0.001);
});

test("privacy check flags code and long strings, counts locations", () => {
  const calls = [
    {
      tool: "recommend_events",
      input: { moments: [{ id: "a", label: "form submit succeeded, frequent, has visual toast", location: "app/page.tsx:12" }] },
    },
    { tool: "recommend_events", input: { moments: [{ label: "const [todos, setTodos] = useState([])" }] } },
    { tool: "validate_sound_plan", input: { plan: { moments: [{ reason: "x".repeat(500) }] } } },
  ];
  const p = privacyCheck(calls);
  assert.equal(p.locations, 1);
  assert.equal(p.flagged.length, 2);
  assert.match(p.flagged[0].why, /code/);
  assert.match(p.flagged[1].why, /500 characters/);
});

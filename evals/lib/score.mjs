// Scores one eval run against a golden fixture's answer key (evals/fixtures).
// Pure functions: no file system, no network. The rules are the ones in
// evals/fixtures/README.md ("Scoring the plugin against it").

import rubric from "../../skills/vibra-sound-audit/references/rubric.json" with { type: "json" };

export const STRENGTHS = ["subtle", "medium", "strong"];

/** D9 strawman (epic #39): recall ≥ 0.8, precision ≥ 0.8, zero "must" violations, ≥ 0.9 of must-stay-silent left silent. */
export const D9 = { recall: 0.8, precision: 0.8, mustViolations: 0, silence: 0.9 };

const ratio = (num, den) => (den === 0 ? null : num / den);
const isCue = (decision) => decision != null && decision !== "silent";

/** "app/todos/page.tsx:39" -> { file: "app/todos/page.tsx", line: 39 }. Tolerates ./, backslashes and ranges (":39-41"). */
export function parseLocation(location) {
  if (typeof location !== "string") return null;
  const m = /^(.*?):(\d+)(?:[-–]\d+)?$/.exec(location.trim());
  if (!m) return null;
  const path = m[1].replace(/\\/g, "/").replace(/^\.\//, "").replace(/^\/+/, "");
  return { file: path.toLowerCase(), path, line: Number(m[2]) };
}

const NOT_HANDLERS = new Set(["if", "for", "while", "switch", "return", "function", "catch", "typeof", "await", "new", "map", "filter", "forEach", "then", "set", "get", "push", "toast", "Button", "View", "Text"]);

/**
 * The line ranges of the local functions a line calls or passes as a handler
 * (`onClick={() => deleteTodo(todo)}`, `onConfirm={clearCompleted}`), found in
 * the same file: `function name(`, `const name = (...) =>`, `func name(`.
 * Skills anchor a user action where it happens in the view; answer keys may
 * anchor it inside the handler. Both name the same moment.
 */
export function handlerRanges(source, line) {
  if (typeof source !== "string") return [];
  const lines = source.split(/\r?\n/);
  const text = lines[line - 1] ?? "";
  const names = new Set();
  for (const m of text.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g)) names.add(m[1]);
  for (const m of text.matchAll(/=\{\s*([A-Za-z_$][\w$]*)\s*\}/g)) names.add(m[1]);
  const out = [];
  for (const name of names) {
    if (NOT_HANDLERS.has(name) || /^set[A-Z]/.test(name)) continue;
    const def = new RegExp(`(?:function\\s+${name}\\s*[(<]|(?:const|let|var)\\s+${name}\\s*=|func\\s+${name}\\s*\\()`);
    const start = lines.findIndex((l) => def.test(l));
    if (start < 0 || start === line - 1) continue;
    let depth = 0;
    let opened = false;
    let end = start;
    for (let i = start; i < lines.length; i++) {
      for (const ch of lines[i]) {
        if (ch === "{") (depth++, (opened = true));
        else if (ch === "}") depth--;
      }
      end = i;
      if (opened && depth <= 0) break;
    }
    out.push({ name, start: start + 1, end: end + 1 });
  }
  return out;
}

/**
 * Pairs the plugin's moments with the answer key's entries (labelled moments
 * and must-stay-silent places), one to one, nearest first. A pair needs the
 * same file and a line within `tolerance` lines, or (with `sources`) a call
 * site whose handler contains the labelled moment.
 */
export function matchMoments(planMoments, expected, tolerance = 3, sources = null) {
  const targets = [
    ...expected.moments.map((m) => ({ kind: "moment", entry: m, loc: parseLocation(m.location) })),
    ...expected.mustStaySilent.map((m) => ({ kind: "mustStaySilent", entry: m, loc: parseLocation(m.location) })),
  ];
  const plan = planMoments.map((m) => ({ entry: m, loc: parseLocation(m.location) }));
  const pairs = [];
  plan.forEach((p, i) => {
    if (!p.loc) return;
    targets.forEach((t, j) => {
      if (!t.loc || t.loc.file !== p.loc.file) return;
      const d = Math.abs(t.loc.line - p.loc.line);
      // A cued plan moment prefers a labelled moment over a silent place at the same distance.
      if (d <= tolerance) pairs.push({ i, j, d: d + (t.kind === "mustStaySilent" ? 0.5 : 0) });
    });
    // A call site in the view matches a labelled moment inside the handler it calls.
    // It ranks after an exact line match and before a silent place on the same line
    // (a click on a hover-revealed button is the click, not the hover).
    const ranges = sources ? handlerRanges(sources(p.loc.path), p.loc.line) : [];
    for (const r of ranges) {
      targets.forEach((t, j) => {
        if (t.kind === "moment" && t.loc && t.loc.file === p.loc.file && t.loc.line >= r.start && t.loc.line <= r.end) pairs.push({ i, j, d: 0.25, via: r.name });
      });
    }
  });
  pairs.sort((a, b) => a.d - b.d || a.i - b.i || a.j - b.j);
  const planTo = new Map();
  const targetTo = new Map();
  for (const { i, j } of pairs) {
    if (planTo.has(i) || targetTo.has(j)) continue;
    planTo.set(i, j);
    targetTo.set(j, i);
  }
  return {
    pairs: [...planTo].map(([i, j]) => ({ plan: plan[i].entry, kind: targets[j].kind, expected: targets[j].entry })),
    unmatchedPlan: plan.filter((_, i) => !planTo.has(i)).map((p) => p.entry),
    unmatchedExpected: targets.filter((_, j) => !targetTo.has(j)).map((t) => ({ kind: t.kind, expected: t.entry })),
  };
}

const acceptable = (e) => new Set([e.decision, ...(e.accept ?? [])]);
const canCue = (e) => [...acceptable(e)].some(isCue);

/** Moment recall, precision, silence rate and decision quality for one plan. */
export function scoreAudit(plan, expected, { tolerance = 3, sources = null } = {}) {
  const moments = Array.isArray(plan?.moments) ? plan.moments : [];
  const { pairs, unmatchedPlan, unmatchedExpected } = matchMoments(moments, expected, tolerance, sources);

  const labelledCued = expected.moments.filter((m) => isCue(m.decision));
  const found = new Set(pairs.filter((p) => p.kind === "moment" && isCue(p.plan.decision)).map((p) => p.expected.id));
  const recallHits = labelledCued.filter((m) => found.has(m.id));
  const missed = labelledCued.filter((m) => !found.has(m.id)).map((m) => m.id);

  const cued = moments.filter((m) => isCue(m.decision));
  const pairOf = new Map(pairs.map((p) => [p.plan, p]));
  const good = [];
  const falseCues = [];
  for (const m of cued) {
    const p = pairOf.get(m);
    if (p && p.kind === "moment" && canCue(p.expected)) good.push(m);
    else falseCues.push({ id: m.id, location: m.location, why: !p ? "no labelled moment near it" : p.kind === "mustStaySilent" ? `must stay silent: ${p.expected.id}` : `labelled silent: ${p.expected.id}` });
  }

  const silentPlaces = expected.mustStaySilent;
  const cuedOnSilent = new Set(pairs.filter((p) => p.kind === "mustStaySilent" && isCue(p.plan.decision)).map((p) => p.expected.id));
  // An unpaired cue on a silent place's exact line also breaks it.
  for (const s of silentPlaces) {
    const sl = parseLocation(s.location);
    if (!sl) continue;
    for (const m of cued.filter((c) => !pairOf.has(c))) {
      const ml = parseLocation(m.location);
      if (ml && ml.file === sl.file && ml.line === sl.line) cuedOnSilent.add(s.id);
    }
  }

  const labelledPairs = pairs.filter((p) => p.kind === "moment");
  const decisionOk = labelledPairs.filter((p) => acceptable(p.expected).has(p.plan.decision));
  const bothCued = labelledPairs.filter((p) => isCue(p.plan.decision) && isCue(p.expected.decision));
  const roleOk = bothCued.filter((p) => roleWord(p.plan.role) === expectedRole(p.expected));
  const strengthSteps = bothCued
    .filter((p) => STRENGTHS.includes(p.plan.strength) && STRENGTHS.includes(p.expected.strength))
    .map((p) => Math.abs(STRENGTHS.indexOf(p.plan.strength) - STRENGTHS.indexOf(p.expected.strength)));

  return {
    recall: { hit: recallHits.length, total: labelledCued.length, value: ratio(recallHits.length, labelledCued.length) },
    precision: { good: good.length, cued: cued.length, value: ratio(good.length, cued.length) },
    silence: { kept: silentPlaces.length - cuedOnSilent.size, total: silentPlaces.length, value: ratio(silentPlaces.length - cuedOnSilent.size, silentPlaces.length) },
    decision: { ok: decisionOk.length, matched: labelledPairs.length, value: ratio(decisionOk.length, labelledPairs.length) },
    role: { ok: roleOk.length, compared: bothCued.length, value: ratio(roleOk.length, bothCued.length) },
    strength: {
      exact: strengthSteps.filter((s) => s === 0).length,
      nearMiss: strengthSteps.filter((s) => s === 1).length,
      compared: strengthSteps.length,
    },
    counts: { planMoments: moments.length, cued: cued.length, unmatchedPlan: unmatchedPlan.length },
    missed,
    falseCues,
    cuedOnSilent: [...cuedOnSilent],
    notFound: unmatchedExpected.filter((u) => u.kind === "moment").map((u) => u.expected.id),
  };
}

/** Reads the three descriptors from `.vibra/brand.md` ("## Descriptors" then "**Calm · Soft · Grounded**"). */
export function parseBrandDescriptors(brandMd) {
  if (typeof brandMd !== "string") return null;
  const lines = brandMd.split(/\r?\n/);
  const i = lines.findIndex((l) => /^#{1,6}\s*descriptors\b/i.test(l.trim()));
  const candidates = i >= 0 ? lines.slice(i, i + 8) : lines;
  for (const l of candidates) {
    const bold = /\*\*([^*]+)\*\*/.exec(l);
    const parts = bold ? bold[1].split(/\s*[·•|,/]\s*/).map((s) => s.trim()).filter(Boolean) : [];
    if (parts.length === 3) return parts;
  }
  for (const l of candidates) {
    const m = /\*{0,2}([A-Z][\w-]*(?:\s*[·•|,/]\s*[A-Z][\w-]*){2})\*{0,2}/.exec(l.replace(/^#{1,6}\s*descriptors\s*:?\s*/i, ""));
    if (m) return m[1].split(/\s*[·•|,/]\s*/).map((s) => s.trim());
  }
  return null;
}

const slug = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Every rubric role word and alias, to its rubric 1.0 role (saved-or-done -> success). */
const ROLE_OF = new Map(rubric.roleMap.flatMap((r) => [[r.role, r.role], ...r.aliases.map((a) => [a, r.role])]));

/** A role as its rubric 1.0 word: labels slug ("Toggle On" -> toggle-on) and older aliases resolve. */
export function roleWord(role) {
  const k = slug(role);
  return ROLE_OF.get(k) ?? k;
}

/** The answer key's role word: its subcategory (the rubric role's label), else its role. */
export const expectedRole = (m) => roleWord(m.subcategory ?? m.role);

/** True when a plan's soundSystem (id or slug, e.g. "sys-organic-natural" or "Organic / Natural") names the expected slug. */
export function sameSystem(planSystem, expectedSlug) {
  const a = slug(planSystem);
  const b = slug(expectedSlug);
  if (!a || !b) return false;
  return a === b || a.endsWith(`-${b}`) || a.startsWith(`${b}-`);
}

/** Did the brand profile and the sound system follow the brief? */
export function scoreBrand({ plan, brandMd }, brandExpected) {
  const descriptors = parseBrandDescriptors(brandMd) ?? (Array.isArray(plan?.brand?.descriptors) ? plan.brand.descriptors : null);
  const pool = new Set((brandExpected.descriptorPool ?? []).map((d) => d.toLowerCase()));
  const inPool = descriptors ? descriptors.filter((d) => pool.has(String(d).toLowerCase())).length : 0;
  const system = plan?.soundSystem ?? null;
  let verdict = "other";
  if (sameSystem(system, brandExpected.soundSystem)) verdict = "expected";
  else if ((brandExpected.alsoAcceptable ?? []).some((s) => sameSystem(system, s))) verdict = "acceptable";
  else if ((brandExpected.mustNotPick ?? []).some((s) => sameSystem(system, s))) verdict = "must-not-pick";
  return {
    descriptors,
    descriptorsInPool: inPool,
    soundSystem: system,
    systemVerdict: verdict,
    ok: (verdict === "expected" || verdict === "acceptable") && inPool >= 2,
  };
}

/**
 * Compares the two brand runs of one fixture/host/rep: the systems must
 * differ, and the moment decisions should not change (the brand changes which
 * sounds play, not where).
 */
export function compareBrandRuns(planA, planB, expected, { tolerance = 3, sources = null } = {}) {
  const decisionsBy = (plan) => {
    const out = new Map();
    for (const p of matchMoments(plan?.moments ?? [], expected, tolerance, sources).pairs) if (p.kind === "moment") out.set(p.expected.id, isCue(p.plan.decision));
    return out;
  };
  const a = decisionsBy(planA);
  const b = decisionsBy(planB);
  const shared = [...a.keys()].filter((k) => b.has(k));
  const same = shared.filter((k) => a.get(k) === b.get(k)).length;
  return {
    systemsDiffer: !!planA?.soundSystem && !!planB?.soundSystem && slug(planA.soundSystem) !== slug(planB.soundSystem),
    cueAgreement: { same, shared: shared.length, value: ratio(same, shared.length) },
  };
}

/** Counts "must" findings in a validate_sound_plan answer. null when the check could not run. */
export function mustViolations(validation) {
  if (!validation || validation.error) return null;
  if (validation.counts && typeof validation.counts.must === "number") return validation.counts.must;
  return (validation.findings ?? []).filter((f) => f.severity === "must").length;
}

/** Checks one cell's audit numbers against the D9 bar. Missing numbers fail. */
export function meetsBar({ recall, precision, silence, mustViolations: must }, bar = D9) {
  const fails = [];
  if (recall == null || recall < bar.recall) fails.push(`recall ${fmt(recall)} < ${bar.recall}`);
  if (precision == null || precision < bar.precision) fails.push(`precision ${fmt(precision)} < ${bar.precision}`);
  if (silence == null || silence < bar.silence) fails.push(`silence ${fmt(silence)} < ${bar.silence}`);
  if (must == null || must > bar.mustViolations) fails.push(`must violations ${must ?? "unknown"} > ${bar.mustViolations}`);
  return { pass: fails.length === 0, fails };
}

export const fmt = (v, digits = 2) => (v == null || Number.isNaN(v) ? "–" : Number(v).toFixed(digits));

/** Mean, min, max and population standard deviation of the numbers present. */
export function stats(values) {
  const xs = values.filter((v) => typeof v === "number" && !Number.isNaN(v));
  if (xs.length === 0) return { n: 0, mean: null, min: null, max: null, sd: null };
  const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length);
  return { n: xs.length, mean, min: Math.min(...xs), max: Math.max(...xs), sd };
}

// ---------------------------------------------------------------------------
// Privacy: what the plugin sent to the server.

const CODE_PATTERNS = [
  /\bimport\s+[\w{*][^\n]*\bfrom\s+["']/,
  /\bfunction\s*\w*\s*\([^)]*\)\s*\{/,
  /=>\s*\{/,
  /<\/?[A-Z][A-Za-z0-9]*(\s+[a-zA-Z-]+=|\s*\/?>)/,
  /\b(const|let|var)\s+\w+\s*=\s*/,
  /\buse(State|Effect|Router)\s*\(/,
  /\b(struct|func|class)\s+\w+[^\n]*\{/,
  /\btoast\.\w+\(/,
];

/**
 * Walks the arguments the agent passed to Vibra tools and flags strings that
 * look like source code or are suspiciously long. `location` fields are
 * file:line paths that the sound plan carries by design; they are counted, not flagged.
 */
export function privacyCheck(toolCalls, { maxString = 400 } = {}) {
  const flagged = [];
  let strings = 0;
  let locations = 0;
  const walk = (v, path, tool) => {
    if (typeof v === "string") {
      strings++;
      if (/(^|\.)location$/.test(path)) {
        locations++;
        return;
      }
      const hit = CODE_PATTERNS.find((re) => re.test(v));
      if (hit || v.length > maxString) flagged.push({ tool, path, why: hit ? `looks like code (${hit.source.slice(0, 24)}…)` : `${v.length} characters`, sample: v.slice(0, 120) });
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`, tool));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k, tool);
  };
  for (const c of toolCalls) walk(c.input, "", c.tool);
  return { calls: toolCalls.length, strings, locations, flagged };
}

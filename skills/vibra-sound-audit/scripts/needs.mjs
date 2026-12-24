#!/usr/bin/env node
// The Vibra needs record: discovery's local, versioned record of the sounds and
// haptics an app needs, where each one would be used, and what the person
// decided about each. It reads and writes .vibra/sound-needs.json and writes the
// readable summary .vibra/sound-needs.md next to it.
//
// Hand-written in this repo, not generated. It never reads the Vibra catalog,
// so discovery works with an empty one. (vibra.mjs, the catalog engine, is
// generated from the website repo; this file is not.)
//
//   node needs.mjs merge <proposal.json | ->   add an audit's findings; keeps every decision
//   node needs.mjs apply <ops.json | ->        the person's decisions and edits
//   node needs.mjs plan                        the batch review: one approve-all question, then at most
//                                              eight grouped ones (Markdown; --json for data)
//   node needs.mjs card [<moment> | next]      the review card for one moment (Markdown; --json for data)
//   node needs.mjs status                      review progress and the next moment to review
//   node needs.mjs summary                     write .vibra/sound-needs.md (--stdout to print it instead)
//   node needs.mjs relocate                    find each code reference again after the code moved
//   node needs.mjs check                       check the record
//
// Options: --file <record> (default .vibra/sound-needs.json), --root <repo root>
// (default the current folder), --now <ISO time> (for tests), --later (next
// includes moments left for later).
//
// Every command but card and summary --stdout prints one JSON object:
// { "ok": true, "data": ..., "summary": "..." } or { "ok": false, "error": "..." }.

import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join, resolve, relative, isAbsolute } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

export const RECORD_VERSION = 1;
export const RECORD_SCHEMA = "vibra.sound-needs";
export const DEFAULT_FILE = ".vibra/sound-needs.json";
export const CHANNELS = ["sound", "haptic"];
export const DECISIONS = ["undecided", "approved", "silent", "deferred"];

const DECISION_ALIASES = {
  undecided: "undecided", open: "undecided", unanswered: "undecided", reopen: "undecided",
  approved: "approved", approve: "approved", yes: "approved",
  silent: "silent", silence: "silent", "keep silent": "silent", declined: "silent", decline: "silent", no: "silent",
  deferred: "deferred", defer: "deferred", later: "deferred", "review later": "deferred",
};
const DECISION_WORDS = { approved: "Approved", silent: "Kept silent", deferred: "Later", undecided: "Not reviewed" };

// ---------- small helpers ----------

class NeedsError extends Error {}
const fail = (msg) => { throw new NeedsError(msg); };

export function norm(s) {
  return String(s ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}

export function fingerprint(s) {
  const n = norm(s);
  return n ? createHash("sha1").update(n).digest("hex").slice(0, 12) : "none";
}

export function slug(s) {
  return String(s ?? "").toLowerCase().replace(/['’]/g, "").normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/g, "") || "item";
}

function uniqueId(prefix, base, taken) {
  const root = `${prefix}-${slug(base)}`;
  let id = root;
  for (let i = 2; taken.has(id); i++) id = `${root}-${i}`;
  return id;
}

const text = (v) => (v === undefined || v === null ? null : String(v).trim() || null);
const sentence = (s) => { const t = text(s); return t ? (/[.!?…]$/.test(t) ? t : `${t}.`) : ""; };
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function decisionOf(value) {
  const d = DECISION_ALIASES[norm(value)];
  if (!d) fail(`"${value}" is not a decision: use approved, silent, deferred or undecided`);
  return d;
}

// Discovery never names catalog Events, sound systems or links. Reject them
// where a person or an agent writes a need, so the record stays catalog-free.
const CATALOG_KEYS = new Set(["eventId", "event", "auditionUrl", "soundSystem", "downloadUrl", "assetPath", "file"]);
const CATALOG_TEXT = [
  [/\bevt-[a-z0-9]+(?:-[a-z0-9]+)+/i, "a catalog Event id"],
  [/https?:\/\//i, "a link"],
  [/\.(?:wav|mp3|m4a|caf|ogg|ahap|aiff?)\b/i, "a sound or haptic file"],
];
// Every key is checked; only the prose fields (textFields) are scanned for ids,
// links and file names, since code references may quote any code.
function guardCatalogFree(obj, where, textFields) {
  for (const [key, value] of Object.entries(obj ?? {})) {
    if (CATALOG_KEYS.has(key) && value !== undefined && value !== null) fail(`${where}: "${key}" is catalog data. Discovery records what the app needs, not catalog Events, sound systems, links or files`);
    if (typeof value === "string" && (!textFields || textFields.includes(key))) {
      for (const [re, what] of CATALOG_TEXT) if (re.test(value)) fail(`${where}.${key}: has ${what} ("${value.match(re)[0]}"). Describe the sound or haptic in plain words instead`);
    }
  }
}
const NEED_TEXT_FIELDS = ["name", "family", "means", "distinct", "sound", "haptic", "words"];
const PLACEMENT_TEXT_FIELDS = ["title", "when", "who", "becameTrue", "fires", "existing", "conditions", "words", "soundWhy", "hapticWhy"];
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj?.[k] !== undefined).map((k) => [k, obj[k]]));

// ---------- the record ----------

export function emptyRecord(now) {
  return {
    schema: RECORD_SCHEMA,
    version: RECORD_VERSION,
    createdAt: now,
    updatedAt: now,
    app: { name: null, purpose: null, stack: null, platforms: [] },
    feel: { words: [], source: null },
    needs: [],
    placements: [],
    coincidences: [],
    questions: [],
    leaveSilent: [],
    existingFeedback: [],
    audits: [],
    log: [],
  };
}

export function loadRecord(file, now) {
  if (!existsSync(file)) return emptyRecord(now);
  let record;
  try { record = JSON.parse(readFileSync(file, "utf8")); }
  catch (e) { fail(`${file} is not valid JSON (${e.message}). Fix it or move it aside; nothing was changed`); }
  if (record.schema !== RECORD_SCHEMA) fail(`${file} is not a Vibra needs record (schema "${record.schema}")`);
  if (!Number.isInteger(record.version) || record.version > RECORD_VERSION) fail(`${file} is version ${record.version}; this plugin reads up to ${RECORD_VERSION}. Update the plugin`);
  const base = emptyRecord(record.createdAt ?? now);
  return { ...base, ...record, app: { ...base.app, ...record.app }, feel: { ...base.feel, ...record.feel } };
}

export function saveRecord(file, record) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(record, null, 2)}\n`);
  renameSync(tmp, file);
}

const active = (list) => list.filter((x) => !x.retired);
const needById = (r, id) => r.needs.find((n) => n.id === id);
const placementById = (r, id) => r.placements.find((p) => p.id === id);
const placementsOf = (r, needId) => active(r.placements).filter((p) => p.need === needId);

export function briefOf(record, placement, channel) {
  return text(needById(record, placement.need)?.[channel]);
}

export function triggerOf(placement) {
  return [placement.when, placement.fires, placement.conditions].map(norm).join(" | ");
}

function logOp(record, ctx, op, target, detail) {
  record.log.push({ at: ctx.now, by: ctx.by, op, target, ...(detail ? { detail } : {}) });
}

function newChannel(why) {
  return { why: text(why), decision: "undecided", at: null, by: null, words: null, note: null, pinned: null, reopened: null };
}

function channelInput(v) {
  if (v === undefined || v === null) return {};
  return typeof v === "string" ? { why: v } : v;
}

// The reopen rules. A decision is pinned to the brief and the trigger it was made
// against. A changed trigger reopens both channels, whatever was decided. A
// changed brief reopens that channel's approval; deliberate silence and "later"
// stay as they are, because "no sound here" doesn't depend on what the sound is.
export function normalize(record, ctx) {
  const reopened = [];
  for (const p of active(record.placements)) {
    const trig = fingerprint(triggerOf(p));
    for (const ch of CHANNELS) {
      const c = p[ch];
      if (!c || c.decision === "undecided" || !c.pinned) continue;
      const brief = briefOf(record, p, ch);
      let because = null;
      if (c.pinned.trigger !== trig) because = "the trigger changed";
      else if (c.decision === "approved" && c.pinned.brief !== fingerprint(brief)) because = brief ? `the ${ch} brief changed` : `no ${ch} is proposed any more`;
      if (!because) continue;
      p[ch] = { ...c, decision: "undecided", pinned: null, reopened: { at: ctx.now, because, was: c.decision } };
      reopened.push({ placement: p.id, channel: ch, because, was: c.decision });
    }
  }
  return reopened;
}

function setDecision(record, p, ch, decision, ctx, extra = {}) {
  const brief = briefOf(record, p, ch);
  if (!brief && (decision === "approved" || decision === "deferred")) {
    fail(`${p.id}: no ${ch} is proposed here, so there is nothing to ${decision === "approved" ? "approve" : "defer"}. Adjust it to add a ${ch} brief first`);
  }
  const prev = p[ch] ?? newChannel(null);
  p[ch] = {
    ...prev,
    decision,
    at: decision === "undecided" ? null : ctx.now,
    by: decision === "undecided" ? null : ctx.by,
    words: text(extra.words) ?? (decision === prev.decision ? prev.words : null),
    note: text(extra.note) ?? (decision === prev.decision ? prev.note : null),
    pinned: decision === "undecided" ? null : { brief: fingerprint(brief), trigger: fingerprint(triggerOf(p)) },
    reopened: null,
  };
}

// ---------- code references ----------

function insideRoot(root, file) {
  const abs = resolve(root, file);
  const rel = relative(root, abs);
  return rel && !rel.startsWith("..") && !isAbsolute(rel) ? abs : null;
}

// Find each reference's anchor text again, so a decision survives ordinary line
// movement. The anchor is the source of truth; the line number follows it.
export function relocate(record, root) {
  const moved = [];
  const missing = [];
  const cache = new Map();
  const linesOf = (abs) => {
    if (!cache.has(abs)) cache.set(abs, existsSync(abs) ? readFileSync(abs, "utf8").split(/\r?\n/) : null);
    return cache.get(abs);
  };
  for (const p of active(record.placements)) {
    for (const ev of p.evidence ?? []) {
      if (!ev.file || !ev.anchor) continue;
      const abs = insideRoot(root, ev.file);
      const lines = abs ? linesOf(abs) : null;
      const anchor = String(ev.anchor).trim();
      const hits = lines ? lines.map((l, i) => (l.includes(anchor) ? i + 1 : 0)).filter(Boolean) : [];
      if (hits.length === 0) {
        if (!ev.stale) missing.push({ placement: p.id, file: ev.file, anchor });
        ev.stale = true;
        continue;
      }
      const line = hits.reduce((best, h) => (Math.abs(h - (ev.line ?? h)) < Math.abs(best - (ev.line ?? best)) ? h : best), hits[0]);
      if (line !== ev.line) moved.push({ placement: p.id, file: ev.file, from: ev.line ?? null, to: line });
      ev.line = line;
      delete ev.stale;
    }
  }
  return { moved, missing };
}

function cleanEvidence(list) {
  return (Array.isArray(list) ? list : list ? [list] : []).map((e) => {
    if (typeof e === "string") {
      const m = /^(.*?):(\d+)$/.exec(e.trim());
      return m ? { file: m[1], line: Number(m[2]) } : { file: e.trim() };
    }
    return pick(e, ["file", "line", "anchor", "role", "note"]);
  }).filter((e) => e.file);
}

// ---------- lookups ----------

export function findPlacement(record, ref) {
  const list = active(record.placements);
  const q = norm(ref);
  if (!q) return { matches: [] };
  const exact = list.filter((p) => p.id === ref || norm(p.id) === q || norm(p.title) === q);
  if (exact.length) return { placement: exact[0], matches: exact };
  const partial = list.filter((p) => norm(p.title).includes(q) || norm(p.when).includes(q) || norm(p.id).includes(slug(ref)));
  return partial.length === 1 ? { placement: partial[0], matches: partial } : { matches: partial };
}

function resolveNeedRef(record, ref, keyMap) {
  if (ref === undefined || ref === null) return null;
  if (keyMap?.has(ref)) return keyMap.get(ref);
  const byId = needById(record, ref);
  if (byId) return byId.mergedInto ?? byId.id;
  const byName = active(record.needs).find((n) => norm(n.name) === norm(ref));
  return byName?.id ?? null;
}

function resolvePlacementRef(record, ref, keyMap) {
  if (keyMap?.has(ref)) return keyMap.get(ref);
  if (placementById(record, ref)) return ref;
  return active(record.placements).find((p) => norm(p.title) === norm(ref))?.id ?? null;
}

function makeNeed(record, input, ctx, origin) {
  guardCatalogFree(input, `need "${input.name}"`, NEED_TEXT_FIELDS);
  if (!text(input.name)) fail("a need needs a name");
  const taken = new Set(record.needs.map((n) => n.id));
  const need = {
    id: input.id && !taken.has(input.id) ? input.id : uniqueId("need", input.name, taken),
    name: text(input.name),
    family: text(input.family),
    means: text(input.means),
    distinct: text(input.distinct),
    sound: text(input.sound),
    haptic: text(input.haptic),
    origin,
    words: text(input.words),
    changedByPerson: false,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  };
  if (input.splitFrom) need.splitFrom = input.splitFrom;
  record.needs.push(need);
  return need;
}

function makePlacement(record, input, needId, ctx, origin) {
  guardCatalogFree(input, `moment "${input.title}"`, PLACEMENT_TEXT_FIELDS);
  if (!text(input.title)) fail("a moment needs a title");
  if (!text(input.when)) fail(`moment "${input.title}": say when the cue would fire ("when")`);
  const taken = new Set(record.placements.map((p) => p.id));
  const s = channelInput(input.sound);
  const h = channelInput(input.haptic);
  guardCatalogFree(s, `moment "${input.title}".sound`);
  guardCatalogFree(h, `moment "${input.title}".haptic`);
  const p = {
    id: input.id && !taken.has(input.id) ? input.id : uniqueId("pl", input.title, taken),
    need: needId,
    title: text(input.title),
    when: text(input.when),
    who: text(input.who),
    becameTrue: text(input.becameTrue),
    fires: text(input.fires),
    conditions: text(input.conditions),
    existing: text(input.existing),
    trace: Array.isArray(input.trace) ? input.trace.map(String) : [],
    evidence: cleanEvidence(input.evidence),
    sound: newChannel(s.why ?? input.soundWhy),
    haptic: newChannel(h.why ?? input.hapticWhy),
    origin,
    words: text(input.words),
    createdAt: ctx.now,
    updatedAt: ctx.now,
  };
  record.placements.push(p);
  return p;
}

// ---------- merge: an audit's findings ----------

export function merge(record, proposal, ctx) {
  const added = { needs: [], placements: [], coincidences: [], questions: [] };
  const kept = { needs: [], placements: [] };
  const triggerChanged = [];
  ctx = { ...ctx, by: "vibra" };

  if (proposal.app) record.app = { ...record.app, ...Object.fromEntries(Object.entries(pick(proposal.app, ["name", "purpose", "stack", "platforms"])).filter(([, v]) => v !== null && v !== "")) };
  if (proposal.feel && !record.feel.setByPerson) {
    const words = Array.isArray(proposal.feel) ? proposal.feel : proposal.feel.words;
    record.feel = { words: (words ?? []).map(String), source: proposal.feel.source ?? record.feel.source ?? null };
  }

  const needKeys = new Map();
  for (const n of proposal.needs ?? []) {
    const ref = n.key ?? n.id ?? n.name;
    const existing = (n.id && needById(record, n.id)) || active(record.needs).find((x) => norm(x.name) === norm(n.name));
    if (existing) {
      const target = existing.mergedInto ? needById(record, existing.mergedInto) : existing;
      guardCatalogFree(n, `need "${n.name}"`, NEED_TEXT_FIELDS);
      // The record is the person's: a re-run only fills what was never written.
      for (const f of ["family", "means", "distinct", "sound", "haptic"]) if (target[f] === undefined) target[f] = text(n[f]);
      needKeys.set(ref, target.id);
      kept.needs.push(target.id);
    } else {
      const need = makeNeed(record, n, ctx, "inferred");
      needKeys.set(ref, need.id);
      added.needs.push(need.id);
    }
  }

  const placementKeys = new Map();
  for (const pp of proposal.placements ?? []) {
    const ref = pp.key ?? pp.id ?? pp.title;
    const evidence = cleanEvidence(pp.evidence);
    const first = evidence.find((e) => e.anchor);
    const existing = (pp.id && placementById(record, pp.id))
      || (first && active(record.placements).find((p) => (p.evidence ?? []).some((e) => e.file === first.file && norm(e.anchor) === norm(first.anchor))))
      || active(record.placements).find((p) => norm(p.title) === norm(pp.title));
    if (existing && !existing.retired) {
      guardCatalogFree(pp, `moment "${pp.title}"`, PLACEMENT_TEXT_FIELDS);
      // Facts about the code are refreshed. The trigger, the need and every
      // decision stay, unless the sweep says the behaviour itself changed.
      if (evidence.length) existing.evidence = evidence;
      if (Array.isArray(pp.trace) && pp.trace.length) existing.trace = pp.trace.map(String);
      for (const f of ["who", "becameTrue", "existing"]) if (text(pp[f])) existing[f] = text(pp[f]);
      for (const ch of CHANNELS) {
        const why = channelInput(pp[ch]).why ?? pp[`${ch}Why`];
        if (!existing[ch]?.why && text(why)) existing[ch] = { ...(existing[ch] ?? newChannel(null)), why: text(why) };
      }
      if (pp.triggerChanged) {
        for (const f of ["when", "fires", "conditions"]) if (pp[f] !== undefined) existing[f] = text(pp[f]);
        triggerChanged.push({ placement: existing.id, reason: text(pp.reason) ?? "the code now fires it at a different point" });
        logOp(record, ctx, "trigger-changed", existing.id, text(pp.reason));
      }
      existing.updatedAt = ctx.now;
      placementKeys.set(ref, existing.id);
      kept.placements.push(existing.id);
    } else {
      const needId = resolveNeedRef(record, pp.need, needKeys);
      if (!needId) fail(`moment "${pp.title}": its need "${pp.need}" is not in this proposal or the record`);
      const p = makePlacement(record, { ...pp, evidence }, needId, ctx, "inferred");
      placementKeys.set(ref, p.id);
      added.placements.push(p.id);
    }
  }

  for (const c of proposal.coincidences ?? []) {
    const order = (c.placements ?? c.moments ?? c.order ?? []).map((ref) => {
      const id = resolvePlacementRef(record, ref, placementKeys);
      if (!id) fail(`coincidence "${c.gesture}": no moment "${ref}"`);
      return id;
    });
    if (order.length < 2) fail(`coincidence "${c.gesture}": list at least two moments, the one that plays first`);
    const existing = (c.id && record.coincidences.find((x) => x.id === c.id)) || record.coincidences.find((x) => norm(x.gesture) === norm(c.gesture));
    if (existing) {
      if (!existing.confirmed) Object.assign(existing, { order, rule: c.rule ?? existing.rule, why: text(c.why) ?? existing.why });
      if (c.evidence) existing.evidence = cleanEvidence(c.evidence);
    } else {
      const taken = new Set(record.coincidences.map((x) => x.id));
      const co = { id: c.id && !taken.has(c.id) ? c.id : uniqueId("co", c.gesture, taken), gesture: text(c.gesture), order, rule: c.rule ?? "first", why: text(c.why), evidence: cleanEvidence(c.evidence), origin: "inferred", confirmed: false };
      record.coincidences.push(co);
      added.coincidences.push(co.id);
    }
  }

  for (const q of proposal.questions ?? []) {
    const existing = (q.id && record.questions.find((x) => x.id === q.id)) || record.questions.find((x) => norm(x.text) === norm(q.text));
    const affects = (q.affects ?? []).map((ref) => resolvePlacementRef(record, ref, placementKeys) ?? resolveNeedRef(record, ref, needKeys) ?? ref);
    if (existing) {
      if (!existing.answer && q.answer) Object.assign(existing, { answer: text(q.answer), answeredAt: ctx.now, answeredBy: q.answeredBy ?? "person" });
      continue;
    }
    const taken = new Set(record.questions.map((x) => x.id));
    const item = { id: q.id && !taken.has(q.id) ? q.id : uniqueId("q", q.text, taken), text: text(q.text), guess: text(q.guess), affects, answer: text(q.answer), answeredAt: q.answer ? ctx.now : null, answeredBy: q.answer ? (q.answeredBy ?? "person") : null };
    record.questions.push(item);
    added.questions.push(item.id);
  }

  if (Array.isArray(proposal.leaveSilent)) record.leaveSilent = proposal.leaveSilent.map((x) => ({ place: text(x.place), reason: text(x.reason), evidence: cleanEvidence(x.evidence ?? x.location) }));
  if (Array.isArray(proposal.existingFeedback)) record.existingFeedback = proposal.existingFeedback.map((x) => ({ what: text(x.what), evidence: cleanEvidence(x.evidence ?? x.location) }));

  record.audits.push({ at: ctx.now, focus: text(proposal.focus), added: added.placements.length, kept: kept.placements.length });
  logOp(record, ctx, "merge", null, `${added.placements.length} new, ${kept.placements.length} kept`);
  return { added, kept, triggerChanged, keys: { needs: Object.fromEntries(needKeys), placements: Object.fromEntries(placementKeys) } };
}

// ---------- apply: the person's decisions and edits ----------

function requirePlacement(record, ref) {
  const { placement, matches } = findPlacement(record, ref);
  if (placement) return placement;
  fail(matches.length ? `"${ref}" matches ${matches.length} moments: ${matches.map((p) => `${p.id} (${p.title})`).join(", ")}` : `no moment "${ref}"`);
}

function requireNeed(record, ref) {
  const id = resolveNeedRef(record, ref);
  const need = id && needById(record, id);
  if (!need || need.retired) fail(`no need "${ref}"`);
  return need;
}

// A brief changed at one moment. If other moments share the need, this moment
// gets its own need, so the sound team still sees one brief per need.
function changeBriefAt(record, p, changes, op, ctx) {
  const need = needById(record, p.need);
  const sharing = placementsOf(record, need.id).length;
  if (sharing <= 1) {
    Object.assign(need, changes, { changedByPerson: true, updatedAt: ctx.now });
    return need;
  }
  const split = makeNeed(record, {
    name: op.name ?? `${need.name}: ${p.title}`,
    family: need.family,
    means: need.means,
    distinct: op.distinct ?? `Asked for at ${p.title}: ${Object.entries(changes).map(([k, v]) => `${k} "${v ?? "none"}"`).join(", ")}, unlike the rest of ${need.name}.`,
    sound: need.sound,
    haptic: need.haptic,
    ...changes,
    words: op.words,
    splitFrom: need.id,
  }, ctx, "requested");
  p.need = split.id;
  return split;
}

const OPS = {
  decide(record, op, ctx) {
    const p = requirePlacement(record, op.placement);
    const done = [];
    for (const ch of CHANNELS) {
      const raw = op[ch] ?? op.both;
      if (raw === undefined) continue;
      const d = decisionOf(raw);
      // "Approve both" and "Keep silent" mean the channels that have a proposal.
      if (op[ch] === undefined && !briefOf(record, p, ch) && d !== "undecided") continue;
      setDecision(record, p, ch, d, ctx, op);
      done.push(`${ch} ${DECISION_WORDS[d].toLowerCase()}`);
    }
    if (!done.length) fail(`${p.id}: say what to decide (sound, haptic or both)`);
    p.updatedAt = ctx.now;
    return { placement: p.id, did: done.join(", ") };
  },

  // One answer for many moments: every moment of the named needs (or the named
  // moments, or all of them) that still has an unanswered channel. Decisions the
  // person already made one by one are kept; only open channels are filled.
  "decide-many"(record, op, ctx) {
    let list = active(record.placements);
    if (op.needs || op.need) {
      const ids = new Set([].concat(op.needs ?? op.need).map((ref) => requireNeed(record, ref).id));
      list = list.filter((p) => ids.has(p.need));
    } else if (op.placements) {
      const ids = new Set(op.placements.map((ref) => requirePlacement(record, ref).id));
      list = list.filter((p) => ids.has(p.id));
    } else if (op.all !== true) fail("decide-many: say which moments (needs, placements, or all: true)");
    if (op.except) {
      const skip = new Set();
      for (const ref of [].concat(op.except)) {
        const needId = resolveNeedRef(record, ref);
        if (needId) placementsOf(record, needId).forEach((p) => skip.add(p.id));
        else skip.add(requirePlacement(record, ref).id);
      }
      list = list.filter((p) => !skip.has(p.id));
    }
    const open = (p, ch) => { const d = p[ch]?.decision ?? "undecided"; return d === "undecided" || (op.later && d === "deferred"); };
    const touched = [];
    const counts = {};
    for (const p of list) {
      let did = false;
      for (const ch of CHANNELS) {
        const raw = op[ch] ?? op.both;
        if (raw === undefined || !briefOf(record, p, ch) || !open(p, ch)) continue;
        const d = decisionOf(raw);
        setDecision(record, p, ch, d, ctx, op);
        counts[`${ch} ${DECISION_WORDS[d].toLowerCase()}`] = (counts[`${ch} ${DECISION_WORDS[d].toLowerCase()}`] ?? 0) + 1;
        did = true;
      }
      if (did) { p.updatedAt = ctx.now; touched.push(p.id); }
    }
    const did = touched.length ? `${plural(touched.length, "moment")}: ${Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(", ")}` : "nothing left open there";
    return { placements: touched, target: op.all ? "all" : [].concat(op.needs ?? op.need ?? op.placements ?? []).join(","), did };
  },

  adjust(record, op, ctx) {
    const p = requirePlacement(record, op.placement);
    guardCatalogFree(pick(op, ["sound", "haptic", "soundWhy", "hapticWhy", "when", "fires", "conditions", "title", "words", "name", "distinct"]), `adjust ${p.id}`);
    const did = [];
    const briefChanges = {};
    for (const ch of CHANNELS) if (op[ch] !== undefined) briefChanges[ch] = text(op[ch]);
    if (op.need) {
      const target = requireNeed(record, op.need);
      p.need = target.id;
      did.push(`now uses ${target.name}`);
    }
    if (Object.keys(briefChanges).length) {
      const need = changeBriefAt(record, p, briefChanges, op, ctx);
      // Adjusting a channel reopens it, whatever it was.
      for (const ch of Object.keys(briefChanges)) {
        if (p[ch].decision !== "undecided") p[ch] = { ...p[ch], decision: "undecided", pinned: null, reopened: { at: ctx.now, because: `you changed the ${ch}`, was: p[ch].decision } };
      }
      did.push(`${Object.keys(briefChanges).join(" and ")} changed (${need.name})`);
    }
    for (const ch of CHANNELS) if (op[`${ch}Why`] !== undefined) p[ch].why = text(op[`${ch}Why`]);
    for (const f of ["when", "fires", "conditions", "title"]) {
      if (op[f] === undefined) continue;
      p[f] = text(op[f]);
      did.push(f === "title" ? "renamed" : `${f} changed`);
    }
    if (op.words) p.words = text(op.words);
    if (!did.length) fail(`${p.id}: nothing to adjust`);
    p.updatedAt = ctx.now;
    return { placement: p.id, did: did.join(", ") };
  },

  "add-need"(record, op, ctx) {
    const need = makeNeed(record, op, ctx, "requested");
    return { need: need.id, did: `added ${need.name}` };
  },

  "edit-need"(record, op, ctx) {
    const need = requireNeed(record, op.need);
    const fields = pick(op, ["name", "family", "means", "distinct", "sound", "haptic"]);
    guardCatalogFree({ ...fields, words: op.words }, `edit ${need.id}`);
    if (!Object.keys(fields).length) fail(`${need.id}: nothing to change`);
    if (fields.name !== undefined && !text(fields.name)) fail(`${need.id}: a need needs a name`);
    for (const [k, v] of Object.entries(fields)) need[k] = text(v);
    if (fields.sound !== undefined || fields.haptic !== undefined) need.changedByPerson = true;
    if (op.words) need.words = text(op.words);
    need.updatedAt = ctx.now;
    return { need: need.id, did: `changed ${Object.keys(fields).join(", ")}` };
  },

  "rename-need"(record, op, ctx) {
    return OPS["edit-need"](record, { need: op.need, name: op.name, words: op.words }, ctx);
  },

  "add-placement"(record, op, ctx) {
    let needId;
    if (op.newNeed) needId = makeNeed(record, { words: op.words, ...op.newNeed }, ctx, "requested").id;
    else needId = requireNeed(record, op.need).id;
    const p = makePlacement(record, op, needId, ctx, "requested");
    // A person who names a missed moment often decides in the same breath.
    for (const ch of CHANNELS) if (op[`${ch}Decision`]) setDecision(record, p, ch, decisionOf(op[`${ch}Decision`]), ctx, op);
    return { placement: p.id, need: needId, did: `added ${p.title}` };
  },

  move(record, op, ctx) {
    const p = requirePlacement(record, op.placement);
    const need = requireNeed(record, op.need);
    p.need = need.id;
    p.updatedAt = ctx.now;
    return { placement: p.id, did: `now uses ${need.name}` };
  },

  "split-need"(record, op, ctx) {
    const from = requireNeed(record, op.need);
    const moving = (op.placements ?? []).map((ref) => requirePlacement(record, ref));
    if (!moving.length) fail("say which moments get the new need");
    if (moving.some((p) => p.need !== from.id)) fail(`every moment to split must use ${from.name}`);
    if (!text(op.distinct)) fail("say in one sentence why these moments need a different cue (distinct)");
    const need = makeNeed(record, { family: from.family, means: from.means, sound: from.sound, haptic: from.haptic, ...op, splitFrom: from.id }, ctx, "requested");
    for (const p of moving) { p.need = need.id; p.updatedAt = ctx.now; }
    return { need: need.id, did: `split ${moving.length} moment(s) from ${from.name} into ${need.name}` };
  },

  "merge-needs"(record, op, ctx) {
    const into = requireNeed(record, op.into);
    const from = (op.from ?? []).map((ref) => requireNeed(record, ref)).filter((n) => n.id !== into.id);
    if (!from.length) fail("say which needs to merge into it");
    for (const n of from) {
      for (const p of placementsOf(record, n.id)) { p.need = into.id; p.updatedAt = ctx.now; }
      Object.assign(n, { retired: { at: ctx.now, reason: `merged into ${into.name}` }, mergedInto: into.id });
    }
    if (op.words) into.words = text(op.words);
    return { need: into.id, did: `merged ${from.map((n) => n.name).join(", ")} into ${into.name}` };
  },

  "set-priority"(record, op, ctx) {
    const co = record.coincidences.find((c) => c.id === op.coincidence || norm(c.gesture) === norm(op.coincidence));
    if (!co) fail(`no coincidence "${op.coincidence}"`);
    if (op.order) co.order = op.order.map((ref) => requirePlacement(record, ref).id);
    if (op.rule) co.rule = op.rule;
    if (op.why) co.why = text(op.why);
    co.confirmed = op.confirmed ?? true;
    co.confirmedAt = ctx.now;
    if (op.words) co.words = text(op.words);
    return { coincidence: co.id, did: `${placementById(record, co.order[0]).title} plays first` };
  },

  answer(record, op, ctx) {
    const q = record.questions.find((x) => x.id === op.question || norm(x.text) === norm(op.question));
    if (!q) fail(`no question "${op.question}"`);
    Object.assign(q, { answer: text(op.answer), answeredAt: ctx.now, answeredBy: ctx.by });
    return { question: q.id, did: "answered" };
  },

  retire(record, op, ctx) {
    const target = op.placement ? requirePlacement(record, op.placement) : requireNeed(record, op.need);
    target.retired = { at: ctx.now, reason: text(op.reason) ?? "removed" };
    if (op.need) for (const p of placementsOf(record, target.id)) p.retired = { at: ctx.now, reason: `its need ${target.name} was removed` };
    return { target: target.id, did: "removed" };
  },
};

export function applyOps(record, ops, ctx) {
  ctx = { by: "person", ...ctx };
  const results = [];
  for (const op of ops) {
    const fn = OPS[op?.op];
    if (!fn) fail(`unknown op "${op?.op}": use ${Object.keys(OPS).join(", ")}`);
    const res = fn(record, op, ctx);
    logOp(record, ctx, op.op, res.placement ?? res.need ?? res.coincidence ?? res.question ?? res.target, res.did);
    results.push({ op: op.op, ...res });
  }
  return results;
}

// ---------- progress, cards, summary ----------

export function placementState(record, p) {
  const proposed = CHANNELS.filter((ch) => briefOf(record, p, ch));
  const ds = proposed.map((ch) => p[ch]?.decision ?? "undecided");
  if (ds.some((d) => d === "undecided")) return "to review";
  if (ds.some((d) => d === "deferred")) return "later";
  return "decided";
}

export function progress(record, opts = {}) {
  const list = active(record.placements);
  const counts = { total: list.length, decided: 0, later: 0, toReview: 0 };
  const channels = Object.fromEntries(CHANNELS.map((ch) => [ch, { approved: 0, silent: 0, deferred: 0, undecided: 0, none: 0 }]));
  for (const p of list) {
    const s = placementState(record, p);
    counts[s === "to review" ? "toReview" : s]++;
    for (const ch of CHANNELS) channels[ch][briefOf(record, p, ch) ? (p[ch]?.decision ?? "undecided") : "none"]++;
  }
  const next = list.find((p) => placementState(record, p) === "to review") ?? (opts.later ? list.find((p) => placementState(record, p) === "later") : null) ?? null;
  const line = counts.total
    ? `${counts.decided} of ${plural(counts.total, "moment")} decided · ${counts.later} for later · ${counts.toReview} to review`
    : "No moments yet";
  return { ...counts, channels, next: next ? { id: next.id, title: next.title } : null, line };
}

function channelStatus(record, p) {
  return CHANNELS.map((ch) => {
    if (!briefOf(record, p, ch)) return p[ch]?.decision === "silent" ? `${cap(ch)}: kept silent` : null;
    return `${cap(ch)}: ${DECISION_WORDS[p[ch]?.decision ?? "undecided"].toLowerCase()}`;
  }).filter(Boolean).join(" · ");
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const titleOf = (record, id) => placementById(record, id)?.title ?? id;
const ref = (ev) => (ev ? `${ev.file}${ev.line ? `:${ev.line}` : ""}` : null);

export function cardData(record, p) {
  const need = needById(record, p.need);
  const proposed = CHANNELS.filter((ch) => briefOf(record, p, ch));
  const approveLabel = proposed.length === 2 ? "Approve both" : proposed.length === 1 ? `Approve ${proposed[0]}` : null;
  const options = [approveLabel, "Adjust", "Keep silent", "Review later"].filter(Boolean);
  // Every question offers a recommendation, listed first: what the audit proposed,
  // or silence when it proposed nothing. The person still chooses.
  const recommended = approveLabel ?? "Keep silent";
  const co = record.coincidences.find((c) => c.order.includes(p.id));
  const openQ = record.questions.find((q) => !q.answer && q.affects?.includes(p.id));
  return {
    id: p.id,
    title: p.title,
    when: [sentence(p.when), sentence(p.conditions)].filter(Boolean).join(" "),
    need: need ? { id: need.id, name: need.name, places: placementsOf(record, need.id).length } : null,
    sound: { brief: briefOf(record, p, "sound"), why: p.sound?.why ?? null, decision: p.sound?.decision ?? "undecided", reopened: p.sound?.reopened ?? null },
    haptic: { brief: briefOf(record, p, "haptic"), why: p.haptic?.why ?? null, decision: p.haptic?.decision ?? "undecided", reopened: p.haptic?.reopened ?? null },
    state: placementState(record, p),
    coincidence: co ? { id: co.id, gesture: co.gesture, order: co.order.map((id) => ({ id, title: titleOf(record, id) })), plays: co.order[0], confirmed: co.confirmed } : null,
    question: openQ ? { id: openQ.id, text: openQ.text, guess: openQ.guess } : null,
    code: ref((p.evidence ?? []).find((e) => e.role === "fires") ?? p.evidence?.[0]),
    stale: (p.evidence ?? []).some((e) => e.stale),
    origin: p.origin,
    options,
    recommended,
  };
}

export function renderCard(record, p) {
  const d = cardData(record, p);
  const line = (ch) => {
    const c = d[ch];
    return c.brief ? `**${cap(ch)}** — ${[sentence(c.brief), sentence(c.why)].filter(Boolean).join(" ")}` : `**${cap(ch)}** — None proposed.${c.why ? ` ${sentence(c.why)}` : ""}`;
  };
  const out = [`**${d.title}**`, d.when, line("sound"), line("haptic")];
  if (d.coincidence) {
    const others = d.coincidence.order.filter((o) => o.id !== d.id).map((o) => o.title);
    out.push(`**If it coincides** — ${sentence(d.coincidence.gesture).replace(/\.$/, "")} can also trigger ${others.join(" and ")}. Only one cue plays, the first of: ${d.coincidence.order.map((o) => o.title).join(" > ")}.`);
  }
  if (d.question) out.push(`**Question** — ${d.question.text}${d.question.guess ? ` My guess: ${d.question.guess}` : ""}`);
  const notes = [];
  const status = channelStatus(record, p);
  if (d.state !== "to review" || CHANNELS.some((ch) => d[ch].decision !== "undecided")) notes.push(status);
  for (const ch of CHANNELS) if (d[ch].reopened) notes.push(`${cap(ch)} reopened: ${d[ch].reopened.because}`);
  if (d.stale) notes.push("the code this was based on has moved or gone: check the trigger");
  const meta = [d.need ? `${d.need.name}${d.need.places > 1 ? `, shared by ${plural(d.need.places, "moment")}` : ""}` : null, d.code ? `\`${d.code}\`` : null, d.origin === "requested" ? "you added this" : null].filter(Boolean).join(" · ");
  if (meta) notes.push(meta);
  if (notes.length) out.push(`_${notes.join(" · ")}_`);
  out.push(d.options.map((o) => (o === d.recommended ? `**${o}** (recommended)` : `**${o}**`)).join(" · "));
  return out.join("\n");
}

// ---------- the batch review ----------

// The review asks at most 1 + MAX_GROUPS approval questions: "approve all the
// recommendations?" and, only if the person wants to go through them, one
// question per need. Past MAX_GROUPS needs, the least involved ones share a last
// question.
export const MAX_GROUPS = 8;

function groupOptions(proposed) {
  if (proposed.length === 2) return ["Approve both", "Sound only", "Keep silent", "Adjust"];
  if (proposed.length === 1) return [`Approve ${proposed[0]}`, "Keep silent", "Review later", "Adjust"];
  return ["Keep silent", "Adjust"];
}

export function planData(record, opts = {}) {
  const open = (p) => placementState(record, p) === "to review" || (opts.later && placementState(record, p) === "later");
  const moments = active(record.placements).filter(open);
  const byNeed = new Map();
  for (const p of moments) {
    if (!byNeed.has(p.need)) byNeed.set(p.need, []);
    byNeed.get(p.need).push(p);
  }
  const ids = new Set(moments.map((p) => p.id));
  const flagged = (ps) => ps.some((p) => record.questions.some((q) => !q.answer && q.affects?.includes(p.id)) || record.coincidences.some((c) => !c.confirmed && c.order.includes(p.id)));
  const groups = [...byNeed.entries()].map(([needId, ps], i) => {
    const need = needById(record, needId);
    const proposed = CHANNELS.filter((ch) => need?.[ch]);
    const question = record.questions.find((q) => !q.answer && q.affects?.some((id) => ps.some((p) => p.id === id)));
    const coincidences = record.coincidences.filter((c) => c.order.some((id) => ids.has(id) && ps.some((p) => p.id === id)))
      .map((c) => ({ id: c.id, gesture: c.gesture, order: c.order.map((id) => titleOf(record, id)), confirmed: !!c.confirmed }));
    const options = groupOptions(proposed);
    return {
      key: needId,
      needs: [needId],
      name: need?.name ?? needId,
      means: need?.means ?? null,
      sound: need?.sound ?? null,
      haptic: need?.haptic ?? null,
      proposed,
      moments: ps.map((p) => ({ id: p.id, title: p.title, when: p.when })),
      question: question ? { id: question.id, text: question.text, guess: question.guess } : null,
      coincidences,
      options,
      recommended: options[0],
      flagged: flagged(ps),
      order: i,
    };
  });
  // Needs with an open question or an unconfirmed coincidence come first, then the most used.
  groups.sort((a, b) => (b.flagged - a.flagged) || (b.moments.length - a.moments.length) || (a.order - b.order));
  let shown = groups;
  if (groups.length > MAX_GROUPS) {
    shown = groups.slice(0, MAX_GROUPS - 1);
    const rest = groups.slice(MAX_GROUPS - 1);
    shown.push({
      key: "rest",
      needs: rest.flatMap((g) => g.needs),
      name: `The other ${plural(rest.length, "cue")}`,
      means: null,
      sound: null,
      haptic: null,
      proposed: [...new Set(rest.flatMap((g) => g.proposed))],
      moments: rest.flatMap((g) => g.moments),
      parts: rest.map((g) => ({ need: g.key, name: g.name, places: g.moments.length })),
      question: null,
      coincidences: rest.flatMap((g) => g.coincidences),
      options: ["Approve all", "Keep silent", "Review later", "Go through them"],
      recommended: "Approve all",
      flagged: false,
    });
  }
  for (const g of shown) delete g.order;
  const channels = Object.fromEntries(CHANNELS.map((ch) => [ch, moments.filter((p) => briefOf(record, p, ch)).length]));
  return {
    done: moments.length === 0,
    moments: moments.length,
    needs: byNeed.size,
    channels,
    first: { text: `Approve all ${plural(moments.length, "recommendation")}?`, options: ["Approve all", "Go through them", "Review later"], recommended: "Approve all" },
    groups: shown,
    maxQuestions: 1 + shown.length,
    progress: progress(record, opts),
  };
}

export function renderPlan(record, opts = {}) {
  const d = planData(record, opts);
  if (d.done) return `Every moment has a decision. ${d.progress.line}.`;
  const out = [
    `**${plural(d.moments, "moment")} to review, ${plural(d.needs, "cue")} to make** (${d.channels.sound} with a sound, ${d.channels.haptic} with a haptic)`,
    "",
    "| Cue | What it tells the person | Sound | Haptic | Moments |",
    "|---|---|---|---|---|",
  ];
  for (const g of d.groups) {
    if (g.key === "rest") {
      out.push(`| ${g.name} | ${g.parts.map((x) => `${cell(x.name)} (${x.places})`).join(", ")} | as proposed | as proposed | ${g.moments.length} |`);
      continue;
    }
    out.push(`| **${cell(g.name)}** | ${cell(g.means) || "—"} | ${cell(g.sound) || "—"} | ${cell(g.haptic) || "—"} | ${g.moments.map((m) => cell(m.title)).join(", ")} |`);
  }
  const notes = [];
  for (const g of d.groups) for (const c of g.coincidences) notes.push(`${sentence(c.gesture).replace(/\.$/, "")}: only one cue plays, the first of ${c.order.join(" > ")}.`);
  for (const g of d.groups) if (g.question) notes.push(`Open question: ${g.question.text}${g.question.guess ? ` My guess, used if you approve: ${g.question.guess}` : ""}`);
  if (notes.length) out.push("", ...[...new Set(notes)].map((n) => `- ${n}`));
  out.push("", `**Approve all** (recommended) · **Go through them** (at most ${plural(d.groups.length, "question")}) · **Review later**`);
  return out.join("\n");
}

function originText(n) {
  if (n.origin === "requested") return n.words ? `You asked: “${n.words}”` : n.splitFrom ? "You split it out" : "You asked for it";
  return n.changedByPerson ? "Vibra suggested, you changed it" : "Vibra suggested";
}

function needStats(record, need) {
  const ps = placementsOf(record, need.id);
  const s = Object.fromEntries(CHANNELS.map((ch) => [ch, { approved: 0, silent: 0, deferred: 0, undecided: 0 }]));
  for (const p of ps) for (const ch of CHANNELS) if (briefOf(record, p, ch)) s[ch][p[ch]?.decision ?? "undecided"]++;
  return { places: ps.length, ...s, approvedAnywhere: CHANNELS.some((ch) => s[ch].approved > 0), allSilent: ps.length > 0 && CHANNELS.every((ch) => !need[ch] || s[ch].silent === ps.length) };
}

function briefCell(need, st, ch, approvedOnly) {
  if (!need[ch]) return "—";
  const c = st[ch];
  if (approvedOnly) return c.approved ? `${cell(need[ch])} (approved in ${c.approved} of ${st.places})` : "Not approved yet";
  return cell(need[ch]);
}

function decisionCell(record, p, ch) {
  if (!briefOf(record, p, ch)) return p[ch]?.decision === "silent" ? "Kept silent" : "—";
  const c = p[ch];
  const word = DECISION_WORDS[c?.decision ?? "undecided"];
  return c?.reopened && c.decision === "undecided" ? `${word} (reopened: ${c.reopened.because})` : c?.words ? `${word}: “${cell(c.words)}”` : word;
}

export function renderSummary(record) {
  const prog = progress(record);
  const needs = active(record.needs).filter((n) => placementsOf(record, n.id).length > 0);
  const stats = new Map(needs.map((n) => [n.id, needStats(record, n)]));
  const approved = needs.filter((n) => stats.get(n.id).approvedAnywhere);
  const silent = needs.filter((n) => !stats.get(n.id).approvedAnywhere && stats.get(n.id).allSilent);
  const suggested = needs.filter((n) => !approved.includes(n) && !silent.includes(n));
  const orphans = active(record.needs).filter((n) => placementsOf(record, n.id).length === 0);
  const name = record.app.name ?? "this app";
  const o = [];

  o.push(`# Sound and haptic needs: ${name}`, "");
  o.push(`Record: \`.vibra/sound-needs.json\` (version ${record.version}) · Updated ${String(record.updatedAt ?? "").slice(0, 10)}`);
  if (record.app.stack || record.app.platforms?.length) o.push(`Stack: ${record.app.stack ?? "unknown"} · Platforms: ${(record.app.platforms ?? []).join(", ") || "unknown"}`);
  o.push(`Review: ${prog.line}`);
  o.push("");
  o.push("This is a list of what the app needs, in plain words. It names no catalog sounds and links to no files. Approving a need says \"I want this feedback at this moment\". It installs nothing.");
  if (record.app.purpose) o.push("", `**What the app is for:** ${sentence(record.app.purpose)}`);
  if (record.feel.words?.length) o.push(`**How it should feel:** ${record.feel.words.join(", ")}${record.feel.source ? ` (from ${record.feel.source})` : ""}`);
  o.push("");

  o.push("## What should the sound team make?", "");
  if (approved.length) {
    o.push(`### Approved: ${plural(approved.length, "need")} to make`, "");
    o.push("| Need | What it tells the person | Sound | Haptic | Used in | From |", "|---|---|---|---|---|---|");
    for (const n of approved) {
      const st = stats.get(n.id);
      o.push(`| **${cell(n.name)}** | ${cell(n.means)}${n.distinct ? ` _${cell(n.distinct)}_` : ""} | ${briefCell(n, st, "sound", true)} | ${briefCell(n, st, "haptic", true)} | ${plural(st.places, "place")} | ${cell(originText(n))} |`);
    }
    o.push("");
  } else {
    o.push("Nothing approved yet.", "");
  }
  if (suggested.length) {
    o.push(`### Suggestions not approved yet: ${suggested.length}`, "", "These are still suggestions. Nobody has asked for them.", "");
    o.push("| Need | What it tells the person | Sound | Haptic | Used in | From |", "|---|---|---|---|---|---|");
    for (const n of suggested) {
      const st = stats.get(n.id);
      o.push(`| **${cell(n.name)}** | ${cell(n.means)}${n.distinct ? ` _${cell(n.distinct)}_` : ""} | ${briefCell(n, st, "sound")} | ${briefCell(n, st, "haptic")} | ${plural(st.places, "place")} | ${cell(originText(n))} |`);
    }
    o.push("");
  }
  if (silent.length) {
    o.push("### Declined: kept silent everywhere", "");
    for (const n of silent) o.push(`- **${n.name}**: ${sentence(n.means)} ${originText(n)}.`);
    o.push("");
  }
  if (orphans.length) {
    o.push("### Needs with no moment yet", "");
    for (const n of orphans) o.push(`- **${n.name}**: ${sentence(n.means)} ${originText(n)}.`);
    o.push("");
  }

  o.push("## Where would each sound or haptic be used?", "");
  for (const n of needs) {
    o.push(`### ${n.name}`, "");
    o.push("| Moment | When it fires | Sound | Haptic | Code |", "|---|---|---|---|---|");
    for (const p of placementsOf(record, n.id)) {
      const code = (p.evidence ?? []).find((e) => e.role === "fires") ?? p.evidence?.[0];
      const title = `**${cell(p.title)}**${p.origin === "requested" ? ` · you added this${p.words ? `: “${cell(p.words)}”` : ""}` : ""}`;
      o.push(`| ${title} | ${cell([sentence(p.when), sentence(p.conditions)].filter(Boolean).join(" "))} | ${decisionCell(record, p, "sound")} | ${decisionCell(record, p, "haptic")} | ${code ? `\`${cell(ref(code))}\`${code.stale ? " (moved or gone)" : ""}` : "—"} |`);
    }
    o.push("");
  }

  if (record.coincidences.length) {
    o.push("## When one action causes several outcomes", "", "Only one cue plays per gesture. The first in each order wins and the rest hold back.", "");
    for (const c of record.coincidences) {
      o.push(`- **${cell(c.gesture)}**: ${c.order.map((id) => titleOf(record, id)).join(" > ")}. ${c.why ? sentence(c.why) : ""}${c.confirmed ? " You confirmed this." : " Vibra's suggestion: confirm or change it in review."}${c.evidence?.[0] ? ` (\`${ref(c.evidence[0])}\`)` : ""}`.replace(/\s+$/, ""));
    }
    o.push("");
  }

  const open = record.questions.filter((q) => !q.answer);
  const answered = record.questions.filter((q) => q.answer);
  if (record.questions.length) {
    o.push("## Questions", "");
    for (const q of open) o.push(`- **Open:** ${q.text}${q.guess ? ` My guess, used for now: ${q.guess}` : ""}`);
    for (const q of answered) o.push(`- ${q.text} **${q.answer}**`);
    o.push("");
  }

  if (record.leaveSilent.length) {
    o.push("## Left silent on purpose", "", "Places the audit looked at and found need no cue.", "", "| Place | Why | Code |", "|---|---|---|");
    for (const s of record.leaveSilent) o.push(`| ${cell(s.place)} | ${cell(s.reason)} | ${s.evidence?.[0] ? `\`${cell(ref(s.evidence[0]))}\`` : "—"} |`);
    o.push("");
  }
  if (record.existingFeedback.length) {
    o.push("## Sound and haptics already in the app", "");
    for (const f of record.existingFeedback) o.push(`- ${f.what}${f.evidence?.[0] ? ` (\`${ref(f.evidence[0])}\`)` : ""}`);
    o.push("");
  }

  o.push("## Next", "");
  o.push(prog.toReview || prog.later
    ? `Review the rest with \`/vibra:review\`, or say "review my sound needs". Next up: **${(prog.next ?? progress(record, { later: true }).next)?.title}**.`
    : "Every moment has a decision. The approved needs above are what the sound team should make.");
  return `${o.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
}

// ---------- check ----------

export function checkRecord(record) {
  const errors = [];
  const warnings = [];
  const ids = new Set();
  for (const x of [...record.needs, ...record.placements, ...record.coincidences, ...record.questions]) {
    if (ids.has(x.id)) errors.push(`duplicate id ${x.id}`);
    ids.add(x.id);
  }
  for (const n of record.needs) {
    try { guardCatalogFree(n, n.id, NEED_TEXT_FIELDS); } catch (e) { errors.push(e.message); }
    if (!["inferred", "requested"].includes(n.origin)) errors.push(`${n.id}: origin must be inferred or requested`);
  }
  for (const p of record.placements) {
    if (!needById(record, p.need)) errors.push(`${p.id}: need ${p.need} does not exist`);
    else if (!p.retired && needById(record, p.need).retired) errors.push(`${p.id}: uses ${p.need}, which was removed`);
    for (const ch of CHANNELS) if (!DECISIONS.includes(p[ch]?.decision)) errors.push(`${p.id}: ${ch} decision "${p[ch]?.decision}" is not one of ${DECISIONS.join(", ")}`);
    if (!["inferred", "requested"].includes(p.origin)) errors.push(`${p.id}: origin must be inferred or requested`);
    if (!p.retired && !(p.evidence ?? []).length && p.origin === "inferred") warnings.push(`${p.id}: no code reference`);
    if ((p.evidence ?? []).some((e) => e.stale)) warnings.push(`${p.id}: its code reference moved or is gone`);
  }
  for (const c of record.coincidences) for (const id of c.order) if (!placementById(record, id)) errors.push(`${c.id}: no moment ${id}`);
  const fams = new Map();
  for (const n of active(record.needs)) if (n.family) fams.set(norm(n.family), [...(fams.get(norm(n.family)) ?? []), n]);
  for (const [fam, list] of fams) if (list.length > 1) for (const n of list) if (!n.distinct) warnings.push(`${n.id}: shares the "${fam}" family with ${list.filter((x) => x !== n).map((x) => x.id).join(", ")}; say in one sentence why it is a different cue (distinct)`);
  return { errors, warnings };
}

// ---------- CLI ----------

function readInput(arg) {
  if (!arg) fail("give an input file, or - to read JSON from stdin");
  const raw = arg === "-" ? readFileSync(0, "utf8") : readFileSync(arg, "utf8");
  try { return JSON.parse(raw); } catch (e) { fail(`input is not valid JSON (${e.message})`); }
}

function parseArgs(argv) {
  const opts = { positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--file" || a === "--root" || a === "--now") opts[a.slice(2)] = argv[++i];
    else if (a === "--json" || a === "--stdout" || a === "--later") opts[a.slice(2)] = true;
    else opts.positional.push(a);
  }
  return opts;
}

export function run(argv, { cwd = process.cwd() } = {}) {
  const opts = parseArgs(argv);
  const [cmd, arg] = opts.positional;
  const root = resolve(cwd, opts.root ?? ".");
  const file = resolve(root, opts.file ?? DEFAULT_FILE);
  const now = opts.now ?? new Date().toISOString();
  const ctx = { now };
  const out = (data, summary) => ({ ok: true, data, summary, text: null });

  if (!cmd || cmd === "help" || cmd === "--help") {
    return { ok: true, text: readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 26).map((l) => l.replace(/^\/\/ ?/, "")).join("\n") };
  }

  const record = loadRecord(file, now);
  const persist = (extra = []) => {
    const reopened = [...extra, ...normalize(record, ctx)];
    record.updatedAt = now;
    saveRecord(file, record);
    writeFileSync(join(dirname(file), "sound-needs.md"), renderSummary(record));
    return reopened;
  };

  switch (cmd) {
    case "merge": {
      const res = merge(record, readInput(arg === "-" ? "-" : arg && resolve(cwd, arg)), ctx);
      const loc = relocate(record, root);
      const reopened = persist();
      const { warnings } = checkRecord(record);
      const prog = progress(record);
      return out({ ...res, moved: loc.moved, missing: loc.missing, reopened, progress: prog, warnings, file: relative(root, file) },
        `${plural(res.added.placements.length, "new moment")}, ${res.kept.placements.length} kept with their decisions; ${plural(active(record.needs).length, "need")}. ${prog.line}.`);
    }
    case "apply": {
      const input = readInput(arg === "-" ? "-" : arg && resolve(cwd, arg));
      const ops = Array.isArray(input) ? input : input.ops ?? [input];
      const results = applyOps(record, ops, ctx);
      const reopened = persist();
      const prog = progress(record);
      const touched = [...new Set(results.flatMap((r) => r.placements ?? (r.placement ? [r.placement] : [])))].map((id) => placementById(record, id));
      const briefs = [...new Set([...touched.map((p) => p.need), ...results.map((r) => r.need).filter(Boolean)])].map((id) => {
        const n = needById(record, id);
        const st = needStats(record, n);
        return { need: n.id, name: n.name, sound: n.sound, haptic: n.haptic, places: st.places, soundApproved: st.sound.approved, hapticApproved: st.haptic.approved, origin: originText(n) };
      });
      const cards = touched.map((p) => ({ id: p.id, title: p.title, status: channelStatus(record, p), state: placementState(record, p) }));
      return out({ results, reopened, cards, briefs, progress: prog }, `${results.map((r) => r.did).join("; ")}. ${prog.line}.`);
    }
    case "relocate": {
      const loc = relocate(record, root);
      persist();
      return out(loc, `${plural(loc.moved.length, "reference")} moved, ${loc.missing.length} not found`);
    }
    case "plan": {
      normalize(record, ctx);
      const data = { ...planData(record, { later: opts.later }), markdown: renderPlan(record, { later: opts.later }) };
      return opts.json ? out(data, data.done ? "Every moment has a decision" : `${plural(data.moments, "moment")} in ${plural(data.groups.length, "group")}`) : { ok: true, text: `${data.markdown}\n` };
    }
    case "card": {
      normalize(record, ctx);
      let p;
      if (!arg || arg === "next") {
        const next = progress(record, { later: opts.later }).next;
        if (!next) return { ok: true, data: { done: true, progress: progress(record) }, summary: `Every moment has a decision. ${progress(record).line}.`, text: opts.json ? null : `Every moment has a decision. ${progress(record).line}.` };
        p = placementById(record, next.id);
      } else {
        const found = findPlacement(record, arg);
        if (!found.placement) {
          return found.matches.length
            ? { ok: false, error: `"${arg}" matches ${found.matches.length} moments`, data: { matches: found.matches.map((m) => ({ id: m.id, title: m.title })) } }
            : { ok: false, error: `no moment "${arg}". Run status to list them, or add it as a missed moment` };
        }
        p = found.placement;
      }
      const data = { ...cardData(record, p), markdown: renderCard(record, p), progress: progress(record) };
      return opts.json ? out(data, p.title) : { ok: true, text: `${data.markdown}\n` };
    }
    case "status": {
      normalize(record, ctx);
      const prog = progress(record, { later: opts.later });
      const moments = active(record.placements).map((p) => ({ id: p.id, title: p.title, need: needById(record, p.need)?.name, state: placementState(record, p), status: channelStatus(record, p), origin: p.origin }));
      return out({ exists: existsSync(file), progress: prog, moments, needs: active(record.needs).map((n) => ({ id: n.id, name: n.name, places: placementsOf(record, n.id).length, origin: n.origin })) }, existsSync(file) ? prog.line : `No needs record yet at ${relative(root, file)}: run the audit first`);
    }
    case "summary": {
      normalize(record, ctx);
      const md = renderSummary(record);
      if (opts.stdout) return { ok: true, text: md };
      mkdirSync(dirname(file), { recursive: true });
      const path = join(dirname(file), "sound-needs.md");
      writeFileSync(path, md);
      return out({ path: relative(root, path), progress: progress(record) }, `Wrote ${relative(root, path)}`);
    }
    case "check": {
      const res = checkRecord(record);
      return res.errors.length ? { ok: false, error: res.errors.join("; "), data: res } : out(res, `Record OK${res.warnings.length ? `, ${plural(res.warnings.length, "warning")}` : ""}`);
    }
    default:
      fail(`unknown command "${cmd}": use merge, apply, plan, card, status, summary, relocate or check`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let res;
  try { res = run(process.argv.slice(2)); }
  catch (e) { res = { ok: false, error: e instanceof NeedsError ? e.message : `${e.message}` }; if (!(e instanceof NeedsError)) process.exitCode = 2; }
  if (res.text !== null && res.text !== undefined && res.ok) process.stdout.write(res.text.endsWith("\n") ? res.text : `${res.text}\n`);
  else { const { text: _t, ...json } = res; process.stdout.write(`${JSON.stringify(json, null, 2)}\n`); }
  if (!res.ok && !process.exitCode) process.exitCode = 1;
}

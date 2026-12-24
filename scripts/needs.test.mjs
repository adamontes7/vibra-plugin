// Tests for the discovery needs record (skills/vibra-sound-audit/scripts/needs.mjs),
// one per acceptance check of the needs-discovery audit, plus the reopen rules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { run } from "../skills/vibra-sound-audit/scripts/needs.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..");
const TOOL = join(repo, "skills/vibra-sound-audit/scripts/needs.mjs");
const STEADY = join(repo, "evals/fixtures/swiftui-app");
const steadyProposal = JSON.parse(readFileSync(join(here, "fixtures/steady-proposal.json"), "utf8"));

// No Event ids, no links, no sound system, no download talk, no files.
const CATALOG_TRACES = [/\bevt-[a-z0-9-]+/i, /https?:\/\//i, /auditionUrl/i, /\bListen\b/, /sound system/i, /Vibra Plus/i, /download (link|the|these|each)/i, /\.(wav|mp3|ahap|caf)\b/i];

function tempDir(prefix) {
  return mkdtempSync(join(tmpdir(), `vibra-needs-${prefix}-`));
}

function writeApp(root, files) {
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), body);
  }
}

// A small web app with two kinds of success: a quiet one in three places, and a
// noticeable one when a long export is ready.
const DRAFTBOARD = {
  "src/editor.tsx": [
    "export function Editor({ doc }) {",
    "  async function onSave() {",
    "    await saveDraft(doc);",
    "    toast(\"Draft saved\");",
    "  }",
    "  return <button onClick={onSave}>Save</button>;",
    "}",
    "",
  ].join("\n"),
  "src/notes.tsx": [
    "export function NoteCard({ note }) {",
    "  const save = useMutation({ mutationFn: saveNote, onSuccess: () => setSavedAt(Date.now()) });",
    "  return <form onSubmit={() => save.mutate(note)} />;",
    "}",
    "",
  ].join("\n"),
  "src/settings.tsx": [
    "export function Settings() {",
    "  async function submit(values) {",
    "    await api.put(\"/settings\", values);",
    "    toast(\"Settings saved\");",
    "  }",
    "}",
    "",
  ].join("\n"),
  "src/export.ts": [
    "export async function startExport() {",
    "  await api.post(\"/exports\"); // 202: queued, not done",
    "  setStatus(\"queued\");",
    "}",
    "export function onExportUpdate(job) {",
    "  if (job.status === \"done\") {",
    "    notify(\"Export ready\", { action: \"Download\" });",
    "  }",
    "}",
    "",
  ].join("\n"),
};

const draftboardProposal = () => ({
  app: { name: "Draftboard", purpose: "A writing tool for drafting and exporting long documents.", stack: "nextjs", platforms: ["web"] },
  feel: { words: ["quiet", "reassuring"], source: ".vibra/business.md" },
  needs: [
    { key: "quiet", name: "Quiet confirmation", family: "success", means: "What you just did was kept.", distinct: "Nothing was waited for, so it stays barely there.", sound: "A short, quiet acknowledgment.", haptic: "One light tap on phones." },
    { key: "ready", name: "Export ready", family: "success", means: "The long job you started has finished.", distinct: "The person may have looked away while waiting, so it has to be noticed.", sound: "A short, noticeable success sound.", haptic: "One light confirmation on mobile." },
  ],
  placements: [
    { key: "draft", title: "Draft saved", need: "quiet", when: "When the draft is saved.", who: "The writer", becameTrue: "The draft is stored", fires: "after saveDraft resolves", existing: "A Draft saved toast", evidence: [{ file: "src/editor.tsx", line: 4, anchor: "toast(\"Draft saved\")", role: "fires" }] },
    { key: "note", title: "Note saved", need: "quiet", when: "When a note is saved.", who: "The writer", becameTrue: "The note is stored", fires: "the mutation's onSuccess", existing: "The saved time updates", evidence: [{ file: "src/notes.tsx", line: 2, anchor: "onSuccess: () => setSavedAt", role: "fires" }] },
    { key: "settings", title: "Settings saved", need: "quiet", when: "When settings are saved.", who: "The account owner", becameTrue: "The settings are stored", fires: "after the PUT resolves", existing: "A Settings saved toast", evidence: [{ file: "src/settings.tsx", line: 4, anchor: "toast(\"Settings saved\")", role: "fires" }] },
    {
      key: "export", title: "Export ready", need: "ready",
      when: "When the export finishes and the file is available to download.",
      who: "The person who started the export", becameTrue: "The file exists and can be downloaded",
      fires: "job.status === \"done\" on the export update, not when the request is queued (202)",
      existing: "A notification with a Download action",
      sound: { why: "Someone may have switched tabs while waiting." },
      trace: ["Export button → POST /exports (202, queued)", "export update → status done", "notification with Download"],
      evidence: [
        { file: "src/export.ts", line: 2, anchor: "await api.post(\"/exports\")", role: "action", note: "queued only" },
        { file: "src/export.ts", line: 6, anchor: "if (job.status === \"done\")", role: "fires" },
      ],
    },
  ],
  leaveSilent: [{ place: "Typing in the editor", reason: "Keystrokes: the keyboard is the feedback." }],
});

function setup(files = DRAFTBOARD, proposal = draftboardProposal()) {
  const root = tempDir("app");
  writeApp(root, files);
  writeFileSync(join(root, "proposal.json"), JSON.stringify(proposal));
  const cli = (...args) => run([...args, "--now", "2026-12-23T10:00:00.000Z"], { cwd: root });
  const apply = (ops) => { writeFileSync(join(root, "ops.json"), JSON.stringify({ ops })); return cli("apply", "ops.json"); };
  const record = () => JSON.parse(readFileSync(join(root, ".vibra/sound-needs.json"), "utf8"));
  const summary = () => readFileSync(join(root, ".vibra/sound-needs.md"), "utf8");
  const pl = (id) => record().placements.find((p) => p.id === id);
  return { root, cli, apply, record, summary, pl };
}

test("a fresh audit completes with no catalog at all and shows no asset references or links", () => {
  // Copy only the tool into a folder with no catalog, no engine and no plugin around it.
  const toolDir = tempDir("tool");
  copyFileSync(TOOL, join(toolDir, "needs.mjs"));
  const root = tempDir("app");
  writeApp(root, DRAFTBOARD);
  writeFileSync(join(root, "proposal.json"), JSON.stringify(draftboardProposal()));
  const node = (...args) => JSON.parse(execFileSync(process.execPath, [join(toolDir, "needs.mjs"), ...args], { cwd: root, encoding: "utf8" }));

  const merged = node("merge", "proposal.json");
  assert.equal(merged.ok, true);
  assert.equal(merged.data.added.placements.length, 4);
  assert.deepEqual(merged.data.missing, []);
  const card = execFileSync(process.execPath, [join(toolDir, "needs.mjs"), "card", "next"], { cwd: root, encoding: "utf8" });

  for (const out of [readFileSync(join(root, ".vibra/sound-needs.json"), "utf8"), readFileSync(join(root, ".vibra/sound-needs.md"), "utf8"), card]) {
    for (const re of CATALOG_TRACES) assert.doesNotMatch(out, re);
  }
  // The tool itself only imports Node built-ins: it can't reach the catalog.
  const imports = [...readFileSync(TOOL, "utf8").matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.ok(imports.length > 0 && imports.every((m) => m.startsWith("node:")), `imports: ${imports}`);
  rmSync(toolDir, { recursive: true, force: true });
  rmSync(root, { recursive: true, force: true });
});

test("catalog Events, links and sound files are refused in a need", () => {
  for (const bad of [{ sound: "Use evt-minimal-success here." }, { haptic: "see https://www.vibra.dev/repository/events/x" }, { sound: "success.wav" }]) {
    const p = draftboardProposal();
    Object.assign(p.needs[0], bad);
    const { cli } = setup(DRAFTBOARD, p);
    assert.throws(() => cli("merge", "proposal.json"), /plain words/);
  }
  const p = draftboardProposal();
  p.needs[0].auditionUrl = "x";
  const { cli } = setup(DRAFTBOARD, p);
  assert.throws(() => cli("merge", "proposal.json"), /catalog data/);
});

test("the card is compact and matches the review shape", () => {
  const { cli } = setup();
  cli("merge", "proposal.json");
  const card = cli("card", "Export ready").text;
  assert.equal(card.split("\n").filter(Boolean).slice(0, 4).join("\n"), [
    "**Export ready**",
    "When the export finishes and the file is available to download.",
    "**Sound** — A short, noticeable success sound. Someone may have switched tabs while waiting.",
    "**Haptic** — One light confirmation on mobile.",
  ].join("\n"));
  assert.match(card, /\*\*Approve both\*\* \(recommended\) · \*\*Adjust\*\* · \*\*Keep silent\*\* · \*\*Review later\*\*\n$/);
  const json = cli("card", "export", "--json").data;
  assert.deepEqual(json.options, ["Approve both", "Adjust", "Keep silent", "Review later"]);
  assert.equal(json.recommended, "Approve both");
  assert.equal(json.code, "src/export.ts:6");
});

test("the batch review asks one approve-all question, and approving it decides every open channel", () => {
  const { cli, apply, pl, record } = setup();
  const ids = cli("merge", "proposal.json").data.keys.placements;
  // A decision made one by one before the batch is kept.
  apply([{ op: "decide", placement: ids.note, sound: "silent", haptic: "approved" }]);
  const plan = cli("plan", "--json").data;
  assert.equal(plan.first.recommended, "Approve all");
  assert.deepEqual(plan.first.options, ["Approve all", "Go through them", "Review later"]);
  assert.equal(plan.moments, 3);
  assert.deepEqual(plan.groups.map((g) => [g.name, g.moments.length, g.recommended]), [["Quiet confirmation", 2, "Approve both"], ["Export ready", 1, "Approve both"]]);
  assert.ok(plan.maxQuestions < 10);
  assert.match(cli("plan").text, /\*\*Approve all\*\* \(recommended\) · \*\*Go through them\*\* \(at most 2 questions\)/);

  const res = apply([{ op: "decide-many", all: true, both: "approved", words: "Approve all" }]).data;
  assert.equal(res.progress.toReview, 0);
  assert.deepEqual(res.cards.map((c) => c.id).sort(), [ids.draft, ids.export, ids.settings].sort());
  assert.equal(pl(ids.note).sound.decision, "silent");
  assert.equal(pl(ids.note).haptic.decision, "approved");
  assert.equal(pl(ids.export).haptic.decision, "approved");
  assert.equal(record().placements.find((p) => p.id === ids.draft).sound.words, "Approve all");
  assert.equal(cli("plan", "--json").data.done, true);
});

test("grouped answers: one need at a time, sound only, and everything except one moment", () => {
  const { cli, apply, pl } = setup();
  const ids = cli("merge", "proposal.json").data.keys.placements;
  const quiet = cli("plan", "--json").data.groups[0].key;
  apply([{ op: "decide-many", need: quiet, sound: "approved", haptic: "silent", words: "Sound only" }]);
  for (const id of [ids.draft, ids.note, ids.settings]) {
    assert.equal(pl(id).sound.decision, "approved");
    assert.equal(pl(id).haptic.decision, "silent");
  }
  assert.equal(pl(ids.export).sound.decision, "undecided");

  const fresh = setup();
  const fids = fresh.cli("merge", "proposal.json").data.keys.placements;
  fresh.apply([{ op: "decide-many", all: true, except: ["Export ready"], both: "approved" }]);
  assert.equal(fresh.pl(fids.export).sound.decision, "undecided");
  assert.equal(fresh.pl(fids.draft).sound.decision, "approved");
  assert.throws(() => fresh.apply([{ op: "decide-many", both: "approved" }]), /say which moments/);
});

test("more than eight needs: the least involved share one last question, so the review stays under ten", () => {
  const p = draftboardProposal();
  for (let i = 1; i <= 9; i++) {
    p.needs.push({ key: `n${i}`, name: `Extra ${i}`, family: "info", means: `Extra thing ${i}.`, distinct: `Number ${i}.`, haptic: "One light tap." });
    p.placements.push({ key: `p${i}`, title: `Extra moment ${i}`, need: `n${i}`, when: `When extra ${i} happens.` });
  }
  const { cli, apply } = setup(DRAFTBOARD, p);
  cli("merge", "proposal.json");
  const plan = cli("plan", "--json").data;
  assert.equal(plan.needs, 11);
  assert.equal(plan.groups.length, 8);
  assert.equal(plan.maxQuestions, 9);
  const rest = plan.groups.at(-1);
  assert.equal(rest.key, "rest");
  assert.equal(rest.recommended, "Approve all");
  assert.equal(rest.needs.length, 4);
  assert.equal(plan.groups[0].name, "Quiet confirmation");
  const res = apply([{ op: "decide-many", needs: rest.needs, both: "approved" }]).data;
  assert.equal(res.results[0].placements.length, 4);
});

test("two distinct success sounds are approved in one app, and one sound is reused across three places", () => {
  const { cli, apply, summary, record } = setup();
  const merged = cli("merge", "proposal.json").data;
  assert.deepEqual(merged.warnings, []);
  const ids = merged.keys.placements;
  apply([
    { op: "decide", placement: ids.export, both: "approved" },
    { op: "decide", placement: ids.draft, sound: "approved", haptic: "approved" },
    { op: "decide", placement: ids.note, sound: "approved", haptic: "approved" },
    { op: "decide", placement: ids.settings, both: "approve" },
  ]);
  const r = record();
  const successNeeds = r.needs.filter((n) => n.family === "success");
  assert.equal(successNeeds.length, 2);
  assert.ok(successNeeds.every((n) => n.distinct), "each success need says why it is its own cue");
  assert.equal(r.placements.filter((p) => p.need === merged.keys.needs.quiet).length, 3);
  const md = summary();
  assert.match(md, /### Approved: 2 needs to make/);
  assert.match(md, /\| \*\*Quiet confirmation\*\* \|[^\n]*A short, quiet acknowledgment\. \(approved in 3 of 3\)[^\n]*\| 3 places \| Vibra suggested \|/);
  assert.match(md, /\| \*\*Export ready\*\* \|[^\n]*A short, noticeable success sound\. \(approved in 1 of 1\)/);
  assert.match(md, /Review: 4 of 4 moments decided/);
});

test("an approved sound with a deferred haptic, and a deliberate silence, survive a re-run after the code moved", () => {
  const { root, cli, apply, pl, record } = setup();
  const ids = cli("merge", "proposal.json").data.keys.placements;
  const res = apply([
    { op: "decide", placement: "Export ready", sound: "approved", haptic: "later", words: "Approve the sound, the haptic can wait" },
    { op: "decide", placement: ids.settings, both: "keep silent" },
  ]).data;
  assert.equal(res.progress.decided, 1);
  assert.equal(res.progress.later, 1);

  // Ordinary edits move every line down.
  for (const rel of Object.keys(DRAFTBOARD)) writeFileSync(join(root, rel), `// header\n// more\n// and more\n${readFileSync(join(root, rel), "utf8")}`);
  const rerun = cli("merge", "proposal.json").data;
  assert.equal(rerun.added.placements.length, 0);
  assert.equal(rerun.kept.placements.length, 4);
  assert.deepEqual(rerun.reopened, []);

  const exp = pl(ids.export);
  assert.equal(exp.sound.decision, "approved");
  assert.equal(exp.sound.words, "Approve the sound, the haptic can wait");
  assert.equal(exp.haptic.decision, "deferred");
  assert.equal(exp.evidence.find((e) => e.role === "fires").line, 9);
  const settings = pl(ids.settings);
  assert.equal(settings.sound.decision, "silent");
  assert.equal(settings.haptic.decision, "silent");
  assert.equal(record().placements.length, 4);
  // Silence is a decision, not a gap: it is never offered as the next moment.
  assert.notEqual(cli("status").data.progress.next.id, ids.settings);
  assert.match(cli("card", ids.settings).text, /_Sound: kept silent · Haptic: kept silent/);
});

test("a changed haptic brief reopens only the haptic approval; a changed trigger reopens both", () => {
  const { cli, apply, pl } = setup();
  const { needs, placements: ids } = cli("merge", "proposal.json").data.keys;
  apply([
    { op: "decide", placement: ids.draft, both: "approved" },
    { op: "decide", placement: ids.export, sound: "approved", haptic: "deferred" },
  ]);

  const r1 = apply([{ op: "edit-need", need: needs.quiet, haptic: "Two quick light taps." }]).data;
  assert.deepEqual(r1.reopened.map((x) => [x.placement, x.channel]), [[ids.draft, "haptic"]]);
  assert.equal(pl(ids.draft).sound.decision, "approved");
  assert.equal(pl(ids.draft).haptic.decision, "undecided");
  assert.match(pl(ids.draft).haptic.reopened.because, /haptic brief changed/);

  const r2 = apply([{ op: "adjust", placement: ids.export, conditions: "Only when the export finishes in the background." }]).data;
  assert.deepEqual(r2.reopened.map((x) => x.channel).sort(), ["haptic", "sound"]);
  assert.equal(pl(ids.export).sound.decision, "undecided");
  assert.equal(pl(ids.export).haptic.decision, "undecided");
  assert.match(cli("card", ids.export).text, /Sound reopened: the trigger changed/);

  // Correcting the trigger and approving in one reply pins the approval to the new trigger.
  const r3 = apply([
    { op: "adjust", placement: ids.export, conditions: "Only when the tab is in the background." },
    { op: "decide", placement: ids.export, sound: "approved" },
  ]).data;
  assert.deepEqual(r3.reopened, []);
  assert.equal(pl(ids.export).sound.decision, "approved");
});

test("changing the feel at one moment of a shared need splits it, so each need keeps one brief", () => {
  const { cli, apply, record, summary } = setup();
  const { needs, placements: ids } = cli("merge", "proposal.json").data.keys;
  apply([{ op: "decide", placement: ids.note, both: "approved" }]);
  apply([{ op: "adjust", placement: ids.note, haptic: "No tap, just the sound.", name: "Note kept", words: "notes shouldn't buzz" }]);
  const r = record();
  const note = r.placements.find((p) => p.id === ids.note);
  assert.notEqual(note.need, needs.quiet);
  const split = r.needs.find((n) => n.id === note.need);
  assert.equal(split.origin, "requested");
  assert.equal(split.splitFrom, needs.quiet);
  assert.equal(note.sound.decision, "approved");
  assert.equal(note.haptic.decision, "undecided");
  assert.equal(r.placements.filter((p) => p.need === needs.quiet).length, 2);
  assert.match(summary(), /You asked: “notes shouldn't buzz”/);

  // And merging it back moves the moment again; its approved sound stays, the brief being the same.
  apply([{ op: "merge-needs", into: needs.quiet, from: [split.id] }]);
  assert.equal(record().placements.find((p) => p.id === ids.note).need, needs.quiet);
  assert.equal(record().placements.find((p) => p.id === ids.note).sound.decision, "approved");
});

test("Steady: one check-in that completes the list and earns a 7-day streak plays only the streak", () => {
  const vibra = tempDir("steady");
  const cli = (...args) => run([...args, "--root", join(STEADY, "project"), "--file", join(vibra, "sound-needs.json"), "--now", "2026-12-23T10:00:00.000Z"]);
  writeFileSync(join(vibra, "proposal.json"), JSON.stringify(steadyProposal));
  const merged = cli("merge", join(vibra, "proposal.json")).data;
  assert.deepEqual(merged.missing, [], "every code reference is in the fixture");

  // The answer key: expected.json moment ids, in priority order.
  const key = JSON.parse(readFileSync(join(STEADY, "needs.expected.json"), "utf8"));
  const record = JSON.parse(readFileSync(join(vibra, "sound-needs.json"), "utf8"));
  const co = record.coincidences[0];
  assert.deepEqual(co.order, key.coincidences[0].order.map((id) => merged.keys.placements[id]));
  assert.equal(record.placements.find((p) => p.id === co.order[0]).title, "7-day streak");

  for (const pair of key.distinctNeeds) {
    const [a, b] = pair.moments.map((id) => record.placements.find((p) => p.id === merged.keys.placements[id]).need);
    assert.notEqual(a, b, `${pair.moments.join(" and ")} must be different needs`);
  }

  const card = cli("card", "Habit checked off").text;
  assert.match(card, /\*\*If it coincides\*\* — One check-in can also trigger 7-day streak and All done for today\. Only one cue plays, the first of: 7-day streak > All done for today > Habit checked off\./);
  const md = readFileSync(join(vibra, "sound-needs.md"), "utf8");
  assert.match(md, /## When one action causes several outcomes[\s\S]*\*\*One check-in\*\*: 7-day streak > All done for today > Habit checked off\./);

  // The person confirms the order; a re-run keeps it.
  writeFileSync(join(vibra, "ops.json"), JSON.stringify({ ops: [{ op: "set-priority", coincidence: "One check-in", order: co.order, words: "yes, the streak wins" }] }));
  cli("apply", join(vibra, "ops.json"));
  const reversed = structuredClone(steadyProposal);
  reversed.coincidences[0].placements.reverse();
  writeFileSync(join(vibra, "proposal.json"), JSON.stringify(reversed));
  cli("merge", join(vibra, "proposal.json"));
  const again = JSON.parse(readFileSync(join(vibra, "sound-needs.json"), "utf8")).coincidences[0];
  assert.deepEqual(again.order, co.order);
  assert.equal(again.confirmed, true);
  rmSync(vibra, { recursive: true, force: true });
});

test("a moment the audit missed, added by the person, shows as user-requested in the summary", () => {
  const { cli, apply, summary, record } = setup();
  cli("merge", "proposal.json");
  const res = apply([{
    op: "add-placement",
    title: "First document published",
    when: "When someone publishes their very first document.",
    words: "I expected something when I published my first doc",
    newNeed: { name: "First publish", family: "celebration", means: "Your first piece is out in the world.", sound: "A small, proud flourish, only this once.", haptic: "Two light taps." },
    soundDecision: "approved",
  }]).data;
  assert.equal(res.briefs[0].origin, "You asked: “I expected something when I published my first doc”");
  const p = record().placements.find((x) => x.title === "First document published");
  assert.equal(p.origin, "requested");
  assert.equal(p.sound.decision, "approved");
  assert.equal(p.haptic.decision, "undecided");
  const md = summary();
  assert.match(md, /\| \*\*First publish\*\* \|[^\n]*\| You asked: “I expected something when I published my first doc” \|/);
  assert.match(md, /\*\*First document published\*\* · you added this/);
  // The re-run never removes or re-labels it.
  cli("merge", "proposal.json");
  assert.equal(record().placements.find((x) => x.title === "First document published").origin, "requested");
});

test("an unreviewed suggestion stays a suggestion, and review resumes where it stopped", () => {
  const { cli, apply, summary } = setup();
  const ids = cli("merge", "proposal.json").data.keys.placements;
  assert.match(summary(), /Nothing approved yet\./);
  assert.match(summary(), /### Suggestions not approved yet: 2/);
  assert.equal(cli("status").data.progress.next.id, ids.draft);
  apply([{ op: "decide", placement: ids.draft, both: "approved" }]);
  assert.equal(cli("status").data.progress.next.id, ids.note);
  apply([{ op: "decide", placement: ids.note, both: "later" }, { op: "decide", placement: ids.settings, both: "later" }, { op: "decide", placement: ids.export, both: "later" }]);
  assert.equal(cli("status").data.progress.next, null);
  assert.equal(cli("status", "--later").data.progress.next.id, ids.note);
});

test("lookups, bad ops and the record check", () => {
  const { cli, apply, record } = setup();
  cli("merge", "proposal.json");
  const amb = cli("card", "saved");
  assert.equal(amb.ok, false);
  assert.equal(amb.data.matches.length, 3);
  assert.throws(() => apply([{ op: "approve-everything" }]), /unknown op/);
  assert.throws(() => apply([{ op: "decide", placement: "Export ready", sound: "maybe" }]), /not a decision/);
  assert.equal(cli("check").ok, true);
  const schema = JSON.parse(readFileSync(join(repo, "skills/vibra-sound-audit/references/sound-needs.schema.json"), "utf8"));
  const rec = record();
  assert.equal(schema.properties.version.const, rec.version);
  for (const k of schema.required) assert.ok(k in rec, `record has ${k}`);
  for (const k of schema.$defs.placement.required) assert.ok(k in rec.placements[0], `placement has ${k}`);
  for (const k of schema.$defs.need.required) assert.ok(k in rec.needs[0], `need has ${k}`);
  assert.deepEqual(schema.$defs.channel.properties.decision.enum, ["undecided", "approved", "silent", "deferred"]);
});

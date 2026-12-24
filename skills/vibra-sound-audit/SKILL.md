---
name: vibra-sound-audit
description: Use when the person wants to add sounds, sound effects, audio feedback, UI sounds or haptics (vibration, taptic feedback) to an app; asks where sound or haptics belong or what their app needs; wants the app to feel nicer, more polished, tactile or satisfying; or asks to audit, review or check the UX feedback, sound or haptics of a web, React, Next.js, Vite, Expo, React Native, SwiftUI, UIKit or Android app. This is the starting point for any new sound or haptics work. It finds what the app needs and records it in plain language.
license: MIT
compatibility: Needs Node.js 20 or later to run scripts/needs.mjs. No network, no MCP server and no catalog.
metadata:
  needs-record: ".vibra/sound-needs.json, version 1 (references/sound-needs.schema.json)"
  rubric-version: "1.1.0"
  rubric: "adamontes7/Vibra-Website-V2 lib/mcp/standards/rubric.json (used only by references/asset-plan.md)"
---

# Vibra sound audit

Finds the moments in the app where a sound or a haptic would help the person using it, and says in plain language what each one should be, when it would fire and why: "A short success sound would help here: someone may have switched tabs while the export ran." Everything goes into a local record that the person reviews moment by moment.

**Core principle: describe what the app needs, not what already exists.** The sounds this audit discovers may not have been made yet. The person decides whether they want each one, and that decision is the result.

Files you write: `.vibra/business.md` (what the business is for), `.vibra/sound-needs.json` (the record, written only through the needs tool) and `.vibra/sound-needs.md` (the summary the tool generates). You never edit app code, and you never touch `.vibra/sound-plan.json` or `.vibra/sound-audit.md`, which belong to the asset plan.

## What this audit never shows

- No catalog Event names or ids, no sound systems, no Listen or audition links, no download steps, no placeholder or stand-in sound files, and no sound code.
- Don't run `scripts/vibra.mjs` and don't open `catalog/` during this audit. It works the same with an empty catalog, or with none.
- Briefs are plain words about length, weight and character ("short and quiet", "noticeable", "warm, a little celebratory"). They contain no Hz, no dB and no product names.

The brand may shape the words ("quiet and reassuring"). The person never has to pick a sound system.

## The needs tool

`scripts/needs.mjs` in this skill's folder keeps the record. In Claude Code it is `${CLAUDE_PLUGIN_ROOT}/skills/vibra-sound-audit/scripts/needs.mjs`. Run it from the repo root as `node <needs> <command> [input.json | -]`. Write input files to a temporary folder outside the repo.

| Command | Does |
|---|---|
| `merge <proposal.json>` | Adds an audit's findings. Keeps every decision already made, gives new needs and moments stable ids, finds each code reference again by its anchor, and regenerates the summary |
| `apply <ops.json>` | The person's decisions and edits (the review skill uses it) |
| `card <moment \| next>` | The review card for one moment, as Markdown |
| `status` | Review progress, every moment's id and state, and the next one to review |
| `summary` | Rewrites `.vibra/sound-needs.md` (`--stdout` prints it) |
| `relocate`, `check` | Find code references again after edits; check the record |

It prints `{ "ok": true, "data": ..., "summary": ... }` or `{ "ok": false, "error": ... }`. It never reads the catalog. Don't hand-edit the record while Node runs: the tool keeps ids stable and applies the rules that reopen a decision.

**Words.** A **need** is one thing for the sound team to make: what it tells the person, a sound brief, a haptic brief (either can be none), and how it differs from similar needs. A **moment** (a placement) is one place in the app where a need would fire. Each moment has a **decision per channel**, sound and haptic separately: approved, kept silent, review later, or not reviewed yet.

If `node` is missing or older than 20, follow [When Node can't run](#when-node-cant-run).

**Every question offers a recommended answer.** Put the option you'd pick first, from the repo's evidence, and say why in a few words. In a question dialog (in Claude Code, AskUserQuestion), end that option's label with "(Recommended)" and give the reason in its description. In plain text, write **Recommended:** and the option, then the reason. A recommendation is never an answer: wait for the person to choose, and when no one can (a headless run), say the recommendation was used. Two kinds of question carry none: a check of your own work ("Did I get that right?") and an open invitation ("Is there a moment … that I missed?").

## The steps

### 0. Understand the business

A save in a journal and a save in a trading app are not the same moment, so learn what the business is for before you judge any moment.

If `.vibra/business.md` exists and says `Confirmed by the person: yes`, read it, give a one-line summary ("Using what you told me before: <what it does>, for <who>"), and go to step 1. The person can say it has changed.

Otherwise:
1. **Read first:** the README, landing or app store copy, the app's name, its main screens' titles and its onboarding. Note each fact with its `file:line`.
2. **Ask only what the repo didn't answer.** Ask meaning questions about the business, not about sound. Give your best guess from the repo as the first option, marked recommended. Use the host's question dialog if it has one (in Claude Code, AskUserQuestion, up to four questions). Otherwise ask in plain text, at most three in one message, and end your turn.

   | Ask about | Example | Why it matters |
   |---|---|---|
   | Purpose | "In one sentence, what does <app> do, and for whom?" | Decides what an outcome means |
   | Core value moments | "What's the moment people come to <app> for?" | These are the moments most worth feeling |
   | People, place, state of mind | "Where and how do people use it: at a desk, on the move, with kids around? Calm, rushed, anxious?" | An anxious or public setting means fewer, gentler cues |
   | What failure costs | "When something goes wrong, what does the person lose: money, work, an appointment, or a moment?" | Decides how much an error needs to be noticed |
   | Never | "Is there anything that should never feel playful, celebratory or alarming here?" | Rules out tones that suit another app |
   | Sensitivities | "Anything to respect: shared spaces, accessibility, health, money, children?" | Narrows what can play |

   Ask at most six questions in this step, follow-ups included. If the person says "use your defaults", or no one can answer (a headless run), stop asking and mark the rest *(default, not asked)*.
3. **Play it back** in three sentences or fewer: what the business does, the moment it exists for, and what must never happen. Ask "Did I get that right?" with **Yes** and **Not quite**, at most three rounds.
4. **Write `.vibra/business.md`** from [assets/business.template.md](assets/business.template.md), every fact with its source.

### 1. Detect the stack and platforms

From the package and project files: `next` → `nextjs`/web; React with Vite, CRA or Remix → `react`/web; `expo` → `expo`/ios, android (web only if its config says so); `react-native` → ios, android; SwiftUI or UIKit → ios; Compose or Android views → android; `pubspec.yaml` → `flutter`, platforms from its targets. Anything else: ask. Platforms are only `ios`, `android` and `web`; a Mac target goes in the summary's notes. Note any sound or haptic code that already exists.

### 2. The feel

The feel is a few words that shape every brief, such as "calm, encouraging, never nagging".
- If `.vibra/brand.md` exists, take its descriptors and its Don't list as feel words. Its sound system line is not used here.
- Otherwise take them from `.vibra/business.md` (the state of mind and the Never list). Don't run `vibra-brand-sound` for this audit unless the person asks for a brand profile.
- Record where the words came from in the proposal's `feel.source`.
- Read the profile's `Interface sounds: on` or `off` line. A missing line means off. With it off, navigation, layers and plain taps are never moments, and switches and steppers get a light haptic at most (the patterns file's interface table).

### 3. Trace what actually happens

Sweep with [references/moment-patterns.md](references/moment-patterns.md). For every important interaction, trace it from the UI action, through the state change or service response, to what the person sees. A grep hit is a place to read, not a moment.

**The sweep runs in the `sound-auditor` subagent when the host has one.** Asking for this audit is asking for it.
- **Claude Code:** if `vibra:sound-auditor` is in your agent list, call it with the Agent tool (`Task` in some versions), `subagent_type: "vibra:sound-auditor"`.
- **Codex:** if a custom agent named `sound-auditor` is installed, ask for it explicitly: "Spawn the sound-auditor agent on <repo root>, stack <stack>, platforms <platforms>, patterns file <path>, business file <path>, and wait for its JSON."
- Give it the repo root, stack, platforms, the absolute paths of the patterns file and `.vibra/business.md`, and on a re-run the moment ids and titles from `node <needs> status`. It returns the moments with their traces and evidence, the coincidences, the never-a-moment places and the existing feedback. You write the briefs (steps 4 and 5).

Sweep inline when there is no subagent or it returns no valid JSON. Either way, capture this for every moment:

| Field | What |
|---|---|
| `title` | a few plain words ("Export ready") |
| `who` | who needs the feedback: the person who acted, a teammate it arrives for, someone who may have looked away |
| `becameTrue` | what is now true: the outcome, not the request ("the file exists and can be downloaded") |
| `when` | when the cue would fire, in one plain sentence. The card shows it as written |
| `fires` | the code condition it fires on ("`job.status === "done"` on the export update, not the 202 when it's queued") |
| `existing` | what the app already shows or plays there (a toast, a sheet, a native haptic) |
| `trace` | the steps, action → state or response → what the person sees |
| `evidence` | `{ file, line, anchor, role }`. `anchor` is text on that line, so the reference follows the code when lines move. `role` is `action`, `fires` or `visual`. Every moment Vibra infers has at least the `fires` line |

**Read for what really happened:**

| Case | Do |
|---|---|
| **Queued is not done** | A 202, a job id, `"pending"`, `"queued"`, an optimistic update or "we'll email you" means the work hasn't finished. Place the cue where completion arrives (poll result, webhook, push, status `done`) and say so in `fires`. If the app never learns it finished, that is a question, not a moment |
| **Retries** | Fire on the final outcome, not on each attempt. A failure that recovers by itself and one that leaves someone blocked are different needs. Ask when you can't tell |
| **Batches** | Bulk approve, select all and delete, an import: one cue for the batch, not one per item. Ask whether people work one at a time or clear thirty in a sitting when it changes the cue |
| **One gesture, several outcomes** | One tap can finish an item, complete the list and reach a streak. Record a **coincidence**: the gesture, every outcome it can cause in priority order (the rarest and most meaningful first), and why. Only the first that fires plays |
| **The action confirms itself** | Pressing Play starts the audio, so the audio is the confirmation. The same goes for a camera shutter, a native toggle, the keyboard, a wheel picker, and a full page load that replaces the screen. These get no cue |
| **Optimistic UI** | The cue goes with what the person sees. The rollback when the server refuses is its own moment |
| **Nothing visible** | If nothing on screen changes, note "add a visual first" in `existing`. A sound must not be the only signal |

Never-moments (keystrokes, scrolling, hover, cancel, page loads, navigation and layers, system controls) go in `leaveSilent` with their reason, as the patterns file says.

### 4. Say what each moment needs

For each moment, decide which channels would help and write the reason in plain words:
- **Sound**: one short brief and one sentence on why it helps *here* ("Someone may have switched tabs while waiting").
- **Haptic**: one short brief ("One light confirmation on mobile"), only on platforms with haptics: iOS, Android, and Android web. If the app is web only, propose no haptic and say why.
- **Neither** is a valid answer. Then it's a `leaveSilent` place, not a moment.

Weigh each moment against the business:
- A moment that happens many times a session gets the lightest cue, or a haptic alone. Running states (spinners, "Processing…") get none: the outcome they end in is the moment.
- A core value moment, or a failure that costs what the business file says it costs, deserves to be noticed. A moment the business file never mentions rarely does.
- Never break a line in the business file's **Never** list, and never cue a loss (a cancelled plan, a deleted account) as a win.

### 5. Group moments into needs

One need is one thing for the sound team to make.
- **Reuse** a need across moments when it tells the person the same thing. Draft saved, Note saved and Settings saved can share one "Quiet confirmation".
- **Split** it when the person has to recognize a different outcome, urgency or emotional meaning. A quiet confirmation when a draft is saved, a noticeable cue when a long export is ready and a celebration for a first achievement are three needs, even though all three are successes.
- Families (success, error, celebration, arrival…) are open-ended labels, not a fixed list. An app may need several needs in one family. Let the app and the people who use it decide how many.
- Give every need a `means` (what it tells the person, in one sentence) and, whenever it shares a family with another need, a `distinct`: one sentence on how they differ.

### 6. Ask what the repo can't answer

Repo evidence first. Ask only when the answer would change a recommendation, and offer your best-supported guess as the recommended first option so the person can confirm it in one click. Ask at most four questions per round with the question dialog, or three in plain text, and end your turn. For example:
- "I found 'Campaign scheduled' and 'First message delivered.' Which one feels like completion to the person who launched it?"
- "Do reviewers approve these one at a time, or clear thirty in a sitting?"
- "Should saving a draft and publishing it feel the same, or recognizably different?"
- "When this fails, does it recover on its own, or is someone blocked until they act?"

Always end the audit's questions with **"Is there a moment where you expected to feel or hear something that I missed?"** Each moment the person names becomes a moment of their own (step 7), in their words.

Put every question in the proposal with its `guess`, the moments it `affects`, and the `answer` once given. With no answer (a headless run), use the guess and leave the question open: the summary lists it.

### 7. Save the record

Build one proposal and merge it:

```json
{
  "app": { "name": "Draftboard", "purpose": "<one sentence from business.md>", "stack": "nextjs", "platforms": ["web"] },
  "feel": { "words": ["quiet", "reassuring"], "source": ".vibra/business.md" },
  "needs": [
    { "key": "ready", "name": "Export ready", "family": "success", "means": "The long job you started has finished.",
      "distinct": "The person may have looked away, so unlike Quiet confirmation it has to be noticed.",
      "sound": "A short, noticeable success sound.", "haptic": "One light confirmation on mobile." }
  ],
  "placements": [
    { "key": "export", "title": "Export ready", "need": "ready",
      "when": "When the export finishes and the file is available to download.",
      "who": "The person who started the export", "becameTrue": "The file exists and can be downloaded",
      "fires": "job.status === \"done\" on the export update, not the 202 when it is queued",
      "existing": "A notification with a Download action",
      "sound": { "why": "Someone may have switched tabs while waiting." },
      "trace": ["Export → POST /exports (202, queued)", "update → status done", "notification"],
      "evidence": [{ "file": "src/export.ts", "line": 6, "anchor": "if (job.status === \"done\")", "role": "fires" }] }
  ],
  "coincidences": [{ "gesture": "One check-in", "placements": ["streak", "day-done", "check"], "why": "<one sentence>" }],
  "questions": [{ "text": "...", "guess": "...", "affects": ["export"], "answer": null }],
  "leaveSilent": [{ "place": "Typing in the editor", "reason": "The keyboard is the feedback", "evidence": "src/editor.tsx:12" }],
  "existingFeedback": [{ "what": "new Audio('/ding.mp3') on every save", "evidence": "lib/sounds.ts:3" }]
}
```

`key`s are your own names inside the proposal: placements point to a need's key, and coincidences and questions point to placement keys. Run `node <needs> merge <proposal.json>`, then fix what it reports: a `missing` anchor (read the file and correct it) or a warning (a need with no `distinct`). Then add each moment the person named in step 6 with `apply`:

```json
{ "ops": [{ "op": "add-placement", "title": "First document published", "when": "When someone publishes their first document.",
  "words": "<their words, as they said them>",
  "newNeed": { "name": "First publish", "family": "celebration", "means": "Your first piece is out.", "sound": "A small, proud flourish, only this once.", "haptic": null } }] }
```

Add `"need": "<need id>"` in place of `newNeed` when an existing need fits. The tool marks both as requested by the person.

### 8. Show it, and start the review

In chat, show:
- one line on what the business is for;
- a one-line count of places left silent ("9 places left silent; the summary lists them");
- the path `.vibra/sound-needs.md`;
- the review plan from `node <needs> plan`, exactly as printed: the cues as a table (what each tells the person, sound, haptic, the moments that use it), the coincidences and open questions, and the approve-all question. Before review, every cue is a suggestion. Show the table once.

Then start the review: follow the `vibra-sound-review` skill from its step 2, the batch review from `node <needs> plan`: one "approve all?" question, then at most eight by cue. **Only the person approves.** End your turn on the review's question. "Use your defaults" or "just do it" covers the business questions, not approval. In a headless run, stop with every moment not reviewed and say the review is pending (`/vibra:review` resumes it).

## Running it again

The record is updated, never started over.
- Run `node <needs> status` first and pass its moment ids and titles to the sweep. Give a moment you recognize its existing `id` in the proposal, so its decisions stay attached.
- `merge` refreshes code references, traces and descriptions. It never changes a need's brief, a moment's trigger or any decision.
- Set `"triggerChanged": true` and a `reason` on a moment only when the code now fires it at a different point (it used to fire on queued, and now fires on done). That reopens both of its decisions.
- A moment whose code is gone shows as "moved or gone". Ask the person before you retire it with `apply` (`{ "op": "retire", "placement": "<id>", "reason": "..." }`).
- A confirmed `.vibra/business.md` is reused (step 0). An existing `.vibra/sound-plan.json` is left alone, and `/vibra:implement` can still install it.

## When Node can't run

Do steps 0 to 6. Then write `.vibra/sound-needs.json` by hand in the shape of [references/sound-needs.schema.json](references/sound-needs.schema.json), with every decision `undecided`, and write `.vibra/sound-needs.md` from [assets/sound-needs.template.md](assets/sound-needs.template.md). Tell the person to install Node.js 20 or later before the review, because the review saves decisions through the tool.

## Using sounds that already exist

Only when the person explicitly asks to match their needs to existing Vibra Repository sounds, or to build or re-check an installable `.vibra/sound-plan.json`, follow [references/asset-plan.md](references/asset-plan.md). That is a separate step after discovery. Approving a need never starts it.

## Common mistakes

| Mistake | Do this instead |
|---|---|
| Naming a catalog Event, a sound system or a Listen link | Describe the need in plain words. The catalog isn't part of this audit |
| One "success sound" for every success in the app | Split when the person must tell the outcomes apart, and write the one-sentence `distinct` |
| A new need for every moment | Reuse a need when it tells the person the same thing |
| A cue on the request ("Export started", the 202) | Fire on completion, and say which signal in `fires` |
| A cue per item in a batch, or per retry | One cue on the batch's or the last attempt's outcome |
| Two cues on one tap | Record a coincidence with the priority order |
| A sound on Play, a shutter or a native toggle | The action already confirms itself: leave it silent |
| Asking a question the code answers | Repo evidence first. Ask only when the answer changes a recommendation, with your guess |
| Rewriting the record by hand, or starting it over on a re-run | `merge` and `apply`. They keep ids and decisions |
| Marking moments approved because the run is headless or the person said "just go" | Leave them not reviewed, and say the review is pending |
| Treating "keep silent" and "not answered" alike | Silence is a decision. Not reviewed is an open question |
| Adding sound code, a settings toggle or audio files "while you're there" | Discovery writes the record and nothing else |
| Running `vibra.mjs` or reading `catalog/` to see what exists | Only in the asset plan, and only when the person asks for it |

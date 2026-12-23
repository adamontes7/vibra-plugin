---
name: vibra-sound-review
description: Use when the person wants to review, approve, adjust, silence or defer the sound and haptic needs a Vibra audit found; asks to see or open one moment ("show me the export ready moment"); says "continue my sound review", "what's left to review" or "review my sound needs"; wants to rename, split or merge needs, change which cue wins when several fire at once, or add a moment the audit missed. Reads and updates .vibra/sound-needs.json.
license: MIT
compatibility: Needs Node.js 20 or later to run the needs tool (skills/vibra-sound-audit/scripts/needs.mjs). No network and no catalog.
metadata:
  needs-record: ".vibra/sound-needs.json, version 1"
---

# Vibra sound review

Takes the person through the moments the audit found, one card at a time, and saves what they decide. Approving means **"I want this feedback at this moment."** It installs nothing and names no catalog sound.

**Core principle: the person decides, channel by channel, and every decision is saved the moment they make it.** Sound and haptic are decided separately. Keeping a moment silent is a decision. A moment nobody has answered stays open. The review can stop at any card and pick up there in a later session.

The needs tool is `skills/vibra-sound-audit/scripts/needs.mjs` in the plugin. In Claude Code it is `${CLAUDE_PLUGIN_ROOT}/skills/vibra-sound-audit/scripts/needs.mjs`. Run it from the repo root. Write ops files to a temporary folder outside the repo, or pipe them in with `-`. It is the only way you change `.vibra/sound-needs.json`, and it rewrites the summary `.vibra/sound-needs.md` after every change.

Never show a catalog Event, a sound system, a Listen link or a sound file here, and don't run `vibra.mjs`. Briefs stay in plain words.

## 1. Open the record

Run `node <needs> status`.
- **No record** (`exists: false`): run the `vibra-sound-audit` skill first. There is nothing to review yet.
- **The person named a moment** ("show me Export ready", `/vibra:review export`): run `node <needs> card "<their words>"`. If it matches several, list them by title and ask which. If it matches none, say so and offer to add it as a missed moment (step 5).
- **Otherwise** resume with `node <needs> card next`. It gives the first moment with an unanswered channel. When none are left but some were left for later, say how many and ask whether to go through them now (`card next --later`), recommending **Go through them now**.

Say where the review stands in one line first, using `progress.line` ("3 of 11 moments decided · 2 for later · 6 to review").

## 2. Show the card, then ask

Show the card **exactly as the tool prints it**:

```
**Export ready**
When the export finishes and the file is available to download.
**Sound** — A short, noticeable success sound. Someone may have switched tabs while waiting.
**Haptic** — One light confirmation on mobile.
**Approve both** (recommended) · **Adjust** · **Keep silent** · **Review later**
```

Extra lines appear when they apply: **If it coincides** (one gesture with several outcomes, and which cue plays), **Question** (an open question about this moment), and an italic line with the current decisions, anything reopened, the need it shares, and its code reference.

Then ask:
- **With a question dialog** (in Claude Code, AskUserQuestion): one question, "<Title>: what would you like?", with the card's options as buttons (`card <id> --json` gives `options`: **Approve both** or **Approve sound** / **Approve haptic**, **Adjust**, **Keep silent**, **Review later**). Put the card's `recommended` option first, its label ending in "(Recommended)", with the reason in its description: what the audit proposed and why (the card's `why`), or, for **Keep silent**, that nothing was proposed. The dialog's own "Other" box takes any reply in the person's words.
- **Without one:** the card's last line is the question. End your turn and wait.

The recommendation is the audit's proposal, not the person's answer. Never answer for the person, and never move on before they have answered. "Looks good" on its own approves what the card proposes. "Looks good, but…" is an adjustment (step 4).

## 3. Turn the answer into ops

Read buttons and ordinary replies alike, and save with `node <needs> apply <ops.json>`. Put the person's own sentence in `words` on every op, as they said it.

| The person says | Ops |
|---|---|
| **Approve both** | `{ "op": "decide", "placement": "<id>", "both": "approved" }` |
| "Approve the sound, leave the haptic undecided" | `decide` with `"sound": "approved", "haptic": "undecided"` |
| "Sound yes, no haptic" | `decide` with `"sound": "approved", "haptic": "silent"` |
| **Keep silent** | `decide` with `"both": "silent"` |
| **Review later** | `decide` with `"both": "deferred"` |
| "Only when the export finishes in the background" | `{ "op": "adjust", "placement": "<id>", "conditions": "Only when the export finishes in the background." }`, then show the card again |
| "Approve it, but only in the background" | the `adjust` above, then `decide` both approved, in one ops list |
| "Softer", "two taps instead", "more celebratory" | `adjust` with the rewritten `sound` or `haptic` brief, then show the card again (step 4) |
| "This is the same as Draft saved" | `{ "op": "move", "placement": "<id>", "need": "<that need's id>" }`, then show the card again |
| "Call this sound Saved" | `{ "op": "rename-need", "need": "<id>", "name": "Saved" }` |
| "The all-done sheet should win over the streak" | `{ "op": "set-priority", "coincidence": "<id>", "order": ["<winner>", "..."] }` |
| An answer to the card's question | `{ "op": "answer", "question": "<id>", "answer": "..." }`. Then change what the answer changes |

`both` applies to the channels the card proposes. A channel with nothing proposed stays that way unless the person adds one through Adjust.

## 4. Adjust

When the person picks **Adjust** without saying what, ask what to change: **Sound**, **Haptic**, **When it fires**, or **Something else**. Recommend the first one their reply or the card hints at (an open **Question** on the card points to **When it fires**), or **Sound** when nothing does. Then ask for the change in their words. Keep it to one question at a time.
- **A different feel:** rewrite the brief in plain words from what they said ("a softer sound, almost a breath"). Keep their sentence in `words`. Never swap in a catalog name.
- **A different trigger:** change `when`, `fires` or `conditions`. If they say it fires somewhere else in the code, read that code and update `fires` to match.
- **A different need:** `move` the moment to an existing need, or make a new one with `split-need`, including a one-sentence `distinct` on how it differs.

What a change reopens. Say it plainly when it happens:
- Changing the **haptic** reopens the haptic decision at that moment. Changing the **sound** reopens the sound decision.
- Changing **when it fires** reopens both decisions, because it is a different moment now.
- A brief changed at one moment of a need that other moments share gives this moment its own need. Tell the person ("Export ready now has its own haptic; the other 5 moments keep the old one") and offer to change it everywhere instead, with `edit-need`.
- Changing a need's brief with `edit-need` reopens every **approval** of that channel across its moments. Silence and "later" stay as they were.

After an adjustment, show the card again so the person approves what it now says. Skip that only when they approved in the same reply.

## 5. Needs and moments the audit missed

The person can reshape the list at any point:
- **Add a missed moment:** `{ "op": "add-placement", "title": "...", "when": "...", "words": "<their words>", "need": "<an existing need's id>" }`, or `"newNeed": { "name", "family", "means", "sound", "haptic" }` for something new. Look for the code it fires in, and add `evidence` with an `anchor` when you find it. If they decided in the same breath, add `"soundDecision"` and `"hapticDecision"`. It shows in the summary as added by them.
- **Add a need with no moment yet:** `add-need`, with their words.
- **Rename, split, merge:** `rename-need`, `split-need` (with `placements` and `distinct`), `merge-needs` (`into`, `from`).
- **Remove a moment** only when the person asks: `retire`, with their reason.

A batch decision is fine when the person asks for one ("approve every Quiet confirmation"): one `decide` per moment of that need, in one ops list. Show the ids you changed.

## 6. After every decision

From `apply`'s output, show:
1. **The updated brief** of each need the change touched, from `data.briefs`: its name, the sound and haptic briefs, how many places use it and how many approved each channel. For example: "**Quiet confirmation**: a short, quiet acknowledgment. Sound approved in 3 of 6 places, haptic in 2."
2. **Anything reopened**, from `data.reopened`, in one line.
3. **Progress**, from `data.progress.line`.

Then go to the next card (`card next`) unless the person stops or names another moment.

## 7. Stopping

When every moment has a decision, or the person stops:
- The summary is already up to date in `.vibra/sound-needs.md`. Show the approved needs (what the sound team should make, and how many places each), the progress line, and the path.
- If moments are left: "Run `/vibra:review`, or say 'continue my sound review', to pick up at <next title>."
- Approval is not installation. Don't offer to add sound code. If the person asks to use existing Vibra sounds for the approved needs, that's the asset plan (`skills/vibra-sound-audit/references/asset-plan.md`), a separate step.

## Common mistakes

| Mistake | Do this instead |
|---|---|
| Paraphrasing the card or adding Event names to it | Show it as the tool prints it |
| Approving both channels when the person only approved one | Save each channel separately; the other keeps its own answer |
| Treating "Review later" or no answer as silence | `deferred` and `undecided` are not `silent`. Only the person's "keep silent" (or "no haptic") is silence |
| Saving a changed trigger and keeping the old approvals | The tool reopens both. Show the card again |
| Several cards at once | One card per turn, unless the person asks for a batch |
| Editing `.vibra/sound-needs.json` by hand | Every change goes through `apply` |
| Dropping the person's words | Pass `words` on every op |
| Offering to install after an approval | Approval records demand. Installing is a separate step |

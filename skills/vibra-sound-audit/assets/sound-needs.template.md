<!-- The needs tool (scripts/needs.mjs) writes .vibra/sound-needs.md in this shape from .vibra/sound-needs.json. Fill it in by hand only when Node.js can't run. Keep every heading and its order, replace every [bracketed] value, drop sections that would be empty, and drop this comment. No catalog Event names, sound systems, links or files. -->
# Sound and haptic needs: [App name]

Record: `.vibra/sound-needs.json` (version 1) · Updated [YYYY-MM-DD]
Stack: [stack] · Platforms: [platforms]
Review: [n] of [n] moments decided · [n] for later · [n] to review

This is a list of what the app needs, in plain words. It names no catalog sounds and links to no files. Approving a need says "I want this feedback at this moment". It installs nothing.

**What the app is for:** [one sentence from `.vibra/business.md`]
**How it should feel:** [feel words] (from [source])

## What should the sound team make?

### Approved: [n] needs to make

| Need | What it tells the person | Sound | Haptic | Used in | From |
|---|---|---|---|---|---|
| **[Quiet confirmation]** | [What you just did was kept.] _[One sentence: how it differs from similar needs.]_ | [A short, quiet acknowledgment.] (approved in [n] of [n]) | [One light tap.] (approved in [n] of [n]) | [n] places | [Vibra suggested / You asked: “their words” / Vibra suggested, you changed it] |

### Suggestions not approved yet: [n]

These are still suggestions. Nobody has asked for them.

| Need | What it tells the person | Sound | Haptic | Used in | From |
|---|---|---|---|---|---|
| **[Export ready]** | [...] | [...] | [— for none] | [n] places | Vibra suggested |

### Declined: kept silent everywhere

- **[Need]**: [what it would tell the person]. [From].

## Where would each sound or haptic be used?

### [Need name]

| Moment | When it fires | Sound | Haptic | Code |
|---|---|---|---|---|
| **[Draft saved]** | [When the draft is saved.] | [Approved / Kept silent / Later / Not reviewed / —] | [...] | `[file:line]` |
| **[First document published]** · you added this: “[their words]” | [...] | [...] | [...] | — |

## When one action causes several outcomes

Only one cue plays per gesture. The first in each order wins and the rest hold back.

- **[One check-in]**: [7-day streak] > [All done for today] > [Habit checked off]. [Why.] [You confirmed this. / Vibra's suggestion: confirm or change it in review.]

## Questions

- **Open:** [question] My guess, used for now: [guess]
- [Answered question] **[answer]**

## Left silent on purpose

Places the audit looked at and found need no cue.

| Place | Why | Code |
|---|---|---|
| [Typing in the editor] | [The keyboard is the feedback.] | `[file:line]` |

## Sound and haptics already in the app

- [what] (`[file:line]`)

## Next

[Review the rest with `/vibra:review`, or say "review my sound needs". Next up: **[title]**. / Every moment has a decision. The approved needs above are what the sound team should make.]

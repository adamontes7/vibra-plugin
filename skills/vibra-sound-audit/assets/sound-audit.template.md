<!-- The vibra-sound-audit skill fills this in and writes it to .vibra/sound-audit.md. Keep every heading and its order, replace every [bracketed] value, and drop this comment. Every link is an Event's auditionUrl from the Vibra engine or catalog: never a sound file, never a made-up URL. -->
# Sound audit: [App name]

Rubric version: [rubricVersion from validate]
Audited: [YYYY-MM-DD]
Stack: [stack] · Platforms: [platforms]
Plan: `.vibra/sound-plan.json`, status **[validated | approved]**
Standards check: passed, [n] warnings
Business context: `.vibra/business.md`, [confirmed by the person | not confirmed, headless run]

## What this business is for

[Two sentences from `.vibra/business.md`: what it does and for whom, the moment it exists for, and what must never happen. The picks below were judged against this.]

## Sound system

**[Name]** ([Descriptor · Descriptor · Descriptor]), [catalog entry](https://github.com/adamontes7/vibra-plugin/blob/main/catalog/README.md#[slug]). [One or two sentences: why it fits this business and the brand profile's descriptors ([brand descriptors], from `.vibra/brand.md`), and how many of the moments it can fill. Name the runner-up and why it lost.]

## Key moments

Each **Listen** link opens the Event's page in the Vibra Repository, where you can hear the sound and feel the haptic (free account).

| Moment | Location | Why it matters here | Decision | Sound | Link | Why this cue | Rules |
|---|---|---|---|---|---|---|---|
| [label] | `[file:line]` | [one phrase from the business file] | [sound / haptic / both], [strength] | [Event name] (`[evt-id]`) | [Listen]([auditionUrl]) | [one sentence] | [R-...] |
| [label] | `[file:line]` | [one phrase] | haptic, subtle | platform haptic | none | [one sentence] | [R-...] |

## Business sense check

[Every pick lowered or swapped because of the business, or "No changes: every pick fits what the business file says."]

| Moment | Engine's pick | Now | Because |
|---|---|---|---|
| [label] | [decision, Event name] | [haptic / silent / Event name] | Business: [the line from `.vibra/business.md` it broke] |

## Leave silent

| Place | Location | Reason |
|---|---|---|
| [label] | `[file:line]` | [one sentence] ([R-...]) |

## Platform caveats

- [For example: haptics won't play on iPhone web: Safari has no navigator.vibrate (R-PLATFORM-14).]

## Checks only a person can make

| Rule | Note |
|---|---|
| R-SYNC-09 Sync with visuals | [what to watch] |

## Warnings from the standards check

- [ruleId] [moment]: [message] ([what the plan does about it])

## Next step

[Approve the plan (all, some, or change picks). Once it is approved, run `vibra-sound-implement` to install it.]

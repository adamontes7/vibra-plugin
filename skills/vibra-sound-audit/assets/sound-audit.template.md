<!-- The vibra-sound-audit skill fills this in and writes it to .vibra/sound-audit.md. Keep every heading and its order, replace every [bracketed] value, and drop this comment. -->
# Sound audit: [App name]

Rubric version: [rubricVersion from validate_sound_plan]
Audited: [YYYY-MM-DD]
Stack: [stack] · Platforms: [platforms]
Plan: `.vibra/sound-plan.json`, status **[validated | approved]**
Standards check: passed, [n] warnings

## Sound system

**[Name]** ([Descriptor · Descriptor · Descriptor]). [One or two sentences: why it fits the brand profile's descriptors ([brand descriptors], from `.vibra/brand.md`), and how many of the moments it can fill. Name the runner-up and why it lost.]

## Moments

| Moment | Location | Decision | Event | Audition | Why | Rules |
|---|---|---|---|---|---|---|
| [label] | `[file:line]` | [sound / haptic / both], [strength] | [Event name] | [link] | [one sentence] | [R-...] |
| [label] | `[file:line]` | haptic, subtle | platform haptic | none | [one sentence] | [R-...] |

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

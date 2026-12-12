---
description: Audit this app's UX for sound and haptics, get a plan checked against Apple, Google and WCAG guidance, and approve it.
argument-hint: "[part of the app to focus on]"
---

Run the `vibra:vibra-sound-audit` skill on this project and follow it from its first step to the approval question.

What the person asked to focus on, if anything: $ARGUMENTS

For the inventory (step 3), I'm asking you to hand the code sweep to the `vibra:sound-auditor` subagent if it's available, so the file reading stays out of this conversation. Sweep inline only if it isn't.

An empty focus means the whole app. A focus narrows the inventory, never the checks: the plan still goes through `validate_sound_plan` before the person sees it, and the person still approves it.

---
description: Install an approved Vibra sound plan (.vibra/sound-plan.json): the playback kit, the Event files, the wiring and the sound and haptics setting.
argument-hint: "[path to the plan, default .vibra/sound-plan.json]"
---

Run the `vibra:vibra-sound-implement` skill on this project and follow it.

The plan to install: $ARGUMENTS

An empty path means `.vibra/sound-plan.json`. If there is no plan, or it isn't approved yet, run the `vibra:vibra-sound-audit` skill first instead; nothing is installed without an approved plan.

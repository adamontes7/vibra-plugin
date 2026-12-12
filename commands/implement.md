---
description: Install an approved Vibra sound plan (.vibra/sound-plan.json): the playback kit, the Event files, the wiring and the sound and haptics setting.
argument-hint: "[path to the plan, default .vibra/sound-plan.json]"
---

Read `${CLAUDE_PLUGIN_ROOT}/skills/vibra-sound-implement/SKILL.md` and follow it on this project, from its step 1. The person typed this command, so this is the person starting the install, as the skill requires. The Skill tool can't load this skill (it is set so only the person starts it), so read the file instead, and don't search the disk for other copies. The skill's helper script is at `${CLAUDE_PLUGIN_ROOT}/skills/vibra-sound-implement/scripts/fetch-verified.mjs`.

The plan to install: $ARGUMENTS

An empty path means `.vibra/sound-plan.json`. If there is no plan, or it isn't approved yet, run the `vibra:vibra-sound-audit` skill first instead; nothing is installed without an approved plan.

---
description: Install an approved Vibra sound plan (.vibra/sound-plan.json): the playback kit, the Event files, the wiring and the sound and haptics setting.
argument-hint: "[path to the plan, default .vibra/sound-plan.json]"
---

Read `${CLAUDE_PLUGIN_ROOT}/skills/vibra-sound-implement/SKILL.md` and follow it on this project, from its step 1. The person typed this command, so this is the person starting the install, as the skill requires. The Skill tool can't load this skill (it is set so only the person starts it), so read the file instead, and don't search the disk for other copies. The Vibra engine the skill runs is at `${CLAUDE_PLUGIN_ROOT}/skills/vibra-sound-audit/scripts/vibra.mjs`.

The plan to install: $ARGUMENTS

An empty path means `.vibra/sound-plan.json`. If there is no plan, or it isn't approved yet, stop: nothing is installed without an approved plan. Approved needs in `.vibra/sound-needs.json` are not a plan. They say what the person wants, not which files to install. Tell the person that building an installable plan from existing Vibra sounds is a separate step (`skills/vibra-sound-audit/references/asset-plan.md`), and offer to start it only if they ask.

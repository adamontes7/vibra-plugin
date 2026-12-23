---
description: Find where sound and haptics would help in this app. Vibra learns what your business is for, traces what really happens in the code, and describes each needed sound or haptic in plain words, when it fires and why. Then you review them one by one. No catalog, no files, no code changes.
argument-hint: "[part of the app to focus on]"
---

Run the `vibra:vibra-sound-audit` skill on this project and follow it from its first step (understanding the business) to the first review card.

What the person asked to focus on, if anything: $ARGUMENTS

For the code sweep (step 3), hand the work to the `vibra:sound-auditor` subagent if it's available, so the file reading stays out of this conversation. Sweep inline only if it isn't.

An empty focus means the whole app. A focus narrows the sweep, never the steps: the business questions still come first, every moment is saved to `.vibra/sound-needs.json` through the needs tool, and only the person approves. This audit names no catalog sounds, sound systems or links. To review later, the person runs `/vibra:review`.

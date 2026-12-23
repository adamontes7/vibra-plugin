# Fixture: SwiftUI app ("Steady")

A small habit tracker: a list of habits to check off, swipe to delete, an add sheet with a stepper and a toggle, a success sheet when every habit is done, and a history tab with a destructive reset. Written as a vibe coder would: `@Observable` store, everything in a few views, no tests.

- **App:** [`project/`](project/). The only folder the plugin under test may see. Locations are relative to it.
- **Shape:** a Swift package with one executable target, so it builds with `swift build` and opens in Xcode (File > Open > `Package.swift`) without a hand-written `.xcodeproj`. iOS 17 and macOS 14; only APIs available on both.
- **Run:** on a Mac with Xcode 15.3 or later: `cd project && swift build && swift run Steady` (macOS window), or open `Package.swift` in Xcode and run on an iOS 17 simulator.
- **Not yet built:** it was written on Windows, where Swift for Apple platforms can't build. It hasn't been compiled. See the PR.
- **Flows to try:** check off **Read 10 pages** (6-day streak → 7-day banner), check off everything (All done sheet), save a habit with no name, step the goal, swipe a habit away, History → Reset all progress.

Platform notes for the labels: iOS first. A native `Toggle`, `Picker`, `DatePicker` and the full-swipe delete already give the system's own feedback, so the labels avoid stacking a second cue on top (R-DEVICE-01). Haptics carry most moments; sound is for the two achievements and big removals.

Rule ids are the drafts in [`../schema/rules.draft.json`](../schema/rules.draft.json).

## Labelled moments (12)

| id | Decision | Role, strength | Why |
|---|---|---|---|
| `habit-done` | haptic (or both) | Brand Sounds · Success, subtle | The core reward, a few times a day; a light haptic synced with the check filling (R-SYNC-01, R-REPEAT-01). |
| `habit-undone` | silent (or haptic) | none | Correcting a mis-tap; never the success cue reversed (R-CONSIST-01). |
| `all-done-sheet` | both (or sound) | Brand Sounds · Celebration, medium | Once a day at most, with its own sheet: the daily hero moment. Replaces `habit-done`'s cue on that tap (R-REPEAT-01, R-DISCRIM-01). |
| `streak-milestone` | both (or sound) | Brand Sounds · Celebration, strong | Rarer than `all-done-sheet`, so the bigger celebration. If both fire on one tap, only this one plays (R-STRENGTH-01, R-DISCRIM-01). |
| `habit-delete` | both (or haptic, silent) | Interface Sounds · Dismiss, subtle | A requested removal that also drops a streak. The full-swipe threshold already ticks natively; don't add one there (R-DEVICE-01). |
| `reminder-toggle` | silent (or haptic) | none | A native Toggle behaves as the platform does; don't double it (R-DEVICE-01). |
| `goal-stepper` | haptic (or silent) | Interface Sounds · Tick, subtle | Stepping a value is the selection haptic's job, one tick per step; never a sound (R-SEMANTIC-01, R-REPEAT-01). |
| `icon-picker` | silent (or haptic) | none | A system picker; the choice shows in place (R-DEVICE-01). |
| `habit-name-missing` | haptic (or both) | Key Moments · Error, medium | Save refused; notification.error with the red caption (R-SEMANTIC-01, R-CHANNEL-01). |
| `habit-saved` | haptic (or both) | Brand Sounds · Success, subtle | notification.success as the sheet dismisses; different from `habit-done` (R-SYNC-01, R-CONSIST-01). |
| `reset-confirm-open` | haptic (or silent) | Key Moments · Warning, subtle | A destructive choice asks for a second thought; notification.warning (R-SEMANTIC-01, R-ALARM-01). |
| `progress-reset` | both (or haptic) | Interface Sounds · Dismiss, medium | The biggest irreversible removal: stronger than `habit-delete` (R-STRENGTH-01). |

## Must stay silent (9)

| id | Kind | Why |
|---|---|---|
| `habit-name-typing` | keystroke | The system keyboard follows the person's settings (R-DEVICE-01). |
| `tab-switch` | tab-switch | Navigation between peers (R-EARN-01). |
| `reminder-time-wheel` | system-owned | The wheel owns its detents; an app cue doubles them (R-DEVICE-01, R-BUZZ-01). |
| `history-scroll` | scroll | Continuous gesture (R-EARN-01). |
| `add-sheet-open` | navigation | The sheet sliding up is the feedback (R-EARN-01). |
| `add-sheet-cancel` | dismiss | Nothing happened (R-EARN-01). |
| `all-done-dismiss` | dismiss | The celebration already played (R-REPEAT-01). |
| `milestone-close` | dismiss | Dismissing is not an outcome (R-EARN-01). |
| `reset-cancel` | dismiss | Nothing happened (R-EARN-01). |

## Discovery key

[`needs.expected.json`](needs.expected.json) labels what a needs audit (`/vibra:audit` since 0.5.0) should capture beyond each moment:

- **One check-in, several outcomes.** `HabitStore.toggleDone` can set `milestoneHabit` and `showAllDoneSheet` on the same tap. Only one cue plays, in this order: `streak-milestone` > `all-done-sheet` > `habit-done`.
- **Different needs, same family:** `habit-done` and `habit-saved` (daily progress against a setup change), `all-done-sheet` and `streak-milestone` (two sizes of celebration), and `habit-delete` and `progress-reset` (one item against everything).

## Brands

| Folder | Brand | Expected sound system | Why |
|---|---|---|---|
| [`brand-a/`](brand-a/) | Dusk, evening wind-down habits | Organic / Natural (Organic · Grounded · Calm) | Used in bed beside a sleeping partner; nothing bright or sudden. |
| [`brand-b/`](brand-b/) | Orbit, space-themed habits for kids | Futuristic Sci-Fi (Synthetic · Glitchy · Cosmic), Casual & Bubbly acceptable | Space exploration, twinkly, floaty springs. |

The moments stay the same for both brands.

## Review

Labels drafted 2026-12-12. Review by Mike Forst (D5) is **pending**.

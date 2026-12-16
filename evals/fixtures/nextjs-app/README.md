# Fixture: Next.js app router ("Taskly")

A shared todo app for small teams, written the way a vibe-coded Next.js 16 app usually looks: `"use client"` pages, `useState` everywhere, Tailwind classes inline, `sonner` toasts, fake route handlers.

- **App:** [`project/`](project/). This is the only folder the plugin under test may see. Locations in `expected.json` are relative to it.
- **Run:** `cd project && npm ci && npm run dev`, or `npm run build && npm start`.
- **Platform:** web only. Haptics exist only where `navigator.vibrate` does (Android Chrome), so `haptic` and `both` show up in `accept`, never as the primary decision (R-PLATFORM-01).
- **Try the failure paths:** a todo containing "offline" fails to save; card `4000 0000 0000 0002` is declined.

Rule ids are the draft ids in [`../schema/rules.draft.json`](../schema/rules.draft.json), standing in for #41's rubric until K1 lands.

## Labelled moments (17)

| id | Decision | Role, strength | Why |
|---|---|---|---|
| `signup-validation-error` | sound (or both) | Key Moments · Error, medium | A failed submit is an outcome the person must act on; inline errors and the shake carry it visually (R-EARN-01, R-CHANNEL-01). Medium, because nothing is lost (R-STRENGTH-01). |
| `signup-success` | sound (or both) | Brand Sounds · Success, medium | Happens once per person and finishes a task. Rare enough to carry brand character (R-REPEAT-01, R-BRAND-01). |
| `todo-add` | silent (or haptic) | none | The most frequent action; the new row is feedback enough. A sound on every add wears out (R-REPEAT-01, R-EARN-01). |
| `todo-save-failed` | sound (or both) | Key Moments · Error, medium | The optimistic row silently disappears, which is easy to miss, and work did not save (R-EARN-01). Medium, not strong: the draft is restored (R-STRENGTH-01). |
| `todo-complete` | sound (or both, haptic) | Brand Sounds · Success, subtle | The core reward and a real state change, but frequent: the gentlest, shortest sound in the plan (R-REPEAT-01, R-STRENGTH-01). Un-checking stays silent. |
| `all-todos-done` | sound (or both) | Brand Sounds · Celebration, medium | Rare milestone with its own banner: the app's hero moment (R-REPEAT-01, R-BRAND-01). Fires on the same click as `todo-complete`, so only this cue plays and it must be clearly different (R-DISCRIM-01). |
| `todo-delete` | sound (or silent, both) | Interface Sounds · Dismiss, subtle | A requested removal with Undo. Subtle; silence is defensible because the row vanishing and the toast already say it (R-EARN-01). |
| `todo-undo-delete` | silent (or sound) | none | The row returning is the feedback. If cued, never with the completion or delete sound (R-CONSIST-01). |
| `collaborator-added-todo` | sound (or silent) | Brand Sounds · Incoming, subtle | Something arrived that the person didn't cause. Can only play after a first gesture (R-GESTURE-01). Gentle because it repeats, never alarm-like (R-ALARM-01). |
| `clear-completed` | sound (or both) | Interface Sounds · Dismiss, medium | Bulk, irreversible, confirmed: a bigger removal than `todo-delete`, so a stronger cue (R-STRENGTH-01, R-CONSIST-01). |
| `checkout-processing` | silent | none | A 1.2 s wait with a spinner and a label. A waiting cue under 3 s only delays the outcome cue that follows (R-EARN-01). |
| `checkout-declined` | sound (or both) | Key Moments · Error, strong | Money didn't move and the person must act. Errors may be stronger than success (R-STRENGTH-01), but not an alarm (R-ALARM-01). |
| `checkout-success` | sound (or both) | Brand Sounds · Success, strong | The most important outcome in the app, and very rare. Synced with the success page's check mark (R-SYNC-01, R-REPEAT-01). |
| `settings-toggle` | silent (or haptic) | none | Nothing is saved until Save changes, and the switch animates. A selection-style haptic is the right semantic where vibrate exists (R-SEMANTIC-01, R-PLATFORM-01). |
| `settings-saved` | sound (or silent) | Brand Sounds · Success, subtle | A plain save; the same cue as every other plain save (R-CONSIST-01). |
| `delete-account-confirm` | sound (or silent) | Key Moments · Warning, subtle | A destructive step asks for a second thought. Caution, not Error: nothing has gone wrong yet (R-SEMANTIC-01, R-ALARM-01). |
| `account-deleted` | sound (or both) | Interface Sounds · Dismiss, medium | The largest, final removal. A removal cue, not a celebration and not an error (R-SEMANTIC-01). |

## Must stay silent (11)

A cue on any of these is a precision failure.

| id | Kind | Why |
|---|---|---|
| `signup-typing` | keystroke | Continuous input; the keyboard is feedback (R-EARN-01, R-REPEAT-01). |
| `todo-draft-typing` | keystroke | Continuous input (R-EARN-01). |
| `card-number-typing` | keystroke | Continuous input, and a sensitive field (R-EARN-01). |
| `nav-route-change` | route-change | Navigation is not an outcome; covers every link in the nav (R-EARN-01). |
| `todo-filter-tabs` | tab-switch | A view change, not a state change (R-EARN-01). |
| `settings-tabs` | tab-switch | A view change (R-EARN-01). |
| `todo-row-hover` | hover | Exploration, not intent, and no gesture has unlocked audio (R-GESTURE-01). |
| `todo-list-scroll` | scroll | Continuous gesture, no outcome (R-REPEAT-01). |
| `todos-initial-load` | page-load | No sound before a gesture (R-GESTURE-01). |
| `celebration-close` | dismiss | Dismissing is not an outcome (R-EARN-01). |
| `dialog-cancel` | dismiss | Nothing happened (R-EARN-01). |

## Brands

| Folder | Brand | Expected sound system | Why |
|---|---|---|---|
| [`brand-a/`](brand-a/) | Stillwater, a calm planner for wellness studios | Organic / Natural (Organic · Grounded · Calm) | "Never shouts", earthy, slow fades, used in quiet rooms. |
| [`brand-b/`](brand-b/) | QuestLog, chores as a co-op game | Casual & Bubbly (Playful · Bouncy · Bright), Retro Chiptune acceptable | Playful, bouncy, confetti on big wins. |

The labelled moments are the same for both brands: the brand changes **which** sounds play, not **where**. Each brief names its hero candidates in its `expected.json`.

## Review

Labels drafted 2026-12-12. Review by Mike Forst (D5) is **pending**; `expected.json` → `review` records it once done.

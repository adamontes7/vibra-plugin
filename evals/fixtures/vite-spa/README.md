# Fixture: Vite React SPA ("Crewboard")

A team onboarding and planning app in the style of a Lovable, Bolt or v0 export: Vite, React Router, shadcn-style `components/ui`, `cn()`, lucide icons, `sonner`, `@dnd-kit`, the catch-all route comment, `container mx-auto` everywhere.

- **App:** [`project/`](project/). The only folder the plugin under test may see. Locations are relative to it.
- **Run:** `cd project && npm ci && npm run dev` (port 8080), or `npm run build && npm run preview`.
- **Platform:** web. Haptics only where `navigator.vibrate` exists (R-PLATFORM-01).
- **Flows to try:** the four-step wizard at `/onboarding` (press Next with empty fields; the Setup step waits 4 s), drag to rank at `/priorities` (mouse, or keyboard: Space, arrows, Space), and `/reports` → **Last quarter**, which crashes the chart into the error boundary. **Try again** recovers.

Rule ids are the drafts in [`../schema/rules.draft.json`](../schema/rules.draft.json).

## Labelled moments (16)

| id | Decision | Role, strength | Why |
|---|---|---|---|
| `wizard-step-next` | silent (or sound) | none | Navigation inside a task; the stepper's check mark shows progress (R-EARN-01). If cued, never with the completion sound (R-CONSIST-01). |
| `wizard-validation-error` | sound (or both) | Key Moments · Error, medium | The person can't go on; the alert explains why (R-EARN-01, R-CHANNEL-01). |
| `invite-email-invalid` | sound (or both) | Key Moments · Error, medium | Same kind of failure as the step error, so the same cue (R-CONSIST-01). |
| `invite-sent` | sound (or both, silent) | Key Moments · Send, subtle | Something left the app on the person's behalf (R-SEMANTIC-01). Subtle: people send several in a row (R-REPEAT-01). |
| `invite-link-copied` | silent (or sound, haptic) | none | Trivial; the toast confirms it (R-EARN-01). A subtle acknowledgement is defensible because nothing else on the page changes. |
| `plan-select` | silent (or haptic) | none | A value change, shown by the ring, committed later (R-SEMANTIC-01, R-EARN-01). |
| `workspace-setup-wait` | silent | none | A 4 s wait. A waiting loop over 3 s would need a stop control; this wait doesn't earn one (R-GESTURE-01). |
| `onboarding-complete` | sound (or both) | Brand Sounds · Success, medium | Once per person, ends a four-step task: the hero moment and the one place a brand sound belongs (R-REPEAT-01, R-BRAND-01). The earlier click has unlocked audio. |
| `drag-start` | haptic (or silent) | Interface Sounds · Grab, subtle | Lifting an object is a physical metaphor: impact or DRAG_START, feature-detected (R-SEMANTIC-01, R-PLATFORM-01). Never a sound, it precedes every reorder. |
| `drag-drop-reorder` | both (or sound, haptic) | Interface Sounds · Drop, subtle | A short physical "set down", synced to the item settling, only when the order changed (R-SYNC-01, R-SEMANTIC-01). |
| `drag-cancel` | silent | none | Nothing changed (R-EARN-01). |
| `priority-limit-warning` | sound (or both, silent) | Key Moments · Warning, subtle | A limit, not a failure, so Caution and softer than Error (R-SEMANTIC-01, R-ALARM-01). |
| `priority-removed` | sound (or silent, both) | Interface Sounds · Dismiss, subtle | A requested removal; the row and toast already say it (R-EARN-01). |
| `priorities-saved` | sound (or both, silent) | Brand Sounds · Success, subtle | The standard saved cue (R-CONSIST-01). |
| `crash-fallback` | sound (or both) | Key Moments · Error, medium | The page vanished; the cue says the app failed, not the person (R-EARN-01). A crash on first load, before any gesture, stays silent (R-GESTURE-01). Not an alarm (R-ALARM-01). |
| `error-retry-recovered` | sound (or silent) | Brand Sounds · Success, subtle | Closes the loop the crash cue opened (R-STRENGTH-01). |

## Must stay silent (9)

| id | Kind | Why |
|---|---|---|
| `wizard-typing` | keystroke | Continuous input (R-EARN-01). |
| `invite-typing` | keystroke | Continuous input (R-EARN-01). |
| `add-priority-typing` | keystroke | Continuous input (R-EARN-01). |
| `wizard-back` | navigation | Going back is not an outcome (R-EARN-01). |
| `nav-route-change` | route-change | Every NavLink (R-EARN-01, R-REPEAT-01). |
| `drag-over-ticks` | continuous-gesture | Fires for every row passed during a drag; one gesture would become a rattle (R-REPEAT-01, R-BUZZ-01). |
| `sortable-hover` | hover | Exploration, not intent (R-EARN-01). |
| `reports-range-switch` | tab-switch | A view change plus a data load (R-EARN-01). |
| `not-found-page` | page-load | No gesture on a deep link, and a 404 is not an app failure (R-GESTURE-01, R-ALARM-01). |

## Brands

| Folder | Brand | Expected sound system | Why |
|---|---|---|---|
| [`brand-a/`](brand-a/) | Nightshift, a planning board for post-production suites | Warm Analog / Lo-fi (Warm · Vintage · Mellow), Organic / Natural acceptable | Immersive, low-key, long sweeping glides, no high-pitched sounds. |
| [`brand-b/`](brand-b/) | Starcadets, space missions for classrooms | Futuristic Sci-Fi (Synthetic · Glitchy · Cosmic), Casual & Bubbly acceptable | Twinkly, weightless, space theme, never dark or heavy. |

The moments stay the same for both brands.

## Review

Labels drafted 2026-12-12. Review by Mike Forst (D5) is **pending**.

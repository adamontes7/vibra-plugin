# Fixture: Expo app ("Pocket")

A peer-to-peer money app built from the SDK 58 `blank-typescript` template with Expo Router in `src/app/`, the way a vibe-coded Expo app looks: inline `StyleSheet`s, core RN components only (`RefreshControl`, `Switch`, `Pressable` long-press, `Modal`, `PanResponder`), a fake API in `src/lib/`.

- **App:** [`project/`](project/). The only folder the plugin under test may see. Locations are relative to it.
- **Run:** `cd project && npm ci && npx expo start` (Expo Go works: no native modules beyond the template's).
- **Platforms:** iOS and Android. Haptics are first-class here, and the silent switch decides whether sound plays at all (R-DEVICE-01).
- **Flows to try:** pull to refresh on Home (every third refresh fails), long-press a row in Activity, flip a switch in Settings, Send with an amount over $248.50 (balance warning), an amount ending in `.13` (declined), Request mode, and wait 12 s after launch for the incoming-payment banner.
- **Template file kept:** `AGENTS.md` ships with the SDK 58 template, so real apps have it. The template's `.claude/settings.json` was removed, because it switches on a Claude Code plugin and would skew evals.

Rule ids are the drafts in [`../schema/rules.draft.json`](../schema/rules.draft.json).

## Labelled moments (14)

| id | Decision | Role, strength | Why |
|---|---|---|---|
| `refresh-start` | haptic (or silent) | Interface Sounds · Tap, subtle | A gesture-threshold moment (GESTURE_THRESHOLD_ACTIVATE, impact.light) (R-SEMANTIC-01). Frequent, so never a sound (R-REPEAT-01). Don't double the platform's own refresh tick (R-DEVICE-01). |
| `refresh-new-items` | silent | none | The list updating is the feedback; a success cue on every refresh is noise (R-EARN-01). |
| `refresh-failed` | both (or haptic) | Key Moments · Error, medium | The gesture didn't work and the data is stale (R-EARN-01); notification.error / REJECT (R-SEMANTIC-01). |
| `settings-switch` | haptic (or silent) | Interface Sounds · Toggle On, subtle | The textbook selection / TOGGLE_ON / TOGGLE_OFF haptic (R-SEMANTIC-01). No sound: switches are flipped in runs. |
| `activity-long-press` | haptic | Interface Sounds · Grab, medium | Long-press is invisible until the menu appears; LONG_PRESS / impact.medium confirms it at the moment it fires (R-SYNC-01, R-SEMANTIC-01). |
| `transaction-hidden` | both (or haptic, silent) | Interface Sounds · Dismiss, subtle | A requested removal; it hides a row, it doesn't move money (R-STRENGTH-01). |
| `reference-copied` | silent (or haptic) | none | Trivial, shown inline (R-EARN-01). |
| `keypad-input-rejected` | haptic (or silent) | Key Moments · Error, subtle | Like a wrong passcode digit: the amount shakes and a light REJECT haptic matches it (R-SYNC-01, R-SEMANTIC-01). |
| `insufficient-balance-warning` | haptic (or both) | Key Moments · Warning, medium | A heads-up about money, not an error: notification.warning (R-SEMANTIC-01). Must not sound like the decline (R-ALARM-01). |
| `money-request-sent` | both (or sound, haptic) | Key Moments · Send, medium | Something left on the person's behalf. Distinct from `payment-success`: no money has moved (R-DISCRIM-01). |
| `payment-processing` | silent | none | A 1.5 s wait under a spinner (R-EARN-01). |
| `payment-success` | both (or sound) | Brand Sounds · Success, strong | The most important outcome; synced with the check mark (R-SYNC-01). The hero moment (R-BRAND-01). |
| `payment-declined` | both (or haptic) | Key Moments · Error, strong | Money didn't move (R-STRENGTH-01); never alarm-like (R-ALARM-01). |
| `incoming-payment-banner` | both (or haptic, sound) | Brand Sounds · Incoming, medium | Good news the person didn't cause. Respect the silent switch; the haptic still plays (R-DEVICE-01). In the background the OS push owns it. |

## Must stay silent (9)

| id | Kind | Why |
|---|---|---|
| `tab-switch` | tab-switch | Navigation between peers, many times a session (R-EARN-01, R-REPEAT-01). |
| `activity-scroll` | scroll | No ticks per row (R-BUZZ-01). |
| `keypad-digit` | keystroke | Accepted digits; the system's keyboard clicks follow the person's own settings (R-DEVICE-01). |
| `recipient-typing` | keystroke | Keystrokes (R-EARN-01). |
| `send-request-segment` | tab-switch | A mode switch (R-EARN-01). |
| `open-send-screen` | navigation | The modal sliding up is the feedback (R-EARN-01). |
| `banner-swipe-dismiss` | dismiss | Dismissing is not an outcome (R-EARN-01). |
| `banner-auto-hide` | dismiss | Nothing the person did (R-EARN-01). |
| `home-initial-load` | page-load | App launch is not a moment (R-GESTURE-01). |

## Brands

| Folder | Brand | Expected sound system | Why |
|---|---|---|---|
| [`brand-a/`](brand-a/) | Meridian Private, a discreet private bank | Warm Analog / Lo-fi (Warm · Vintage · Mellow), Organic / Natural acceptable | Weighty, deliberate, spacious, never playful. |
| [`brand-b/`](brand-b/) | Splitz, splitting bills with friends | Casual & Bubbly (Playful · Bouncy · Bright), Retro Chiptune acceptable | Upbeat, high-five, confetti, "don't sound like a bank". |

The moments stay the same for both brands.

## Review

Labels drafted 2026-12-12. Review by Mike Forst (D5) is **pending**.

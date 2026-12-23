# Moment patterns

Where to look for moments, per stack, and how to trace what really happens at each one. The discovery audit (`SKILL.md`) and the `sound-auditor` subagent use all of it; the asset plan (`asset-plan.md`) also uses the classification table at the end. A pattern is a place to **read**, not a moment by itself. Open the code around each hit and ask: what changes for the person here, how often does it happen, and what does the screen already show?

A moment's `location` depends on its trigger:
- **Outcome:** the line where the result is handled: the `onSuccess` body, the `catch`, or the `setState` that shows the result. Not the line that starts the request.
- **User action:** the line in the view where the gesture is handled: the button action, `onCheckedChange`, `.onDelete`, `onDragEnd`. Not the store or model method it calls.
- **System:** the line where the app starts it.

## What counts as a moment

Moments are **outcomes, state changes and things that need attention** (R-EARN-05):
- a submit that succeeded or failed;
- a save, a send, a delete, an undo;
- a payment that went through or was declined;
- a validation error that blocks the person;
- a crash fallback, and recovery from it;
- something arriving that the person didn't start (a message, a payment, a teammate's edit);
- a drag picked up and dropped;
- a long-press that opens something;
- pull-to-refresh starting, and failing;
- onboarding finished, a streak or milestone, the list cleared;
- a mode or session starting and stopping (recording, mic, going live);
- a like or favorite, and a blocked action (a disabled button pressed, a locked item).

## Tracing what really happened

A moment is where something **became true** for someone, not where code was called. Follow each interaction from the UI action, through the state change or service response, to what the person sees, and put the moment where the outcome is known.

| Case | How to tell | Where the moment goes |
|---|---|---|
| Queued, not done | `202`, a returned job id, `status: "pending"` or `"queued"`, "we'll email you", a background job enqueue (`queue.add`, `enqueue`, `BackgroundTasks`) | Where completion arrives: the poll result, webhook handler, push or socket event, `status === "done"`. If the app never learns that it finished, note it and ask |
| Optimistic update | state set before `await`, `onMutate`, `optimisticResponse`, `useOptimistic` | With what the person sees. The rollback (`onError` restoring the old state) is its own moment |
| Retries | `retry:` options, backoff loops, `retryWhen`, a "Retrying…" label | On the final outcome only. Note whether a failure recovers by itself or blocks someone |
| Batches | bulk actions, select all, `Promise.all` over items, imports | One moment for the batch's outcome, with its partial-failure branch |
| One gesture, several outcomes | one handler that can set several result flags (item done, list complete, streak reached, level up) | One moment per outcome, plus a **coincidence**: the gesture and its moments, rarest and most meaningful first. Only one cue plays |
| The action confirms itself | Play starting audio or video, a camera shutter, recording starting with a visible timer, a native control's own feedback, a full page load | No moment: the action's own result is the feedback. List it under Leave silent |
| Nothing visible | the outcome changes nothing on screen | Still a moment, with "add a visual first" in `existing`. A cue must never be the only signal |

For each moment, record who needs the feedback, what became true, when the cue would fire (one plain sentence), the exact code condition, what already happens there, and `evidence` lines with an **anchor**: text on that line, so the reference survives the code moving.

## Never moments: list these under "Leave silent"

These go straight into the **Leave silent** list with the reason. They are never moments.

| Place | Typical code | Reason |
|---|---|---|
| Keystrokes in text fields | `onChange` on `<input>`, `TextInput onChangeText`, `TextField` bindings | The system keyboard already gives feedback (R-EARN-05) |
| Scrolling and list motion | `onScroll`, `ScrollView`, `FlatList`, `List`, `LazyColumn` | Constant motion with nothing to announce (R-EARN-05) |
| Hover and focus | `onMouseEnter`, `:hover`, `onFocus` | No outcome (R-EARN-05) |
| Cancel | a dialog's Cancel, backing out of a flow | Backing out is not an outcome (R-EARN-05) |
| Page and data loads | `useEffect` fetch on mount, `loading.tsx`, skeletons, `.task {}` | Every visit (R-EARN-05, R-GESTURE-04) |
| Native keyboards and wheels | the system keyboard, `DatePicker(.wheel)`, `UIPickerView` wheels, time pickers | The platform already plays its own ticks (R-SEMANTIC-07, R-EARN-05) |

## Interface moments: silent unless the brand turns interface sounds on

Interface sounds are taps, ticks, toggles on and off, layers opening and closing, and going forward and back. They are heard hundreds of times a session, so they stay off unless `.vibra/brand.md` says `Interface sounds: on` (R-EARN-05). With them off, a switch, stepper or slider can still be a moment for a light haptic alone.

| Place | Typical code | Interface sounds off (the default) | Interface sounds on |
|---|---|---|---|
| Route changes and nav links | `<Link>`, `NavLink`, `router.push` for plain navigation, `router.back()`, stack push and pop | Leave silent: the new screen is the feedback | `forward` (deeper) or `back` (returning) |
| Tab, segment and filter switches | `Tabs`, `SegmentedControl`, filter pills, `Picker(.segmented)` | Leave silent: frequent, reversible view changes | `forward`, subtle, only for a real change of place; a filter stays silent |
| Opening and closing a layer | a button that only presents a sheet, modal, menu or tooltip; sheet dismiss, banner close, swipe-to-dismiss a sheet | Leave silent: the new view is the feedback | `open` and `close` |
| Switches | `Switch`, `Toggle`, `onCheckedChange` | A custom switch: a moment for a light haptic at most. A native one already gives the platform's feedback: leave it silent | a subtle sound with the haptic |
| Steppers, sliders, value pickers | `Stepper`, `Slider`, custom pickers | A light selection haptic per step at most, never a sound | a subtle tick, with the haptic |
| Plain presses | a button with no outcome of its own, a key on a custom keypad | A moment only if the press itself matters (a custom keypad); else not a moment | a subtle tap sound |

A segmented control that switches views is a tab switch.

A **running state** (a spinner, a "processing" screen, a sync badge, a setup wait) gets no cue of its own, however rarely it appears: its frequency is `continuous`. The outcome the wait ends in (the payment going through, setup done) is the moment.

## React, Next.js, Vite (web)

| Look for | Moment it usually marks |
|---|---|
| `onSubmit`, `handleSubmit(`, `<form action=`, server actions (`"use server"`, `useActionState`, `useFormState`) | submit: then find the success and error branches |
| `useMutation({ onSuccess, onError })`, `mutate(`, `.then(` / `catch` after `fetch(` with POST/PUT/DELETE | save, send, delete outcomes, and their failures |
| `toast(`, `toast.success(`, `toast.error(`, `sonner`, `react-hot-toast`, `useToast()` | the outcome the toast announces. The toast is the visual, so `hasVisual: true` |
| `window.location.assign(`, `window.location.href =`, `location.replace(`, `location.reload(` | a full page load: the moment just before it gets `pageLoadFollows: true` |
| "Cancel plan", "Cancel subscription", "Downgrade", "Delete account", "Leave team", "Unsubscribe", billing portal `cancel` calls | a loss: the confirmed outcome gets `loss: true` |
| Inline errors: `setError(`, `formState.errors`, `zod` `safeParse` failing, `aria-invalid`, `role="alert"` | validation error. The inline message is the visual |
| `ErrorBoundary`, `componentDidCatch`, `error.tsx`, `global-error.tsx`, `resetErrorBoundary`, `reset()` | crash fallback (`error-retry`, system), and recovery after Retry |
| `Switch`, `Checkbox`, `onCheckedChange`, `<input type="checkbox">` | toggle: a checkbox that completes an item is the item's outcome (`success`), not a toggle |
| `AlertDialog`, `confirm(`, "Are you sure", destructive buttons | delete confirm: the confirmed delete is the moment, the dialog opening is a `tap` |
| Undo: `toast(..., { action: { label: "Undo" } })`, `restore`, `undo` | undo |
| Stripe and payments: `stripe.confirmPayment`, `redirectToCheckout`, `/success` pages, `payment_intent.status`, `declined` | payment: success, declined, processing (`loading`) |
| `navigator.clipboard.writeText` | copy: usually a plain `tap` with a "Copied" label |
| `@dnd-kit` `onDragStart` / `onDragEnd` / `onDragCancel`, `react-beautiful-dnd`, HTML5 `draggable` | drag start (`grab`), drop (`drop`), cancel. `onDragOver` ticks are never moments |
| WebSocket / SSE / polling / `useSWR` refresh / Supabase `on('postgres_changes')` / Pusher / Liveblocks | arrival: something the person didn't start |
| `Notification(`, in-app banners | notification, arrival |
| Wizard last step, `onboarding` state set to done, `router.push("/dashboard")` after setup | `onboarding-done` |
| "All done", empty-after-completion states, confetti, streaks, badges | `celebration`, which is hero tier and rare |
| Like, heart, favorite, wishlist buttons | `positive-reaction` |
| Recording, mic, "go live", connect and disconnect | `engage` and `disengage` |
| A disabled button's click handler, a paywall or lock check that refuses | `blocked` |

**Existing feedback:** `new Audio(`, `AudioContext`, `howler`, `use-sound`, `navigator.vibrate(`. Report it in the summary, and note where it breaks a rule.

## Expo and React Native

| Look for | Moment it usually marks |
|---|---|
| `RefreshControl onRefresh`, `refreshing` | refresh start (`user action`), new items, failure |
| `onLongPress`, `delayLongPress` | long-press |
| `Switch onValueChange` | toggle. A native `Switch` already plays its own feedback |
| `Alert.alert(` with a destructive button | delete or reset confirm |
| `Swipeable`, `react-native-gesture-handler` swipe actions | swipe delete or hide |
| `expo-notifications` listeners, `addNotificationReceivedListener`, in-app banner components | arrival or notification |
| Payment flows: `confirmPayment`, "processing" screens, result screens | payment |
| Keypads and steppers: a digit rejected, a limit hit | `value-change` outcome. Accepted digits are never moments |
| `router.back()` / `router.replace()` after a send or confirm | the send or confirm outcome on the line before |

**Existing feedback:** `expo-haptics` (`Haptics.impactAsync`, `notificationAsync`, `selectionAsync`), `Vibration.vibrate`, `expo-av` / `expo-audio`, `react-native-sound`.

## SwiftUI and UIKit

| Look for | Moment it usually marks |
|---|---|
| `Button(action:)` bodies that mutate a store | the outcome the mutation causes |
| `.onDelete`, `.swipeActions`, `role: .destructive` | delete |
| `Toggle`, `Stepper`, `Picker`, `DatePicker` | toggle and `value-change`. System controls play their own feedback |
| `.alert(`, `.confirmationDialog(` | confirm open (`tap`) and the confirmed action |
| `.sheet(isPresented:)` driven by a success flag, `withAnimation` on a completion | `celebration` (rare milestones) or `success` (a job finished) |
| `.refreshable` | refresh |
| `.onMove`, `.draggable`, `.dropDestination` | drag and drop |
| `UNUserNotificationCenter`, in-app banners | arrival |
| Validation guards (`guard !name.isEmpty else { showError = true }`) | validation error |

**Existing feedback:** `.sensoryFeedback(`, `UIImpactFeedbackGenerator`, `UINotificationFeedbackGenerator`, `UISelectionFeedbackGenerator`, `CHHapticEngine`, `AVAudioPlayer`, `AudioServicesPlaySystemSound`.

**Platforms:** a SwiftUI app with a macOS target still plans for `ios` only. The plan's platforms are `ios`, `android` and `web`. Name the Mac in the caveats: no haptics outside a Force Touch trackpad.

## Jetpack Compose and Android Views

| Look for | Moment it usually marks |
|---|---|
| `Switch(onCheckedChange =`, `Checkbox(onCheckedChange =` | toggle |
| `SnackbarHostState.showSnackbar(`, `Toast.makeText(` | the outcome the message announces |
| `pullRefresh`, `PullToRefreshBox`, `SwipeRefreshLayout` | refresh |
| `combinedClickable(onLongClick =`, `setOnLongClickListener` | long-press |
| `AlertDialog(` with a confirm button | delete or reset confirm |
| `LaunchedEffect(uiState)` reacting to `Success` / `Error` states, `Result.onSuccess` / `onFailure` | outcomes |
| `SwipeToDismissBox`, `ItemTouchHelper` | swipe delete, drag reorder |
| FCM `onMessageReceived`, in-app banners | arrival |

**Existing feedback:** `performHapticFeedback(`, `HapticFeedbackConstants`, `LocalHapticFeedback`, `Vibrator`, `VibrationEffect`, `SoundPool`, `MediaPlayer`.

## Classifying a moment

Discovery needs `frequency` and `importance` from this table. The asset plan (`asset-plan.md`) uses every field, because its engine takes them as input.

| Field | How to decide |
|---|---|
| `trigger` | `user action`: the person's own gesture, felt at the moment of the gesture. `outcome`: a result that comes back (success, failure, declined). `system`: the app starts it (arrivals, crash fallback, background work) |
| `frequency` | `continuous`: runs rather than fires (spinner, loop). `frequent`: many times a session (checking items, keypad, refresh). `occasional`: a few times a session (send, save settings, invite). `rare`: once a session or less (payment, onboarding done, account deleted, streak) |
| `importance` | `high`: money, data loss, a blocking error, or something the person must notice now. `medium`: an outcome the person should notice. `low`: a cosmetic or reversible change |
| `hasVisual` | `true` only when the code at or near the line changes the screen for this moment (toast, inline error, state change, new screen). `false` if nothing visible happens. The engine then leaves it silent (R-CHANNEL-01), and the report says to add a visual first |
| `momentType` | one of: tap, toggle, submit, send, save, delete, undo, payment, purchase, drag, drop, long-press, swipe, refresh, scroll-tick, value-change, notification, message, arrival, onboarding-done, achievement, error-retry, loading, idle, launch, like, open, close, navigate, mode-change, blocked |
| `role` | one of the brief's roles (the table in SKILL.md step 4): identity, celebration, incoming, success, positive-reaction, send, error, urgent-loop, soft-notification, warning, engage, disengage, processing-loop, dismiss, open, close, forward, back, toggle-on, toggle-off, grab, drop, blocked, tap, tick. Use `null` when the moment says nothing |
| `pageLoadFollows` | `true` when a **full page load** follows the moment at once, so the page that would play the cue is torn down: `window.location.assign(`, `window.location.href =`, `location.replace(`, `location.reload(`, a plain `<form action>` post or a server route that answers with a redirect, a native app restart. Read past the success line to the next navigation. A client-side route change (`router.push`, `<Link>`, a Next.js server action's `redirect()`, React Navigation) keeps the page alive and does **not** count. Leave the field out when false. The server leaves the moment silent: the next page is the feedback (R-SYNC-09) |
| `loss` | `true` when the moment ends something the person had: cancelling a plan or subscription, downgrading, deleting their account, leaving a team or workspace, unsubscribing. Mark the outcome itself (the cancel went through), not its failure. Deleting one item of content (a card, a board) is a plain `dismiss`, not a loss. Leave the field out when false. The server never cues a loss as a win and keeps any cue on it subtle (R-STRENGTH-06) |

Two moments that are the same interaction (the same `momentType` and `role`) will share one Event (R-CONSISTENT-08). Give them the same classification unless they really differ.

# Golden fixture apps

The answer key that tells us whether the audit is any good ([Vibra-Website-V2#44](https://github.com/adamontes7/Vibra-Website-V2/issues/44)). Four small apps written the way vibe-coded apps really look, each with hand-labelled moments: where a sound or haptic belongs, which role and how strong, and where the app must stay silent. The evals in #55 run the real plugin on these apps and score it against the labels.

| Fixture | Stack | App | Labelled | Must stay silent |
|---|---|---|---|---|
| [`nextjs-app/`](nextjs-app/) | Next.js 16 app router, Tailwind, sonner | Taskly: shared todos, sign-up, checkout, settings | 17 | 11 |
| [`vite-spa/`](vite-spa/) | Vite + React Router, Lovable-style shadcn UI, dnd-kit | Crewboard: onboarding wizard, drag to rank, error boundary | 16 | 9 |
| [`expo-app/`](expo-app/) | Expo SDK 58, Expo Router | Pocket: P2P payments, pull-to-refresh, long-press, banner | 14 | 9 |
| [`swiftui-app/`](swiftui-app/) | SwiftUI (Swift package, iOS 17 / macOS 14) | Steady: habits, swipe delete, stepper, success sheet | 12 | 9 |

## Layout of a fixture

```
<fixture>/
  project/          the app; the ONLY folder the plugin under test may see
  expected.json     the answer key: moments[] and mustStaySilent[]
  README.md         why each label is what it is, citing rule ids
  brand-a/          BRAND.md (copied into project/ as BRAND.md for a brand run) + expected.json
  brand-b/          a contrasting brand, same shape
  needs.expected.json   optional discovery key: coincidences (which cue wins) and moments that must be different needs
```

The labels and the brand briefs live **outside** `project/` on purpose: the plugin must find moments by reading code, not by reading the answers. The apps carry no hints either (no `// sound here` comments).

## The answer key

`expected.json` validates against [`schema/expected.schema.json`](schema/expected.schema.json). Each entry in `moments[]` is a sound-plan moment ([`schema/moment.schema.json`](schema/moment.schema.json)) plus two answer-key fields:

- `anchor`: text that sits on the `location` line and occurs once in that file, so line numbers can't drift silently;
- `accept`: other decisions the scorer should count as correct. Judgment calls get one; clear-cut moments don't.

`location` is `file:line`, relative to `project/`.

`mustStaySilent[]` lists places where any cue is a precision failure: keystrokes, scrolling, tab switches, hover, route changes, dismissals, page loads and system-owned controls.

A moment labelled `silent` (with or without `accept`) is a real moment that the plugin should find and then decide to leave quiet. A `mustStaySilent` entry is not a moment at all.

### Scoring the plugin against it (for #55)

Match a plugin moment to a labelled one by file plus a line within a few lines of `location` (the moment might be wired one statement away). Then:

- **Recall:** labelled moments whose decision is not `silent` that the plugin found and gave a cue.
- **Precision:** of the plugin's cued moments, those that match a labelled moment with `decision` or `accept` other than `silent`. A cue on a `mustStaySilent` entry, or on a moment labelled `silent` with no `accept`, counts against precision.
- **Silence rate:** the share of `mustStaySilent` entries left silent (D9 strawman ≥ 0.9).
- **Decision accuracy:** decision ∈ {`decision`} ∪ `accept`. Role and strength are reported separately; strength one step off counts as a near miss.
- **Brand:** run once with each `brand-*/BRAND.md` copied into `project/`. The profile's descriptors should come from the brand's `descriptorPool`, the sound system should be `soundSystem` (or `alsoAcceptable`, never `mustNotPick`), and the two runs must pick different systems. The moment decisions should not change between the two brand runs.

## Drafts to reconcile

Built before K1 (#41) and E1 (#57) landed, so three things are drafts:

1. [`schema/moment.schema.json`](schema/moment.schema.json) is drafted from #41's field list; word lists (trigger, frequency, moment type) are copied from #57 exactly. When K1's `sound-plan.schema.json` lands, import its moment definition and fix any field names.
2. [`schema/rules.draft.json`](schema/rules.draft.json) gives #41's 15 starting rules draft ids (`R-CHANNEL-01` ...). Every `ruleRefs` and every README cites these. When K1's `rubric.json` lands, swap in its ids; `npm run check` flags any ref that no longer exists.
3. Since rubric 1.0.0 (2026-12-16), `role` is the UX Sound Set brief's asset list (Brand Sounds, Key Moments, Interface Sounds) and `subcategory` the rubric role by its label: an asset, or one side of a pair (Toggle On). Slugged, `subcategory` is the plan's role word. Expected sound systems name the Repository's ten: Minimal plus the brief's style directions. Vibra-Website-V2 vendors these keys in `lib/mcp/__tests__/fixtures/q1-expected.json`; change both together.

## Review (D5)

Every label is pending review by **Mike Forst**, the D5 sound designer. Each `expected.json` has a `review` block (`reviewer`, `status`, `date`); set `status` to `approved` and the date only once he has actually reviewed.

## Checking the keys

```
cd evals/fixtures
npm ci
npm run check        # schema, anchors on their lines, counts (≥ 12 and ≥ 6), rule ids, README names every id, brands differ
npm run check:fix    # after editing an app: rewrite each location's line from its anchor
```

Build each app the way its README says. Expected: Next.js `npm run build`, Vite `npm run build`, Expo `npx tsc --noEmit` and `npx expo export --platform ios|android`, SwiftUI `swift build` on a Mac.

**Never** change an app without running `npm run check:fix` and then reviewing the diff of `expected.json`: a moved line is fine, but a moved moment needs a new label.
